// 역할: 새 판을 만들고, 플레이어 이동과 턴 진행을 다룬다.
import {
  CELL_COUNT,
  DAYLIGHT_TURNS,
  DEFAULT_DIFFICULTY,
  DIFFICULTY_ZOMBIES,
  EXIT_CELL,
  FIRST_DAY,
  FOOTSTEP_CHANCE,
  FREE_MOVES_PER_TURN,
  HAND_SIZE,
  LAST_DAY,
  LOOT_COUNT,
  NIGHT_SPAWN_BASE_TURNS,
  REINFORCEMENT_TURNS,
  SIREN_COUNT,
  START_CELL,
  STARTING_ZOMBIE_DISTANCE,
  STARTING_ZOMBIES,
  SUPPLY_GOAL,
  ZOMBIE_GROWTH_CHANCE,
  ZOMBIE_GROWTH_DAYS,
} from '../data/config.js';
import { MESSAGES } from '../data/texts.js';
import { drawCards } from './cards.js';
import { createStartingDeck } from './deck.js';
import { findVisibleCells, measureDistances } from './grid.js';
import { revealCells, ringSiren } from './map-events.js';
import { createMaze } from './maze.js';
import { expandCounts, shuffleItems } from './random.js';
import { addNearbyZombie, addRandomZombie, chooseZombieType, moveZombies, updateChases } from './zombies.js';

/** 새 게임의 전체 상태를 만든다. */
export function createGame(
  difficulty = DEFAULT_DIFFICULTY,
  day = FIRST_DAY,
  deck = createStartingDeck(),
  extraZombieCount = 0,
) {
  const game = {
    difficulty,
    day,
    ...createMapState(difficulty, extraZombieCount),
    ...createPlayerState(deck),
    ...createTurnState(),
  };
  revealCells(game, findVisibleCells(game.passages, game.playerCell));
  drawCards(game, HAND_SIZE);
  updateChases(game);
  return game;
}

/** 첫날의 판을 받고 아직 아무 행동도 하지 않았는지 알려 준다. */
export function isBeforeFirstAction(game) {
  const isFirstTurn = game.day === FIRST_DAY && game.turnsLeft === DAYLIGHT_TURNS;
  const hasMoved = game.playerCell !== START_CELL || game.movePoints !== FREE_MOVES_PER_TURN;
  // 첫 턴에 쓴 카드는 모두 버린 더미로 간다.
  return isFirstTurn && !hasMoved && game.discardPile.length === 0;
}

/** 마지막 날에 탈출해 엔딩을 볼 차례인지 알려 준다. */
export function hasReachedEnding({ result, day }) {
  return result === 'escaped' && day === LAST_DAY;
}

/** 끝난 판의 결과에 따라 다음 판이 며칠째인지 정한다. */
export function findNextDay({ result, day }) {
  // 엔딩은 생존이 처음부터 다시 시작되는 이야기이므로 마지막 날에 탈출해도 첫날로 간다.
  const hasNextDay = result === 'escaped' && day < LAST_DAY;
  return hasNextDay ? day + 1 : FIRST_DAY;
}

/** 하루를 버틴 뒤 좀비가 늘어나는지 정한다. */
export function hasZombieGrowth({ day }) {
  return day % ZOMBIE_GROWTH_DAYS === 0 && Math.random() < ZOMBIE_GROWTH_CHANCE;
}

/** 미로와 그 안에 놓인 것을 정한다. */
function createMapState(difficulty, extraZombieCount) {
  const passages = createMaze();
  const distances = measureDistances(passages, START_CELL);
  const allCells = [...Array(CELL_COUNT).keys()];
  const freeCells = shuffleItems(allCells.filter((cell) => cell !== START_CELL && cell !== EXIT_CELL));
  const zombieCells = shuffleItems(freeCells.filter((cell) => distances[cell] >= STARTING_ZOMBIE_DISTANCE));

  return {
    passages,
    lootCells: freeCells.slice(0, LOOT_COUNT),
    sirenCells: freeCells.slice(LOOT_COUNT, LOOT_COUNT + SIREN_COUNT),
    zombies: createStartingZombies(zombieCells, difficulty, extraZombieCount),
    knownCells: [EXIT_CELL],
    triggeredSirens: [],
    ringing: null,
  };
}

/** 난이도에 맞는 좀비와 그동안 늘어난 좀비를 주어진 칸에 차례로 놓는다. */
function createStartingZombies(zombieCells, difficulty, extraZombieCount) {
  const difficultyTypes = DIFFICULTY_ZOMBIES.slice(0, difficulty - 1);
  const extraTypes = Array.from({ length: extraZombieCount }, chooseZombieType);
  const types = [...expandCounts(STARTING_ZOMBIES), ...difficultyTypes, ...extraTypes];
  return types.map((type, index) => ({
    id: index,
    type,
    cell: zombieCells[index],
    isStunned: false,
  }));
}

/** 플레이어의 위치, 덱, 모은 물자를 정한다. */
function createPlayerState(deck) {
  return {
    playerCell: START_CELL,
    bites: 0,
    supplies: 0,
    drawPile: shuffleItems(deck),
    hand: [],
    lockedIndexes: [],
    discardPile: [],
    lootOffer: null,
    result: null,
    turnsLeft: DAYLIGHT_TURNS,
    nightTurns: 0,
    message: MESSAGES.start,
  };
}

