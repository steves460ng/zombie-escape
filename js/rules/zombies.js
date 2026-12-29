// 역할: 좀비가 플레이어를 알아채고, 움직이고, 무는 규칙을 다룬다.
import {
  BITE_LIMIT,
  CELL_COUNT,
  CHASE_RANGE,
  DODGE_CHANCE,
  EXIT_CELL,
  LOSE_TRACK_CHANCE,
  NOISY_DETECTION_RANGE,
  REINFORCEMENT_DISTANCE,
  WANDER_CHANCE,
  ZOMBIE_TYPES,
} from '../data/config.js';
import { MESSAGES, ZOMBIE_TEXTS } from '../data/texts.js';
import { canSee, countCellsBetween, JUMP_LINKS, measureDistances } from './grid.js';
import { shuffleItems } from './random.js';

/** 지금 눈에 보이는 좀비를 찾는다. 손전등으로 밝힌 칸은 그 턴 동안 벽 너머도 보인다. */
export function findVisibleZombies(game) {
  return game.zombies.filter(
    ({ cell }) => canSee(game.passages, game.playerCell, cell) || game.litCells.includes(cell),
  );
}

/** 싸울 수 있는 거리에서 좀비가 있는 칸을 찾는다. */
export function findNearbyZombieCells(game) {
  const zombieCells = new Set(game.zombies.map((zombie) => zombie.cell));
  const reachableCells = [game.playerCell, ...game.passages[game.playerCell]];
  return reachableCells.filter((cell) => zombieCells.has(cell));
}

/** 좀비가 이번 턴에 갈 길을 미리 계산한다. 예고와 실제 이동에 함께 쓴다. */
export function planZombieMoves(game) {
  const targetCell = game.ringing ? game.ringing.cell : game.playerCell;
  const walkDistances = measureDistances(game.passages, targetCell);
  const jumpDistances = measureDistances(JUMP_LINKS, targetCell);

  return game.zombies.map((zombie) => {
    const canJump = ZOMBIE_TYPES[zombie.type].canJump;
    const links = canJump ? JUMP_LINKS : game.passages;
    const distances = canJump ? jumpDistances : walkDistances;
    const steps = countZombieSteps(game, zombie);
    return { zombie, path: findZombiePath(links, distances, zombie.cell, steps) };
  });
}

/** 좀비가 플레이어를 알아챘는지 판단한다. 벽 너머에서는 이미 쫓던 중이거나 소음이 났을 때만 알아챈다. */
export function hasNoticedPlayer(game, zombie) {
  if (game.isHidden) return false;
  return isTrackingPlayer(game, zombie) || canHearPlayer(game, zombie);
}

/** 좀비가 플레이어를 보고 있거나, 본 뒤로 아직 쫓고 있는지 확인한다. */
export function isTrackingPlayer(game, zombie) {
  if (canSee(game.passages, game.playerCell, zombie.cell)) return true;
  return zombie.isAlerted && countCellsBetween(zombie.cell, game.playerCell) <= CHASE_RANGE;
}

/** 플레이어가 낸 소음이 좀비에게 들리는지 확인한다. */
function canHearPlayer(game, zombie) {
  const distance = countCellsBetween(zombie.cell, game.playerCell);
  return game.hasMadeNoise && distance <= NOISY_DETECTION_RANGE;
}

/** 좀비가 지금 플레이어를 쫓는 중인지 확인한다. 싸이렌이 울리면 싸이렌 쪽에 정신이 팔린다. */
export function isChasingPlayer(game, zombie) {
  return !zombie.isStunned && !game.ringing && hasNoticedPlayer(game, zombie);
}

/** 플레이어를 보고 쫓기 시작한 좀비를 기억하고, 놓쳤으면 잊는다. 누가 움직이거나 카드를 쓸 때마다 부른다. */
export function updateChases(game) {
  for (const zombie of game.zombies) {
    if (isLosingTrack(game, zombie)) zombie.isAlerted = false;
    // 소리만 들은 좀비까지 기억하면 발소리 한 번에 벽 너머 좀비들이 계속 따라붙으므로 본 좀비만 기억한다.
    zombie.isAlerted = !game.ringing && !game.isHidden && isTrackingPlayer(game, zombie);
  }
}

/** 쫓던 좀비가 벽에 가린 플레이어를 놓치는지 정한다. */
function isLosingTrack(game, zombie) {
  const isSensing = canSee(game.passages, game.playerCell, zombie.cell) || canHearPlayer(game, zombie);
  if (!zombie.isAlerted || game.ringing || isSensing) return false;

  // 한 칸 움직일 때마다 정하면 거의 늘 놓치므로 좀비마다 한 턴에 한 번만 정한다.
  if (game.trackedZombieIds.includes(zombie.id)) return false;
  game.trackedZombieIds.push(zombie.id);
  return Math.random() < LOSE_TRACK_CHANCE;
}

/** 플레이어가 위치를 아는 좀비를 찾는다. 벽에 가려도 다가오거나 덮칠 좀비는 머리 위 표시로 알 수 있다. */
export function findKnownZombies(game) {
  const visibleZombies = findVisibleZombies(game);
  const ambushingZombies = findAmbushingZombies(game);
  return game.zombies.filter(
    (zombie) =>
      visibleZombies.includes(zombie) || isChasingPlayer(game, zombie) || ambushingZombies.includes(zombie),
  );
}

/** 이번 턴에 플레이어를 덮칠 좀비를 찾는다. 싸이렌으로 가던 좀비에게 경고 없이 물리지 않게 한다. */
function findAmbushingZombies(game) {
  if (game.isHidden) return [];

  const plans = planZombieMoves(game).filter(({ path }) => path.includes(game.playerCell));
  return plans.map(({ zombie }) => zombie).filter((zombie) => !zombie.isStunned);
}

