// 역할: 첫날을 시작하기 전에 난이도를 고르는 화면을 보여 준다.
import { MAX_DIFFICULTY } from '../data/config.js';
import { fillCity } from './city.js';
import { fillCrowd } from './crowd.js';
import { createElement, getElement } from './element.js';

/** 난이도를 고를 때까지 기다린다. 화면은 다음 화면이 덮은 뒤에 부른 쪽에서 닫는다. */
export function askDifficulty(lastDifficulty) {
  const page = getElement('difficulty-page');
  // 뒤로 가기를 연달아 누르면 브라우저가 막아도 닫으므로, 고르기 전이면 다시 연다.
  const reopenPage = () => page.showModal();

  return new Promise((resolve) => {
    const levels = Array.from({ length: MAX_DIFFICULTY }, (_, index) => index + 1);
    const chooseLevel = (level) => {
      page.removeEventListener('close', reopenPage);
      resolve(level);
    };
    const buttons = levels.map((level) =>
      createDifficultyButton(level, level === lastDifficulty, chooseLevel),
    );

    getElement('difficulty-choices').replaceChildren(...buttons);
    page.addEventListener('close', reopenPage);
    fillCity();
    fillCrowd();
    page.showModal();
  });
}

/** 난이도 하나를 고르는 버튼을 만든다. 지난번에 고른 난이도는 눈에 띄게 한다. */
function createDifficultyButton(level, isLastChoice, chooseLevel) {
  const button = createElement('button', isLastChoice ? 'primary' : '', level);
  button.dataset.difficulty = level;
  // 처음 열렸을 때 엔터만 눌러도 지난번 난이도로 시작한다.
  button.autofocus = isLastChoice;
  button.addEventListener('click', () => chooseLevel(level));
  return button;
}
