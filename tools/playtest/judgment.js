// 역할: 봇이 화면을 보고 갈 곳과 위험을 가늠한다. 보이는 정보(view)와 자기 기억(mind)만 쓴다.
import {
  CELL_COUNT,
  CHASE_RANGE,
  EXIT_CELL,
  NOISY_DETECTION_RANGE,
  SUPPLY_GOAL,
  ZOMBIE_TYPES,
} from '../../js/data/config.js';
import { canSee, countCellsBetween, JUMP_LINKS, measureDistances } from '../../js/rules/grid.js';

// 확실히 보이는 좀비에 비해 기억이나 소리로 짐작한 좀비를 얼마나 걱정하는지 나타낸다.
const REMEMBERED_WEIGHT = 0.5;
const HEARD_WEIGHT = 0.2;
// 이번 턴에는 못 물어도 다음 턴에 물 수 있는 거리면 조금 꺼린다.
const NEAR_THREAT_RISK = 0.2;
// 보이는 상자는 모르는 곳보다 이만큼 멀어도 먼저 간다. 단위는 걸음 수다.
const KNOWN_LOOT_BONUS = 5;
const UNTRIGGERED_SIREN_COST = 3;
const distancesByLinks = new WeakMap();

/** 평균 0, 표준편차 1인 흔들림을 만든다. */
export function drawGaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

/** 새 판을 시작할 때의 머릿속을 만든다. */
export function createMind() {
  return { turn: 0, goalCell: null, seenZombies: new Map(), heardZombies: [], missedIds: new Set() };
}

/** 턴이 바뀌면 들은 소리를 바꾸고, 못 보고 지나칠 좀비를 다시 정한다. */
export function startMindTurn(mind, heardZombies) {
  mind.turn++;
  mind.heardZombies = heardZombies;
  mind.missedIds = new Set();
  mind.judgedIds = new Set();
  mind.rejectedCells = new Set();
}

/** 보이는 좀비를 기억하고, 오래됐거나 그 자리에 없는 좀비는 잊는다. */
export function rememberZombies(mind, view, persona) {
  for (const zombie of view.zombies) {
    mind.seenZombies.set(zombie.id, { ...zombie, seenTurn: mind.turn });
    if (mind.judgedIds.has(zombie.id)) continue;

    // 볼 때마다 다시 정하면 곧 알아차리게 되므로, 놓치는지는 좀비마다 한 턴에 한 번만 정한다.
    mind.judgedIds.add(zombie.id);
    const extraChance = ZOMBIE_TYPES[zombie.type].canJump ? persona.jumperMissChance : 0;
    if (Math.random() < persona.missChance + extraChance) mind.missedIds.add(zombie.id);
  }

  const shownIds = new Set(view.zombies.map((zombie) => zombie.id));
  for (const [id, memory] of mind.seenZombies) {
    const isGone = !shownIds.has(id) && canSee(view.passages, view.playerCell, memory.cell);
    const isForgotten = mind.turn - memory.seenTurn > persona.memoryTurns;
    if (isGone || isForgotten) mind.seenZombies.delete(id);
  }
}

/** 그 칸에서 턴을 끝내면 얼마나 위험해 보이는지 0 이상의 수로 가늠한다. */
export function estimateRisk(view, mind, cell, isNoisy) {
  const shownIds = new Set(view.zombies.map((zombie) => zombie.id));
  const walkDistances = findDistances(view.passages, cell);
  let risk = 0;

  for (const zombie of mind.seenZombies.values()) {
    if (mind.missedIds.has(zombie.id)) continue;
    const weight = shownIds.has(zombie.id) ? 1 : REMEMBERED_WEIGHT;
    risk += weight * estimateZombieRisk(view, zombie, cell, walkDistances, isNoisy);
  }
  for (const heard of mind.heardZombies) {
    risk += HEARD_WEIGHT * estimateZombieRisk(view, heard, cell, walkDistances, isNoisy);
  }
  return risk;
}

