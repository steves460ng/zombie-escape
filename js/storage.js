// 역할: 난이도, 효과음, 버틴 날짜, 하던 판을 브라우저에 저장하고 불러온다.
import { BOARD_SIZE, DEFAULT_DIFFICULTY, FIRST_DAY, LAST_DAY, MAX_DIFFICULTY } from './data/config.js';

const DIFFICULTY_KEY = 'zombie-escape-difficulty';
const SOUND_KEY = 'zombie-escape-sound';
const DAY_KEY = 'zombie-escape-day';
const GAME_KEY = 'zombie-escape-game';
// 게임 상태의 형식을 바꾸면 이 값도 바꾼다. 옛 형식의 판을 이어 하다 멈추는 일을 막는다.
const GAME_FORMAT = `maze-${BOARD_SIZE}-day`;

/** 저장한 난이도를 불러온다. 없거나 잘못된 값이면 기본 난이도다. */
export function loadDifficulty() {
  return readWholeNumber(DIFFICULTY_KEY, 1, MAX_DIFFICULTY) ?? DEFAULT_DIFFICULTY;
}

/** 난이도를 저장한다. */
export function saveDifficulty(difficulty) {
  writeStorage(DIFFICULTY_KEY, difficulty);
}

/** 효과음을 켜 두었는지 불러온다. 고른 적이 없으면 켜짐이다. */
export function loadSoundOn() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'false';
  } catch {
    return true;
  }
}

/** 효과음을 켜 두었는지 저장한다. */
export function saveSoundOn(isSoundOn) {
  writeStorage(SOUND_KEY, isSoundOn);
}

/** 오늘이 며칠째인지 불러온다. 없거나 잘못된 값이면 첫날이다. */
export function loadDay() {
  return readWholeNumber(DAY_KEY, FIRST_DAY, LAST_DAY) ?? FIRST_DAY;
}

/** 며칠째인지 저장한다. */
export function saveDay(day) {
  writeStorage(DAY_KEY, day);
}

/** 하던 판을 저장한다. 끝난 판은 이어 할 것이 없으므로 지운다. */
export function saveGame(game) {
  const savedGame = game.result ? null : packGame(game);
  writeStorage(GAME_KEY, JSON.stringify(savedGame));
}

/** 하던 판을 불러온다. 없거나 읽을 수 없으면 null이다. */
export function loadGame() {
  try {
    return unpackGame(JSON.parse(localStorage.getItem(GAME_KEY)));
  } catch {
    return null;
  }
}

/** 나중에 형식을 확인할 수 있게 표시를 붙인다. */
export function packGame(game) {
  return { format: GAME_FORMAT, game };
}

/** 지금 형식으로 저장된 판만 꺼낸다. 아니면 null이다. */
export function unpackGame(savedData) {
  return savedData?.format === GAME_FORMAT ? savedData.game : null;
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
