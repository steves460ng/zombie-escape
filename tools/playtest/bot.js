// 역할: 성향에 따라 카드 한 장, 한 칸씩 다음 행동을 고른다. 게임 상태를 직접 보거나 바꾸지 않는다.
import { BITE_LIMIT, CARD_TYPES } from '../../js/data/config.js';
import { canSee, countCellsBetween } from '../../js/rules/grid.js';
import {
  drawGaussian,
  estimateRisk,
  chooseGoal,
  findDistances,
  findSirenCost,
  hasCollectedEnough,
} from './judgment.js';

const LOOT_STOP_BONUS = 4;
// 은신이 있으면 위험한 칸에서 멈춰도 되므로 덜 겁낸다.
const HIDE_RISK_SCALE = 0.4;
// 마지막 하트만 남으면 조심한다.
const LAST_HEART_CAUTION_SCALE = 1.5;
// 돌로 울린 싸이렌이 너무 가까우면 오히려 좀비가 몰려온다.
const SAFE_SIREN_DISTANCE = 2;
const ITEM_PREFERENCES = { crowbar: 5, hide: 4, sprint: 4, flashlight: 3, stone: 2, bandage: 1 };

/** 다음에 할 행동 하나를 고른다. 더 할 것이 없으면 end를 돌려준다. */
export function chooseAction(view, mind, persona) {
  if (view.lootOffer) return { kind: 'take', cardId: chooseLoot(view, persona) };
  if (view.canEscape && hasCollectedEnough(view, persona)) return { kind: 'escape' };

  const quickAction = chooseQuickCard(view, mind, persona);
  if (quickAction) return quickAction;

  const moveAction = chooseMove(view, mind, persona);
  if (moveAction) return moveAction;
  return chooseDefense(view, mind, persona) ?? { kind: 'end' };
}

/** 상자에서 물자와 새 카드 중 하나를 고른다. */
function chooseLoot(view, persona) {
  const isItemTempting = Math.random() < persona.itemChance;
  if (!isItemTempting) return 'supply';

  const [first, second] = view.lootOffer;
  return ITEM_PREFERENCES[first] >= ITEM_PREFERENCES[second] ? first : second;
}

/** 움직이기 전에 바로 쓰면 좋은 카드를 고른다. */
function chooseQuickCard(view, mind, persona) {
  const isOnLoot = view.lootCells.includes(view.playerCell);
  if (isOnLoot && !hasCollectedEnough(view, persona) && view.hand.includes('search'))
    return useCard('search');
  if (view.hand.includes('bandage') && view.hand.includes('injury')) return useCard('bandage');

  if (view.hand.includes('flashlight') && decideOnce(mind, 'flashlight', persona.toolChance)) {
    return useCard('flashlight');
  }

  const adjacentCells = findAdjacentZombieCells(view);
  const isFighting = view.hand.includes('fight') && adjacentCells.length > 0;
  if (isFighting && decideOnce(mind, 'fight', persona.impulsiveFightChance)) {
    return useCard('fight', adjacentCells[0]);
  }
  return null;
}

/** 카드 쓰기 행동을 만든다. */
function useCard(cardId, targetCell = null) {
  return { kind: 'card', cardId, targetCell };
}

/** 한 턴에 한 번만 마음을 정한다. 행동마다 다시 정하면 결국 늘 하게 된다. */
function decideOnce(mind, topic, chance) {
  mind.decisions ??= {};
  const decision = mind.decisions[topic];
  if (decision?.turn === mind.turn) return decision.isChosen;

  mind.decisions[topic] = { turn: mind.turn, isChosen: Math.random() < chance };
  return mind.decisions[topic].isChosen;
}

/** 같은 칸이나 통로로 이어진 옆 칸에 보이는 좀비를 찾는다. */
function findAdjacentZombieCells(view) {
  const reachableCells = [view.playerCell, ...view.passages[view.playerCell]];
  const zombieCells = view.zombies.filter((zombie) => zombie.isVisible).map((zombie) => zombie.cell);
  return reachableCells.filter((cell) => zombieCells.includes(cell));
}

/** 이번 턴에 멈출 칸을 고르고, 거기로 가는 첫걸음이나 필요한 이동 카드를 돌려준다. */
function chooseMove(view, mind, persona) {
  const goalCell = chooseGoal(view, mind, persona);
  const stopCell = chooseStopCell(view, mind, persona, goalCell);
  if (stopCell === view.playerCell) return null;

  const distances = findDistances(view.passages, stopCell);
  if (view.movePoints === 0) return useCard(chooseMoveCard(view, persona, distances[view.playerCell]));

  const closerCells = view.passages[view.playerCell].filter(
    (cell) => distances[cell] < distances[view.playerCell],
  );
  closerCells.sort((first, second) => findSirenCost(view, first) - findSirenCost(view, second));
  return { kind: 'move', cell: closerCells[0], isLastStep: closerCells[0] === stopCell };
}

/** 손에 든 카드로 닿는 칸 중 목적지에 가깝고 덜 위험해 보이는 칸을 고른다. */
function chooseStopCell(view, mind, persona, goalCell) {
  const stepDistances = findDistances(view.passages, view.playerCell);
  const quietSteps = view.movePoints + countCardSteps(view, false);
  const allSteps = quietSteps + countCardSteps(view, true);
  let bestCell = view.playerCell;
  let bestScore = -Infinity;

  for (const [cell, steps] of stepDistances.entries()) {
    if (steps > allSteps || mind.rejectedCells.has(cell)) continue;

    const score = scoreStopCell(view, mind, persona, { cell, goalCell, needsNoise: steps > quietSteps });
    if (score <= bestScore) continue;
    bestCell = cell;
    bestScore = score;
  }
  return bestCell;
}

