// 역할: 단순한 자동 플레이로 승률을 재어 난이도를 비교한다. 실행: npm run simulate
import { CELL_COUNT, EXIT_CELL, MAX_DIFFICULTY, SUPPLY_GOAL } from '../js/data/config.js';
import { findPickTargets, pickTarget, playCard, takeLoot } from '../js/rules/cards.js';
import { canEscape, canMoveTo, createGame, endTurn, movePlayer } from '../js/rules/game.js';
import { measureDistances } from '../js/rules/grid.js';
import { planZombieMoves } from '../js/rules/zombies.js';

const GAME_COUNT = 1000;
// 길이 막혀 움직이지 못하는 판이 끝없이 이어지지 않게 한다.
const TURN_LIMIT_PER_GAME = 100;
const ACTION_LIMIT_PER_TURN = 40;
const DEFENSE_CARDS = ['hide', 'fight'];
const MOVE_CARDS = ['walk', 'run', 'sprint'];

/** 좀비가 서 있는 칸을 피해 갈 수 있는 길만 남긴다. */
function findSafePassages(game) {
  const zombieCells = new Set(game.zombies.map((zombie) => zombie.cell));
  return game.passages.map((links) => links.filter((cell) => !zombieCells.has(cell)));
}

/** 출구, 상자, 모르는 칸 순서로 다음 목적지를 정한다. */
function chooseDestination(game, passages) {
  const distances = measureDistances(passages, game.playerCell);
  if (game.supplies >= SUPPLY_GOAL) return findNearestCell([EXIT_CELL], distances);

  const knownLootCells = game.lootCells.filter((cell) => game.knownCells.includes(cell));
  const unknownCells = [...Array(CELL_COUNT).keys()].filter((cell) => !game.knownCells.includes(cell));
  return findNearestCell(knownLootCells, distances) ?? findNearestCell(unknownCells, distances);
}

/** 걸어서 갈 수 있는 칸 중 가장 가까운 칸을 찾는다. 없으면 undefined다. */
function findNearestCell(cells, distances) {
  const reachableCells = cells.filter((cell) => distances[cell] < Infinity);
  reachableCells.sort((first, second) => distances[first] - distances[second]);
  return reachableCells[0];
}

/** 목적지 쪽으로 한 칸 움직인다. */
function stepTowardDestination(game) {
  const passages = findSafePassages(game);
  const destination = chooseDestination(game, passages);
  if (destination === undefined) return false;

  const distances = measureDistances(passages, destination);
  const nextCells = passages[game.playerCell].filter((cell) => canMoveTo(game, cell));
  const [nextCell] = nextCells.sort((first, second) => distances[first] - distances[second]);
  return nextCell !== undefined && movePlayer(game, nextCell);
}

/** 할 수 있는 행동 하나를 한다. 할 일이 없으면 false를 돌려준다. */
function takeAction(game) {
  if (game.lootOffer) {
    takeLoot(game, 'supply');
    return true;
  }

  const isLootNeeded = game.lootCells.includes(game.playerCell) && game.supplies < SUPPLY_GOAL;
  if (isLootNeeded) return playFirstCard(game, ['search']);
  if (game.movePoints === 0 && !playFirstCard(game, MOVE_CARDS)) return false;
  return stepTowardDestination(game);
}

/** 목록에 있는 카드 중 손에 든 첫 장을 쓴다. */
function playFirstCard(game, cardIds) {
  const handIndex = game.hand.findIndex((cardId) => cardIds.includes(cardId));
  if (handIndex === -1) return false;

  playCard(game, handIndex);

  const [targetCell] = findPickTargets(game);
  if (targetCell !== undefined) pickTarget(game, targetCell);
  return true;
}

/** 턴이 끝날 때 물릴 자리인지 확인한다. */
function isInDanger(game) {
  const plans = planZombieMoves(game).filter((plan) => !plan.zombie.isStunned);
  return !game.isHidden && plans.some((plan) => plan.path.includes(game.playerCell));
}

/** 한 턴을 진행한다. */
function playTurn(game) {
  for (let action = 0; action < ACTION_LIMIT_PER_TURN; action++) {
    if (canEscape(game)) {
      game.result = 'escaped';
      return;
    }
    if (!takeAction(game)) break;
  }

  for (const cardId of DEFENSE_CARDS) {
    if (isInDanger(game)) playFirstCard(game, [cardId]);
  }
  endTurn(game);
}

/** 한 판을 끝까지 하고 결과를 돌려준다. */
function playGame(difficulty) {
  const game = createGame(difficulty);
  for (let turn = 0; turn < TURN_LIMIT_PER_GAME && !game.result; turn++) playTurn(game);
  return game.result ?? 'unfinished';
}

/** 한 난이도로 여러 판을 돌려 결과를 센다. */
function simulateGames(difficulty) {
  const counts = { escaped: 0, infected: 0, unfinished: 0 };

  for (let index = 0; index < GAME_COUNT; index++) {
    counts[playGame(difficulty)]++;
  }

  return counts;
}

for (let difficulty = 1; difficulty <= MAX_DIFFICULTY; difficulty++) {
  const counts = simulateGames(difficulty);
  const escapePercent = (counts.escaped / GAME_COUNT) * 100;
  console.log(`난이도 ${difficulty}: 탈출률 ${escapePercent.toFixed(1)}%`, counts);
}
