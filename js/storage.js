// 역할: 난이도, 버틴 날짜, 덱, 하던 판, 아직 보지 않은 엔딩, 소리 설정을 브라우저에 저장하고 불러온다.
import {
  BOARD_SIZE,
  DECK_UPGRADE_CARD,
  DEFAULT_DIFFICULTY,
  FIRST_DAY,
  LAST_DAY,
  MAX_DIFFICULTY,
} from './data/config.js';
import { HIGHEST_VOLUME, LOWEST_VOLUME } from './data/audio.js';
import { createStartingDeck, DECK_SIZE, isCarriedCard, isValidDeck, upgradeDeck } from './rules/deck.js';
import { isBeforeFirstAction } from './rules/game.js';

const DIFFICULTY_KEY = 'zombie-escape-difficulty';
const DAY_KEY = 'zombie-escape-day';
const DECK_KEY = 'zombie-escape-deck';
const EXTRA_ZOMBIES_KEY = 'zombie-escape-extra-zombies';
const PACK_KEY = 'zombie-escape-pack';
const ENDING_KEY = 'zombie-escape-ending';
const MUSIC_KEY = 'zombie-escape-music';
const EFFECTS_KEY = 'zombie-escape-effects';
const MUSIC_VOLUME_KEY = 'zombie-escape-music-volume';
const EFFECTS_VOLUME_KEY = 'zombie-escape-effects-volume';
const GAME_KEY = 'zombie-escape-game';
// 게임 상태의 형식을 바꾸면 이 값도 바꾼다. 옛 형식의 판을 이어 하다 멈추는 일을 막는다.
const GAME_FORMAT = `maze-${BOARD_SIZE}-track-run2`;
// 덱에 카드 한 장을 더하기 전의 형식이다. 카드만 더하면 이어 할 수 있다.
const SMALLER_DECK_FORMAT = `maze-${BOARD_SIZE}-track`;

/** 저장한 난이도를 불러온다. 없거나 잘못된 값이면 기본 난이도다. */
export function loadDifficulty() {
  return readWholeNumber(DIFFICULTY_KEY, 1, MAX_DIFFICULTY) ?? DEFAULT_DIFFICULTY;
}

/** 난이도를 저장한다. */
export function saveDifficulty(difficulty) {
  writeStorage(DIFFICULTY_KEY, difficulty);
}

/** 오늘이 며칠째인지 불러온다. 없거나 잘못된 값이면 첫날이다. */
export function loadDay() {
  return readWholeNumber(DAY_KEY, FIRST_DAY, LAST_DAY) ?? FIRST_DAY;
}

/** 며칠째인지 저장한다. */
export function saveDay(day) {
  writeStorage(DAY_KEY, day);
}

/** 그동안 늘어난 좀비 수를 불러온다. 없거나 잘못된 값이면 0이다. */
export function loadExtraZombieCount() {
  return readWholeNumber(EXTRA_ZOMBIES_KEY, 0, LAST_DAY) ?? 0;
}

/** 그동안 늘어난 좀비 수를 저장한다. */
export function saveExtraZombieCount(count) {
  writeStorage(EXTRA_ZOMBIES_KEY, count);
}

/** 오늘 시작할 때 쓴 덱을 불러온다. 없거나 잘못된 값이면 첫날의 덱이다. */
export function loadDeck() {
  const deck = upgradeDeck(readSavedData(DECK_KEY));
  return isValidDeck(deck) ? deck : createStartingDeck();
}

/** 오늘 시작할 때 쓴 덱을 저장한다. */
export function saveDeck(deck) {
  writeStorage(DECK_KEY, JSON.stringify(deck));
}

/** 정리하던 덱을 불러온다. 정리하는 중이 아니었거나 잘못된 값이면 null이다. */
export function loadPack() {
  const pack = readSavedData(PACK_KEY);
  if (!Array.isArray(pack?.deck) || !Array.isArray(pack.spares)) return null;

  const allCards = [...pack.deck, ...pack.spares];
  const isUsable = allCards.length >= DECK_SIZE && pack.deck.length <= DECK_SIZE;
  return isUsable && allCards.every((card) => isCarriedCard(card?.cardId)) ? pack : null;
}

/** 정리하던 덱을 저장한다. 정리가 끝났으면 null을 넣는다. */
export function savePack(pack) {
  writeStorage(PACK_KEY, JSON.stringify(pack));
}