/** 그 칸에서 멈추는 것이 얼마나 좋아 보이는지 걸음 수로 바꿔 매긴다. */
function scoreStopCell(view, mind, persona, { cell, goalCell, needsNoise }) {
  const goalDistances = findDistances(view.passages, goalCell);
  const progress = goalDistances[view.playerCell] - goalDistances[cell];

  const canSearchThere = view.lootCells.includes(cell) && view.hand.includes('search');
  const isStoppingForLoot = canSearchThere && !hasCollectedEnough(view, persona);
  const lootBonus = isStoppingForLoot ? LOOT_STOP_BONUS : 0;

  const risk = estimateRisk(view, mind, cell, view.hasMadeNoise || needsNoise);
  const noiseCost = needsNoise && !view.hasMadeNoise ? persona.quietness : 0;
  const sirenCost = cell === view.playerCell ? 0 : findSirenCost(view, cell);
  const wobble = findStickyNoise(mind, cell) * persona.scoreNoise;
  return progress + lootBonus - findCaution(view, persona) * risk - noiseCost - sirenCost + wobble;
}

/** 칸마다 한 턴 동안 같은 흔들림을 쓴다. 한 걸음마다 바뀌면 제자리에서 오락가락한다. */
function findStickyNoise(mind, cell) {
  if (mind.noiseTurn !== mind.turn) {
    mind.noiseTurn = mind.turn;
    mind.cellNoises = new Map();
  }
  if (!mind.cellNoises.has(cell)) mind.cellNoises.set(cell, drawGaussian());
  return mind.cellNoises.get(cell);
}

/** 남은 하트와 은신 카드에 따라 위험을 얼마나 꺼릴지 정한다. */
function findCaution(view, persona) {
  const heartScale = view.bites === BITE_LIMIT - 1 ? LAST_HEART_CAUTION_SCALE : 1;
  const hideScale = view.hand.includes('hide') ? HIDE_RISK_SCALE : 1;
  return persona.caution * heartScale * hideScale;
}

/** 조용하거나 시끄러운 이동 카드로 갈 수 있는 칸 수를 센다. */
function countCardSteps(view, isNoisy) {
  const moveCards = view.hand.map((cardId) => CARD_TYPES[cardId]).filter((card) => card.move);
  const matchingCards = moveCards.filter((card) => Boolean(card.isNoisy) === isNoisy);
  return matchingCards.reduce((total, card) => total + card.move, 0);
}

/** 남은 걸음에 맞는 이동 카드를 고른다. 걷기로 닿으면 소음을 내지 않는다. */
function chooseMoveCard(view, persona, neededSteps) {
  const canWalkThere = countCardSteps(view, false) >= neededSteps;
  const isWalkChosen = canWalkThere && (persona.quietness > 0 || Math.random() < 0.5);
  if (isWalkChosen) return 'walk';

  const moveCards = view.hand.filter((cardId) => CARD_TYPES[cardId].move);
  moveCards.sort((first, second) => CARD_TYPES[first].move - CARD_TYPES[second].move);
  return moveCards.find((cardId) => CARD_TYPES[cardId].move >= neededSteps) ?? moveCards.at(-1);
}

/** 붉은 칸에 서 있으면 막을 카드를 고른다. 확인하지 않고 넘기는 실수도 한다. */
function chooseDefense(view, mind, persona) {
  if (view.threatIds.length === 0 || decideOnce(mind, 'careless', persona.carelessEndChance)) return null;

  const threatCells = view.zombies.filter(({ id }) => view.threatIds.includes(id)).map(({ cell }) => cell);
  const targetCell = findAdjacentZombieCells(view).find((cell) => threatCells.includes(cell));
  const canStrike = targetCell !== undefined;
  if (canStrike && view.hand.includes('crowbar')) return useCard('crowbar', targetCell);
  if (view.hand.includes('hide')) return useCard('hide');

  const sirenCell = findThrowableSiren(view);
  const isStoneRemembered = decideOnce(mind, 'stone', persona.toolChance);
  if (sirenCell !== undefined && isStoneRemembered && view.hand.includes('stone')) {
    return useCard('stone', sirenCell);
  }
  // 여럿이 덮치면 한 마리를 잡아도 물리므로 몽둥이를 아낀다.
  if (canStrike && view.threatIds.length === 1 && view.hand.includes('fight'))
    return useCard('fight', targetCell);
  return null;
}

/** 돌을 던져도 내게 몰려오지 않을 만큼 떨어진 싸이렌을 찾는다. */
function findThrowableSiren(view) {
  if (view.ringingCell !== null) return undefined;
  return view.sirenCells.find((cell) => {
    const isSafe = countCellsBetween(view.playerCell, cell) >= SAFE_SIREN_DISTANCE;
    return isSafe && canSee(view.passages, view.playerCell, cell);
  });
}

/** 다음 턴에 쓰려고 보관할 카드를 고른다. */
export function chooseCardsToKeep(view, mind, persona) {
  if (Math.random() >= persona.lockChance) return [];

  const isSearchNeeded = !hasCollectedEnough(view, persona) && view.lootCells.length > 0;
  const preferredCards = [...(isSearchNeeded ? ['search'] : []), 'hide', 'crowbar', 'sprint'];
  return preferredCards.filter((cardId) => view.hand.includes(cardId)).slice(0, 2);
}