/** 턴마다 처음으로 돌아가는 값을 만든다. */
function createTurnState() {
  return {
    movePoints: FREE_MOVES_PER_TURN,
    hasMadeNoise: false,
    isHidden: false,
    // 벽에 가린 나를 놓치는지 이번 턴에 이미 정한 좀비들이다.
    trackedZombieIds: [],
    pickingIndex: null,
    litCells: [],
  };
}

/** 해당 칸으로 지금 움직일 수 있는지 알려 준다. 좀비가 있어도 밀치고 지나갈 수 있다. */
export function canMoveTo(game, cell) {
  if (game.movePoints < 1 || game.result || game.lootOffer) return false;
  return game.passages[game.playerCell].includes(cell);
}

/** 플레이어를 한 칸 옮기고 함정 싸이렌을 확인한다. */
export function movePlayer(game, cell) {
  if (!canMoveTo(game, cell)) return false;

  game.playerCell = cell;
  game.movePoints--;
  game.message = '';
  revealCells(game, findVisibleCells(game.passages, cell));
  makeFootstep(game);

  const isNewSiren = game.sirenCells.includes(cell) && !game.triggeredSirens.includes(cell);
  if (isNewSiren) {
    ringSiren(game, cell);
    game.message = MESSAGES.sirenTrap;
  }
  updateChases(game);
  return true;
}

/** 걸을 때 가끔 발소리를 내어 달리기와 같은 소음을 남긴다. */
function makeFootstep(game) {
  // 이미 시끄러운 턴에는 발소리가 더 나도 달라지는 것이 없다.
  if (game.hasMadeNoise || Math.random() >= FOOTSTEP_CHANCE) return;

  game.hasMadeNoise = true;
  game.message = MESSAGES.footstep;
}

/** 턴을 끝내고 다음 턴을 준비한다. 물리지 않고 좀비를 뿌리쳤는지 돌려준다. */
export function endTurn(game) {
  if (game.result || game.lootOffer) return false;

  const { hasBitten, hasDodged } = moveZombies(game);
  const hasEscapedBite = hasDodged && !hasBitten;
  game.message = findTurnMessage(hasBitten, hasEscapedBite);
  discardUnlockedCards(game);
  if (game.result) return false;

  countDownSiren(game);
  passTime(game);
  Object.assign(game, createTurnState());
  updateChases(game);
  drawCards(game, HAND_SIZE - game.hand.length);
  return hasEscapedBite;
}

/** 턴이 끝난 결과에 맞는 안내 문구를 고른다. */
function findTurnMessage(hasBitten, hasEscapedBite) {
  if (hasBitten) return MESSAGES.bitten;
  return hasEscapedBite ? MESSAGES.dodged : MESSAGES.newTurn;
}

/** 잠근 카드만 손에 남기고 나머지는 버린다. */
function discardUnlockedCards(game) {
  const isLocked = (_, index) => game.lockedIndexes.includes(index);
  const lockedCards = game.hand.filter(isLocked);
  const unlockedCards = game.hand.filter((cardId, index) => !isLocked(cardId, index));

  game.discardPile.push(...unlockedCards);
  game.hand = lockedCards;
  game.lockedIndexes = [];
  // 고르던 카드도 버렸으므로 고르기를 끝낸다. 물려서 끝난 판도 여기까지는 온다.
  game.pickingIndex = null;
}

/** 낮에는 해 질 때까지의 턴을 줄이고, 밤에는 지난 턴을 세며 때맞춰 좀비를 부른다. */
function passTime(game) {
  if (game.turnsLeft > 0) {
    game.turnsLeft--;
    if (REINFORCEMENT_TURNS.includes(game.turnsLeft)) addNearbyZombie(game);
    return;
  }

  game.nightTurns++;
  if (game.nightTurns % findNightSpawnInterval(game) === 0) addRandomZombie(game);
}

/** 밤에 몇 턴마다 좀비가 나타나는지 구한다. */
function findNightSpawnInterval(game) {
  return NIGHT_SPAWN_BASE_TURNS - game.difficulty;
}

/** 밤에 다음 좀비가 나타날 때까지 남은 턴을 구한다. */
export function countTurnsToNightSpawn(game) {
  const interval = findNightSpawnInterval(game);
  return interval - (game.nightTurns % interval);
}

/** 밤에 다음 좀비가 얼마나 다가왔는지 0에서 1 사이로 구한다. 1이면 이번 턴이 끝날 때 나타난다. */
export function measureNightThreat(game) {
  const longestWait = findNightSpawnInterval(game) - 1;
  if (longestWait === 0) return 1;
  return 1 - (countTurnsToNightSpawn(game) - 1) / longestWait;
}

/** 울리는 싸이렌의 남은 시간을 줄인다. */
function countDownSiren(game) {
  if (!game.ringing) return;

  game.ringing.turnsLeft--;
  if (game.ringing.turnsLeft === 0) game.ringing = null;
}

/** 물자가 모자란 채 출구에 서 있는지 알려 준다. */
export function isShortAtExit(game) {
  return game.playerCell === EXIT_CELL && game.supplies < SUPPLY_GOAL && !game.result;
}

/** 출구에서 목표를 채웠는지 알려 준다. */
export function canEscape(game) {
  return game.playerCell === EXIT_CELL && game.supplies >= SUPPLY_GOAL && !game.result;
}
