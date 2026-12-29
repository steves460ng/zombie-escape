// 역할: 수색 보상, 결과, 카드 사용, 내 덱 창과 설정 페이지을 그린다.
import { CARD_TYPES, MAX_DIFFICULTY, SUPPLY_GOAL } from '../data/config.js';
import { CARD_TEXTS, DIALOG_TEXTS, GRADES, RESULT_TITLES } from '../data/texts.js';
import { canKeepCard, findCardProblem, listAllCards } from '../rules/cards.js';
import { createElement, fillCard, getElement } from './element.js';

// 카드 창과 카드, 화면 가장자리 사이에 두는 간격이다.
const DIALOG_GAP_PIXELS = 6;

/** 게임 상태에 맞춰 수색 보상 창이나 결과 창을 연다. */
export function renderEventDialog(game) {
  const dialog = getElement('event-dialog');
  if (!game.lootOffer && !game.result) {
    dialog.close();
    return;
  }

  if (game.lootOffer) fillLootDialog(game);
  else fillResultDialog(game);
  if (!dialog.open) dialog.showModal();
}

/** 창의 제목과 버튼을 바꾼다. */
function fillEventDialog(title, buttons) {
  getElement('event-title').textContent = title;
  getElement('event-choices').replaceChildren(...buttons);
}

/** 수색 보상 창을 채운다. */
function fillLootDialog(game) {
  const buttons = ['supply', ...game.lootOffer].map(createLootButton);
  fillEventDialog(DIALOG_TEXTS.lootTitle, buttons);
}

/** 가져갈 카드 하나를 고르는 버튼을 만든다. */
function createLootButton(cardId) {
  const button = createElement('button', 'card');
  button.dataset.lootCard = cardId;
  fillCard(button, cardId);
  return button;
}

/** 결과 창을 채운다. */
function fillResultDialog(game) {
  const newButton = createElement('button', 'primary', DIALOG_TEXTS.restartNew);
  const sameButton = createElement('button', '', DIALOG_TEXTS.restartSame);

  newButton.dataset.restart = 'new';
  sameButton.dataset.restart = 'same';
  fillEventDialog(findResultTitle(game), [newButton, sameButton]);
}

/** 결과에 맞는 제목을 고른다. */
function findResultTitle(game) {
  if (game.result !== 'escaped') return RESULT_TITLES[game.result];

  const extraSupplies = game.supplies - SUPPLY_GOAL;
  const grade = GRADES[Math.min(extraSupplies, GRADES.length - 1)];
  return RESULT_TITLES.escaped(grade);
}

/** 누른 카드를 사용할지 보관할지 묻는다. */
export function openCardDialog(game, handIndex) {
  const cardId = game.hand[handIndex];
  const problem = findCardProblem(game, cardId);
  const useButton = getElement('use-card');
  const dialog = getElement('card-dialog');

  useButton.disabled = problem !== '';
  // 쓸 수 없는 이유는 화면을 차지하지 않게 마우스를 올리거나 낭독기로만 알린다.
  useButton.title = problem;
  getElement('keep-card').disabled = !canKeepCard(game);
  dialog.ariaLabel = CARD_TEXTS[cardId].name;
  dialog.dataset.handIndex = handIndex;
  dialog.showModal();
  placeAboveCard(dialog, getElement('hand').children[handIndex]);
}

/** 창을 카드 바로 위에 놓되 화면 밖으로 나가지 않게 한다. */
function placeAboveCard(dialog, card) {
  const cardBox = card.getBoundingClientRect();
  const centeredLeft = cardBox.left + (cardBox.width - dialog.offsetWidth) / 2;
  const lastLeft = document.documentElement.clientWidth - dialog.offsetWidth - DIALOG_GAP_PIXELS;
  const top = cardBox.top - dialog.offsetHeight - DIALOG_GAP_PIXELS;

  dialog.style.left = `${Math.max(DIALOG_GAP_PIXELS, Math.min(centeredLeft, lastLeft))}px`;
  dialog.style.top = `${Math.max(DIALOG_GAP_PIXELS, top)}px`;
}

/** 창 바깥을 누르면 닫히게 한다. 닫기 버튼이 차지할 자리를 아낀다. */
export function closeOnOutsideClick(dialog) {
  dialog.addEventListener('click', ({ target, clientX, clientY }) => {
    // 창 바깥을 눌러도 브라우저는 창 자체를 눌렀다고 알려 주므로 위치로 가른다.
    if (target !== dialog) return;

    const box = dialog.getBoundingClientRect();
    const isInsideWidth = clientX >= box.left && clientX <= box.right;
    const isInsideHeight = clientY >= box.top && clientY <= box.bottom;
    if (!isInsideWidth || !isInsideHeight) dialog.close();
  });
}

/** 설정 페이지를 연다. */
export function openSettings(difficulty) {
  renderDifficultyChoices(difficulty);
  getElement('settings-page').showModal();
}

/** 난이도 버튼을 만들고 지금 난이도를 표시한다. */
export function renderDifficultyChoices(difficulty) {
  const levels = Array.from({ length: MAX_DIFFICULTY }, (_, index) => index + 1);
  const buttons = levels.map((level) => createDifficultyButton(level, level === difficulty));
  getElement('difficulty-choices').replaceChildren(...buttons);
}

/** 난이도 하나를 고르는 버튼을 만든다. */
function createDifficultyButton(level, isSelected) {
  const button = createElement('button', isSelected ? 'primary' : '', level);
  button.dataset.difficulty = level;
  button.ariaPressed = isSelected;
  return button;
}

/** 내 덱의 카드를 종류별로 보여 준다. */
export function openDeck(game) {
  const allCards = listAllCards(game);
  const ownedCardIds = Object.keys(CARD_TYPES).filter((cardId) => allCards.includes(cardId));
  const cards = ownedCardIds.map((cardId) => createDeckCard(cardId, allCards));

  getElement('deck-cards').replaceChildren(...cards);
  getElement('deck-dialog').showModal();
}

/** 카드 한 종류를 가진 장수와 함께 만든다. */
function createDeckCard(cardId, allCards) {
  const count = allCards.filter((otherId) => otherId === cardId).length;
  const card = createElement('div', 'card');
  fillCard(card, cardId, DIALOG_TEXTS.deckCount(CARD_TEXTS[cardId].name, count));
  return card;
}
