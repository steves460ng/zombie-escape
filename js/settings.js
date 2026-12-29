// 역할: 플레이어가 고른 설정을 브라우저에 저장하고 불러온다.
import { DEFAULT_DIFFICULTY, MAX_DIFFICULTY } from './data/config.js';

const DIFFICULTY_KEY = 'zombie-escape-difficulty';

/** 저장한 난이도를 불러온다. 없거나 잘못된 값이면 기본 난이도다. */
export function loadDifficulty() {
  const difficulty = Number(readStorage(DIFFICULTY_KEY));
  const isValid = Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= MAX_DIFFICULTY;
  return isValid ? difficulty : DEFAULT_DIFFICULTY;
}

/** 난이도를 저장한다. */
export function saveDifficulty(difficulty) {
  try {
    localStorage.setItem(DIFFICULTY_KEY, difficulty);
  } catch {
    // 저장이 막힌 브라우저에서도 이번 접속 동안은 고른 난이도로 할 수 있으므로 넘어간다.
  }
}

/** 저장된 값을 읽는다. 저장이 막힌 브라우저에서는 null이다. */
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