/** 볼 차례가 되었지만 아직 다 보지 않은 엔딩이 있는지 불러온다. */
export function loadEndingPending() {
  return readSavedData(ENDING_KEY) === true;
}

/** 엔딩을 볼 차례인지 저장한다. 다 보았으면 false를 넣는다. */
export function saveEndingPending(isPending) {
  writeStorage(ENDING_KEY, JSON.stringify(isPending));
}

/** 배경음악을 켜 두었는지 불러온다. 고른 적이 없으면 켠 것으로 본다. */
export function loadMusicOn() {
  return readSavedData(MUSIC_KEY) !== false;
}

/** 배경음악을 켜 두었는지 저장한다. */
export function saveMusicOn(isMusicOn) {
  writeStorage(MUSIC_KEY, JSON.stringify(isMusicOn));
}

/** 효과음을 켜 두었는지 불러온다. 고른 적이 없으면 켠 것으로 본다. */
export function loadEffectsOn() {
  return readSavedData(EFFECTS_KEY) !== false;
}

/** 효과음을 켜 두었는지 저장한다. */
export function saveEffectsOn(areEffectsOn) {
  writeStorage(EFFECTS_KEY, JSON.stringify(areEffectsOn));
}

/** 배경음악의 크기(%)를 불러온다. 고른 적이 없으면 가장 크게 한다. */
export function loadMusicVolume() {
  return readWholeNumber(MUSIC_VOLUME_KEY, LOWEST_VOLUME, HIGHEST_VOLUME) ?? HIGHEST_VOLUME;
}

/** 배경음악의 크기(%)를 저장한다. */
export function saveMusicVolume(volume) {
  writeStorage(MUSIC_VOLUME_KEY, volume);
}

/** 효과음의 크기(%)를 불러온다. 고른 적이 없으면 가장 크게 한다. */
export function loadEffectsVolume() {
  return readWholeNumber(EFFECTS_VOLUME_KEY, LOWEST_VOLUME, HIGHEST_VOLUME) ?? HIGHEST_VOLUME;
}

/** 효과음의 크기(%)를 저장한다. */
export function saveEffectsVolume(volume) {
  writeStorage(EFFECTS_VOLUME_KEY, volume);
}

/** 하던 판을 저장한다. 끝난 판은 이어 할 것이 없으므로 지운다. */
export function saveGame(game) {
  const savedGame = game.result ? null : packGame(game);
  writeStorage(GAME_KEY, JSON.stringify(savedGame));
}

/** 저장한 판을 지운다. */
export function clearSavedGame() {
  writeStorage(GAME_KEY, JSON.stringify(null));
}

/** 하던 판을 불러온다. 없거나 읽을 수 없으면 null이다. */
export function loadGame() {
  return unpackGame(readSavedData(GAME_KEY));
}

/** 나중에 형식을 확인할 수 있게 표시를 붙인다. */
export function packGame(game) {
  return { format: GAME_FORMAT, game };
}

/** 지금 형식으로 저장된 판을 꺼낸다. 덱이 한 장 적던 때의 판은 카드를 더해 꺼내고, 그 밖에는 null이다. */
export function unpackGame(savedData) {
  if (savedData?.format === SMALLER_DECK_FORMAT) {
    const { game } = savedData;
    // 이 형식은 난이도를 고르기 전의 판도 저장했으므로, 손대지 않은 첫날이면 버리고 다시 묻는다.
    if (isBeforeFirstAction(game)) return null;

    // 맨 아래에 넣어야 다음에 뽑을 카드가 바뀌지 않는다.
    return { ...game, drawPile: [DECK_UPGRADE_CARD, ...game.drawPile] };
  }

  return savedData?.format === GAME_FORMAT ? savedData.game : null;
}

/** 저장된 자료를 읽는다. 없거나 읽을 수 없으면 null이다. */
function readSavedData(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

/** 저장된 정수를 읽는다. 범위를 벗어났거나 저장이 막혔으면 null이다. */
function readWholeNumber(key, minimum, maximum) {
  try {
    const value = Number(localStorage.getItem(key));
    const isValid = Number.isInteger(value) && value >= minimum && value <= maximum;
    return isValid ? value : null;
  } catch {
    return null;
  }
}

/** 값을 저장한다. */
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 저장이 막힌 브라우저에서도 이번 접속 동안은 할 수 있으므로 넘어간다.
  }
}