/** 좀비 하나가 그 칸의 나를 물 수 있어 보이는지 가늠한다. */
function estimateZombieRisk(view, zombie, cell, walkDistances, isNoisy) {
  if (zombie.isStunned) return 0;

  const { steps, canJump } = ZOMBIE_TYPES[zombie.type];
  const distance = canJump ? findDistances(JUMP_LINKS, cell)[zombie.cell] : walkDistances[zombie.cell];
  if (view.ringingCell !== null) return distance <= steps ? NEAR_THREAT_RISK : 0;
  if (!wouldNotice(view, zombie, cell, isNoisy)) return 0;
  if (distance <= steps) return 1;
  return distance <= steps * 2 ? NEAR_THREAT_RISK : 0;
}

/** 그 칸에 서면 좀비가 나를 알아챌 것 같은지 규칙대로 따져 본다. */
function wouldNotice(view, zombie, cell, isNoisy) {
  const distance = countCellsBetween(zombie.cell, cell);
  if (zombie.isTracking && distance <= CHASE_RANGE) return true;
  if (isNoisy && distance <= NOISY_DETECTION_RANGE) return true;
  return canSee(view.passages, cell, zombie.cell);
}

/** 한 칸에서 모든 칸까지의 걸음 수를 구한다. 미로는 하루 동안 그대로라 한 번 구한 값을 다시 쓴다. */
export function findDistances(links, cell) {
  if (!distancesByLinks.has(links)) distancesByLinks.set(links, new Map());

  const distancesByCell = distancesByLinks.get(links);
  if (!distancesByCell.has(cell)) distancesByCell.set(cell, measureDistances(links, cell));
  return distancesByCell.get(cell);
}

/** 더 챙길 물자까지 모두 모았는지 확인한다. 물린 뒤에는 욕심을 버린다. */
export function hasCollectedEnough(view, persona) {
  const surplusGoal = view.bites === 0 ? persona.surplusGoal : 0;
  return view.supplies >= SUPPLY_GOAL + surplusGoal;
}

/** 다음 목적지를 정한다. 사람처럼 한번 정한 목적지는 쓸모가 없어질 때까지 바꾸지 않는다. */
export function chooseGoal(view, mind, persona) {
  if (hasCollectedEnough(view, persona)) return EXIT_CELL;

  const isStillLoot = view.lootCells.includes(mind.goalCell);
  const isStillUnknown = mind.goalCell !== null && !view.knownCells.has(mind.goalCell);
  const isUnknownGoalKept = isStillUnknown && view.lootCells.length === mind.knownLootCount;
  if (isStillLoot || isUnknownGoalKept) return mind.goalCell;

  mind.knownLootCount = view.lootCells.length;
  mind.goalCell = findBestGoal(view, persona) ?? EXIT_CELL;
  return mind.goalCell;
}

/** 가까운 상자와 안 가 본 곳을 견주어 가장 끌리는 칸을 찾는다. */
function findBestGoal(view, persona) {
  const distances = findDistances(view.passages, view.playerCell);
  const lootCells = new Set(view.lootCells);
  let bestCell = null;
  let bestScore = -Infinity;

  for (let cell = 0; cell < CELL_COUNT; cell++) {
    const isLoot = lootCells.has(cell);
    if (!isLoot && view.knownCells.has(cell)) continue;

    const score = (isLoot ? KNOWN_LOOT_BONUS : 0) - distances[cell] + drawGaussian() * persona.scoreNoise;
    if (score <= bestScore) continue;
    bestCell = cell;
    bestScore = score;
  }
  return bestCell;
}

/** 처음 밟으면 울리는 싸이렌을 아는데도 밟는 손해를 구한다. */
export function findSirenCost(view, cell) {
  const isTrap = view.sirenCells.includes(cell) && !view.triggeredSirens.includes(cell);
  return isTrap ? UNTRIGGERED_SIREN_COST : 0;
}
