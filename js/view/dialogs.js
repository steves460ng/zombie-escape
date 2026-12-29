// 역할: 수색 보상, 결과, 이동 확인, 내 덱 창을 그린다.
import { CARD_TYPES, SUPPLY_GOAL } from '../data/config.js';
import { CARD_IMAGES } from '../data/graphics.js';
import { CARD_TEXTS, DIALOG_TEXTS, GRADES, RESULT_TEXTS } from '../data/texts.js';
import { listAllCards } from '../rules/cards.js';
import { createElement, createImage, fillCard, getElement } from './element.js';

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

/** 창의 제목, 설명, 버튼을 바꾼다. */
function fillEventDialog(title, text, buttons) {
  getElement('event-title').textContent = title;
  getElement('event-text').textContent = text;
  getElement('event-choices').replaceChildren(...buttons);
}

/** 수색 보상 창을 채운다. */
function fillLootDialog(game) {
  const buttons = ['supply', ...game.lootOffer].map(createLootButton);
  fillEventDialog(DIALOG_TEXTS.lootTitle, DIALOG_TEXTS.lootText(game.supplies, game.turnsLeft), buttons);
}

/** 가져갈 카드 하나를 고르는 버튼을 만든다. */
function createLootButton(cardId) {
  const { name, text, lootText } = CARD_TEXTS[cardId];
  const label = createElement('div');
  label.append(createElement('b', '', name), createElement('span', '', lootText ?? text));

  const button = createElement('button');
  button.dataset.lootCard = cardId;
  button.append(createImage(CARD_IMAGES[cardId]), label);
  return button;
}

/** 결과 창을 채운다. */
function fillResultDialog(game) {
  const newButton = createElement('button', 'plain primary', DIALOG_TEXTS.restartNew);
  const sameButton = createElement('button', 'plain', DIALOG_TEXTS.restartSame);

  newButton.dataset.restart = 'new';
  sameButton.dataset.restart = 'same';

  const { title, text } = findResultTexts(game);
  fillEventDialog(title, text, [newButton, sameButton]);
}

/** 결과에 맞는 제목과 설명을 고른다. */
function findResultTexts(game) {
  if (game.result !== 'escaped') return RESULT_TEXTS[game.result];

  const extraSupplies = game.supplies - SUPPLY_GOAL;
  const grade = GRADES[Math.min(extraSupplies, GRADES.length - 1)];
  return {
    title: RESULT_TEXTS.escaped.title(grade),
    text: RESULT_TEXTS.escaped.text(game.supplies, game.turnsLeft),
  };
}

/** 이동력이 남았는데 이동 카드를 쓰려 할 때 한 번 묻는다. */
export function openMoveConfirm(game, handIndex) {
  const cardId = game.hand[handIndex];
  const movesAfter = game.movePoints + CARD_TYPES[cardId].move;
  const text = DIALOG_TEXTS.confirmMove(game.movePoints, CARD_TEXTS[cardId].name, movesAfter);

  getElement('confirm-text').textContent = text;
  getElement('confirm-use').dataset.handIndex = handIndex;
  getElement('confirm-dialog').showModal();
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
