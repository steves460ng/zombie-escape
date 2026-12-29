// 역할: 난이도와 버틴 날짜를 브라우저에 저장하고 불러온다.
import { DEFAULT_DIFFICULTY, FIRST_DAY, LAST_DAY, MAX_DIFFICULTY } from './data/config.js';

const DIFFICULTY_KEY = 'zombie-escape-difficulty';
const DAY_KEY = 'zombie-escape-day';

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
