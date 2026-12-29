// 역할: 새 판을 만들고, 플레이어 이동과 턴 진행을 다룬다.
import {
  CELL_COUNT,
  EXIT_CELL,
  FREE_MOVES_PER_TURN,
  HAND_SIZE,
  LOOT_COUNT,
  REINFORCEMENT_TURNS,
  SIREN_COUNT,
  START_CELL,
  STARTING_DECK,
  STARTING_ZOMBIE_DISTANCE,
  STARTING_ZOMBIES,
  SUPPLY_GOAL,
  TURN_LIMIT,
} from '../data/config.js';
import { MESSAGES } from '../data/texts.js';
import { drawCards } from './cards.js';
import { findVisibleCells, measureDistances } from './grid.js';
import { revealCells, ringSiren } from './map-events.js';
import { createMaze } from './maze.js';
import { expandCounts, shuffleItems } from './random.js';
import { addZombie, moveZombies } from './zombies.js';

/** 새 게임의 전체 상태를 만든다. */
export function createGame() {
  const game = { ...createMapState(), ...createPlayerState(), ...createTurnState() };
  revealCells(game, findVisibleCells(game.passages, game.playerCell));
  drawCards(game, HAND_SIZE);
  return game;
}

/** 미로와 그 안에 놓인 것을 정한다. */
function createMapState() {
  const passages = createMaze();
  const distances = measureDistances(passages, START_CELL);
  const allCells = [...Array(CELL_COUNT).keys()];
  const freeCells = shuffleItems(allCells.filter((cell) => cell !== START_CELL && cell !== EXIT_CELL));
  const zombieCells = shuffleItems(freeCells.filter((cell) => distances[cell] >= STARTING_ZOMBIE_DISTANCE));

  return {
    passages,
    lootCells: freeCells.slice(0, LOOT_COUNT),
    sirenCells: freeCells.slice(LOOT_COUNT, LOOT_COUNT + SIREN_COUNT),
    zombies: createStartingZombies(zombieCells),
    knownCells: [EXIT_CELL],
    triggeredSirens: [],
    ringing: null,
  };
}

/** 정해진 수의 좀비를 주어진 칸에 차례로 놓는다. */
function createStartingZombies(zombieCells) {
  return expandCounts(STARTING_ZOMBIES).map((type, index) => ({
    id: index,
    type,
    cell: zombieCells[index],
    isStunned: false,
  }));
}

/** 플레이어의 위치, 덱, 모은 물자를 정한다. */
function createPlayerState() {
  return {
    playerCell: START_CELL,
    bites: 0,
    supplies: 0,
    drawPile: shuffleItems(expandCounts(STARTING_DECK)),
    hand: [],
    discardPile: [],
    lootOffer: null,
    result: null,
    turnsLeft: TURN_LIMIT,
    message: MESSAGES.start,
  };
}

/** 턴마다 처음으로 돌아가는 값을 만든다. */
function createTurnState() {
  return { movePoints: FREE_MOVES_PER_TURN, hasMadeNoise: false, isHidden: false, isPickingSiren: false };
}

/** 해당 칸으로 지금 움직일 수 있는지 알려 준다. */
export function canMoveTo(game, cell) {
  if (game.movePoints < 1 || game.result || game.lootOffer) return false;
  if (game.zombies.some((zombie) => zombie.cell === cell)) return false;
  return game.passages[game.playerCell].includes(cell);
}

/** 플레이어를 한 칸 옮기고 함정 싸이렌을 확인한다. */
export function movePlayer(game, cell) {
  if (!canMoveTo(game, cell)) return false;

  game.playerCell = cell;
  game.movePoints--;
  game.message = '';
  revealCells(game, findVisibleCells(game.passages, cell));

  const isNewSiren = game.sirenCells.includes(cell) && !game.triggeredSirens.includes(cell);
  if (isNewSiren) {
    ringSiren(game, cell);
    game.message = MESSAGES.sirenTrap;
  }
  return true;
}

/** 턴을 끝내고 다음 턴을 준비한다. */
export function endTurn(game) {
  if (game.result || game.lootOffer) return;

  const hasBitten = moveZombies(game);
  game.message = hasBitten ? MESSAGES.bitten : MESSAGES.newTurn;
  game.discardPile.push(...game.hand);
  game.hand = [];

  game.turnsLeft--;
  if (game.turnsLeft === 0 && !game.result) game.result = 'dark';
  if (game.result) return;

  countDownSiren(game);
  if (REINFORCEMENT_TURNS.includes(game.turnsLeft)) addZombie(game);
  Object.assign(game, createTurnState());
  drawCards(game, HAND_SIZE);
}

/** 울리는 싸이렌의 남은 시간을 줄인다. */
function countDownSiren(game) {
  if (!game.ringing) return;

  game.ringing.turnsLeft--;
  if (game.ringing.turnsLeft === 0) game.ringing = null;
}

/** 출구에서 목표를 채웠는지 알려 준다. */
export function canEscape(game) {
  return game.playerCell === EXIT_CELL && game.supplies >= SUPPLY_GOAL && !game.result;
}
