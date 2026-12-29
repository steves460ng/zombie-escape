// 역할: 화면 요소를 찾거나 만드는 작은 도구를 둔다.
import { BOARD_SIZE } from '../data/config.js';
import { CARD_IMAGES } from '../data/graphics.js';
import { CARD_TEXTS, LABELS, RULES } from '../data/texts.js';
import { findPosition } from '../rules/grid.js';

const CELL_PERCENT = 100 / BOARD_SIZE;

/** id로 화면 요소를 찾는다. */
export function getElement(id) {
  return document.getElementById(id);
}

/** 태그, 클래스, 글자를 정해 새 요소를 만든다. */
export function createElement(tagName, className = '', text = '') {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

/** 장식용 그림을 만든다. 뜻은 옆의 글자가 전하므로 대체 문구는 비운다. */
export function createImage(source) {
  const image = document.createElement('img');
  image.src = source;
  image.alt = '';
  return image;
}

/** 칸 단위 길이를 게임판 폭에 대한 백분율로 바꾼다. */
export function toBoardPercent(cellLength) {
  return `${cellLength * CELL_PERCENT}%`;
}

/** 요소를 칸의 왼쪽 위에 맞춘다. */
export function placeAtCell(element, cell) {
  const { row, column } = findPosition(cell);
  element.style.left = toBoardPercent(column);
  element.style.top = toBoardPercent(row);
}

/** 카드 그림, 이름, 설명을 요소 안에 채운다. 이름이나 설명은 바꿔 적을 수 있다. */
export function fillCard(element, cardId, changedTexts = {}) {
  const { name, text } = { ...CARD_TEXTS[cardId], ...changedTexts };
  element.append(
    createImage(CARD_IMAGES[cardId]),
    createElement('b', '', name),
    createElement('small', '', text),
  );
}

/** index.html의 빈자리에 고정 문구를 채운다. */
export function fillStaticTexts() {
  document.title = LABELS.title;
  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = LABELS[element.dataset.text];
  }
  getElement('rules').replaceChildren(...RULES.map((rule) => createElement('li', '', rule)));
}

/** 움직임 줄이기 설정을 켰는지 알려 준다. */
export function hasReducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}