/** 좀비가 이번 턴에 몇 번 움직이는지 센다. */
export function countZombieSteps(game, zombie) {
  if (zombie.isStunned) return 0;

  const { steps } = ZOMBIE_TYPES[zombie.type];
  const isMoving = game.ringing || isChasingPlayer(game, zombie);
  return isMoving ? steps : 0;
}

/** 목표에 가까워지는 길을 걸음 수만큼 따라간다. */
export function findZombiePath(links, targetDistances, startCell, steps) {
  const path = [startCell];

  for (let step = 0; step < steps; step++) {
    const currentCell = path[path.length - 1];
    if (targetDistances[currentCell] === 0) break;

    const closerCell = links[currentCell].find(
      (cell) => targetDistances[cell] < targetDistances[currentCell],
    );
    path.push(closerCell);
  }

  return path;
}

/** 할 일이 없는 좀비가 가끔 갈 옆 칸을 고른다. 떠돌지 않으면 지금 칸을 돌려준다. */
function chooseWanderCell(game, zombie) {
  const isBusy = zombie.isStunned || game.ringing || isChasingPlayer(game, zombie);
  if (isBusy || Math.random() >= WANDER_CHANCE) return zombie.cell;

  // 떠돌다 벽을 넘으면 가만히 있어도 벽 뒤에서 갑자기 뛰어들므로, 점프하는 좀비도 길로만 떠돈다.
  // 못 알아챈 좀비가 우연히 덮치면 피할 방법이 없으므로 플레이어의 칸은 뺀다.
  const cells = game.passages[zombie.cell].filter((cell) => cell !== game.playerCell);
  return shuffleItems(cells)[0] ?? zombie.cell;
}

/** 좀비를 움직이고, 물렸는지와 뿌리쳤는지를 돌려준다. */
export function moveZombies(game) {
  let hasBitten = false;
  let hasDodged = false;

  for (const { zombie, path } of planZombieMoves(game)) {
    const canAttack = !zombie.isStunned && !game.isHidden && !hasBitten;
    const canBite = canAttack && path.includes(game.playerCell);
    const isStaying = path.length === 1;

    // 떠도는 것은 무작위라 이동 예고에는 넣지 않고, 실제로 움직일 때 정한다.
    zombie.cell = isStaying ? chooseWanderCell(game, zombie) : path[path.length - 1];
    zombie.isStunned = false;
    if (!canBite) continue;

    zombie.cell = game.playerCell;
    if (Math.random() < DODGE_CHANCE) {
      hasDodged = true;
      continue;
    }

    // 한 번에 여러 번 물려 바로 지지 않도록 턴마다 한 번만 문다.
    hasBitten = true;
    zombie.isStunned = true;
    takeBite(game);
  }

  return { hasBitten, hasDodged };
}

/** 물린 횟수를 올리고 감염 카드를 덱에 넣는다. */
export function takeBite(game) {
  game.bites++;
  game.discardPile.push('infection');
  if (game.bites >= BITE_LIMIT) game.result = 'infected';
}

/** 플레이어에게서 조금 떨어진 곳에 좀비를 추가한다. */
export function addNearbyZombie(game) {
  const type = addZombie(game, chooseNearbyCell(game));
  game.message += ` ${MESSAGES.reinforcement(ZOMBIE_TEXTS[type].name)}`;
}

/** 좀비의 종류를 무작위로 고른다. */
export function chooseZombieType() {
  return shuffleItems(Object.keys(ZOMBIE_TYPES))[0];
}

/** 지도 아무 곳에나 좀비를 추가한다. */
export function addRandomZombie(game) {
  const freeCells = findFreeCells(game);
  if (freeCells.length === 0) return;

  const type = addZombie(game, shuffleItems(freeCells)[0]);
  game.message += ` ${MESSAGES.nightZombie(ZOMBIE_TEXTS[type].name)}`;
}

/** 좀비가 새로 나타날 수 있는 칸을 찾는다. */
function findFreeCells(game) {
  // 출구에 다 와서 피할 틈 없이 덮치는 일이 없도록 출구를 뺀다.
  const blockedCells = new Set([EXIT_CELL, game.playerCell, ...game.zombies.map((zombie) => zombie.cell)]);
  return [...Array(CELL_COUNT).keys()].filter((cell) => !blockedCells.has(cell));
}

/** 무작위 종류의 좀비를 칸에 놓고 그 종류를 돌려준다. */
function addZombie(game, cell) {
  const type = chooseZombieType();

  game.zombies.push({ id: findNextZombieId(game), type, cell, isStunned: false });
  return type;
}

/** 플레이어 근처에서 좀비가 나타날 칸을 고른다. 알맞은 칸이 없으면 빈 칸 중 가장 먼 칸이다. */
function chooseNearbyCell(game) {
  const distances = measureDistances(game.passages, game.playerCell);
  const { minimum, maximum } = REINFORCEMENT_DISTANCE;
  const freeCells = findFreeCells(game);

  // 넓은 지도 끝에 나타나면 영향이 없으므로 조금 떨어진 곳을 고른다.
  const candidateCells = freeCells.filter((cell) => distances[cell] >= minimum && distances[cell] <= maximum);
  if (candidateCells.length > 0) return shuffleItems(candidateCells)[0];

  const farthestDistance = Math.max(...freeCells.map((cell) => distances[cell]));
  return freeCells.find((cell) => distances[cell] === farthestDistance);
}

/** 남아 있는 좀비와 겹치지 않는 번호를 정한다. */
function findNextZombieId(game) {
  if (game.zombies.length === 0) return 0;

  const usedIds = game.zombies.map((zombie) => zombie.id);
  return Math.max(...usedIds) + 1;
}
