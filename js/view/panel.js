// 역할: 생존 날짜, 안내 문구, 손패를 그린다.
import { CARD_TYPES } from '../data/config.js';
import { CARD_TEXTS, DIALOG_TEXTS, MESSAGES, SURVIVAL_DAY } from '../data/texts.js';
import { canToggleLock, findCardProblem } from '../rules/cards.js';
import { canEscape } from '../rules/game.js';
import { createElement, fillCard, getElement } from './element.js';

/** 생존 날짜, 안내 문구, 손패를 현재 상태로 맞춘다. */
export function renderPanel(game, canUndo) {
  getElement('survival-day').textContent = SURVIVAL_DAY(game.day);
  getElement('message').textContent = findMessage(game);
  getElement('hand').replaceChildren(
    ...game.hand.map((cardId, index) => createHandSlot(game, cardId, index)),
  );
  getElement('escape').hidden = !canEscape(game);
  getElement('undo').disabled = !canUndo;
}

/** 화면 낭독기가 읽을 안내 문구를 고른다. 알릴 것이 없으면 빈 문자열이다. */
function findMessage(game) {
  if (game.message) return game.message;
  return game.movePoints > 0 ? MESSAGES.movesLeft(game.movePoints) : '';
}

/** 손패의 카드 한 장과 그 아래 열쇠를 만든다. */
function createHandSlot(game, cardId, index) {
  const slot = createElement('div', 'hand-slot');
  slot.append(createHandCard(game, cardId, index));
  if (!CARD_TYPES[cardId].isBlocked) slot.append(createLockButton(game, cardId, index));
  return slot;
}

/** 누르면 바로 쓰는 카드를 만든다. */
function createHandCard(game, cardId, index) {
  const isLocked = game.lockedIndexes.includes(index);
  const card = createElement('button', 'card');
  card.dataset.handIndex = index;
  card.disabled = Boolean(CARD_TYPES[cardId].isBlocked);
  card.classList.toggle('selected', index === game.pickingIndex);
  card.classList.toggle('locked', isLocked);
  // 눌러도 반응이 없는 카드를 고장으로 오해하지 않게 흐리게 보여 준다.
  card.classList.toggle('unusable', findCardProblem(game, cardId) !== '');
  fillCard(card, cardId);
  return card;
}

/** 카드를 잠그거나 푸는 열쇠 버튼을 만든다. */
function createLockButton(game, cardId, index) {
  const button = createElement('button', 'lock');
  button.dataset.lockIndex = index;
  button.disabled = !canToggleLock(game, index);
  button.ariaLabel = DIALOG_TEXTS.lockCard(CARD_TEXTS[cardId].name);
  button.ariaPressed = game.lockedIndexes.includes(index);
  return button;
}
