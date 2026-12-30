// 역할: 수색 보상, 결과, 내 덱 창과 설정 페이지를 그린다.
import { CARD_TYPES, FIRST_DAY, SUPPLY_GOAL } from '../data/config.js';
import { RESULT_IMAGES } from '../data/graphics.js';
import { CARD_TEXTS, DIALOG_TEXTS, GRADES, LABELS, RESULT_TITLES, VOLUME_LABEL } from '../data/texts.js';
import { hasEnoughSupplies, listAllCards } from '../rules/cards.js';
import { findNextDay, hasReachedEnding } from '../rules/game.js';
import { createElement, fillCard, getElement } from './element.js';
import { createImage } from './images.js';
import { getMusicVolume, hasMusicOn } from './music.js';
import { renderShareNote } from './share.js';
import { getEffectsVolume, hasEffectsOn } from './sound-effects.js';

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

/** 창의 제목, 그림, 버튼을 바꾼다. 그림은 없어도 된다. */
function fillEventDialog(title, buttons, imageSource = '') {
  replaceEventImage(imageSource);
  getElement('event-title').textContent = title;
  getElement('event-choices').replaceChildren(...buttons);
}

/** 창의 그림을 바꾼다. */
function replaceEventImage(imageSource) {
  const previousImage = getElement('event-image');
  if (previousImage.getAttribute('src') === imageSource) return;

  // 주소만 바꾸면 새 그림을 받는 동안 지난 결과의 그림이 남으므로 요소를 새로 만든다.
  const image = imageSource ? createImage(imageSource) : createElement('img');
  image.id = previousImage.id;
  image.hidden = imageSource === '';
  previousImage.replaceWith(image);
}

/** 수색 보상 창을 채운다. */
function fillLootDialog(game) {
  const supplyText = hasEnoughSupplies(game) ? DIALOG_TEXTS.randomItem : CARD_TEXTS.supply.text;
  const buttons = [
    createLootButton('supply', supplyText),
    ...game.lootOffer.map((cardId) => createLootButton(cardId, CARD_TEXTS[cardId].text)),
  ];
  fillEventDialog(DIALOG_TEXTS.lootTitle, buttons);
}

/** 가져갈 카드 하나를 고르는 버튼을 만든다. */
function createLootButton(cardId, text) {
  const button = createElement('button', 'card');
  button.dataset.lootCard = cardId;
  fillCard(button, cardId, { text });
  return button;
}

/** 결과 창을 채운다. */
function fillResultDialog(game) {
  const button = createElement('button', 'primary', findStartButtonText(game));
  button.dataset.action = 'start';
  fillEventDialog(findResultTitle(game), [button], RESULT_IMAGES[game.result]);
}

/** 결과 창에서 다음으로 넘어가는 버튼의 글자를 고른다. */
function findStartButtonText(game) {
  if (hasReachedEnding(game)) return DIALOG_TEXTS.ending;
  return findNextDay(game) === FIRST_DAY ? DIALOG_TEXTS.restart : DIALOG_TEXTS.nextDay;
}

/** 결과에 맞는 제목을 고른다. */
function findResultTitle(game) {
  if (game.result !== 'escaped') return RESULT_TITLES[game.result];

  const extraSupplies = game.supplies - SUPPLY_GOAL;
  const grade = GRADES[Math.min(extraSupplies, GRADES.length - 1)];
  return RESULT_TITLES.escaped(grade);
}

/** 걸음이 남았는데도 이동 카드를 쓸지 묻는다. */
export function askEarlyMove(game, handIndex) {
  const dialog = getElement('move-dialog');
  // 확인을 누를 때 어느 카드였는지 알 수 있게 적어 둔다.
  dialog.dataset.handIndex = handIndex;
  getElement('move-title').textContent = DIALOG_TEXTS.movesRemain(game.movePoints);
  placeOnBoard(dialog);
  dialog.showModal();
}

/** 창이 지도 아래쪽 가운데에 뜨도록 지도의 위치를 CSS에 넘긴다. */
function placeOnBoard(dialog) {
  const board = getElement('board').getBoundingClientRect();
  dialog.style.setProperty('--board-center', `${board.left + board.width / 2}px`);
  dialog.style.setProperty('--board-bottom', `${board.bottom}px`);
}

/** 설정 페이지를 연다. */
export function openSettings() {
  renderSoundOptions();
  renderShareNote('');
  renderRestartButton(false);
  getElement('settings-page').showModal();
}

/** 소리마다 켜졌는지와 크기를 보여 준다. 꺼 둔 소리의 크기는 바꿀 수 없게 한다. */
export function renderSoundOptions() {
  renderSoundOption('music', LABELS.music, hasMusicOn(), getMusicVolume());
  renderSoundOption('effects', LABELS.soundEffects, hasEffectsOn(), getEffectsVolume());
}

/** 소리 하나의 체크 칸과 크기 막대를 맞춘다. */
function renderSoundOption(name, label, isOn, volume) {
  getElement(`toggle-${name}`).checked = isOn;
  const slider = getElement(`${name}-volume`);
  slider.value = volume;
  slider.disabled = !isOn;
  slider.ariaLabel = VOLUME_LABEL(label);
}

/** 처음부터 다시하기 버튼을 그린다. 한 번 누른 뒤에는 한 번 더 누르라고 알린다. */
export function renderRestartButton(isConfirming) {
  const button = getElement('restart-game');
  button.textContent = isConfirming ? DIALOG_TEXTS.confirmRestart : DIALOG_TEXTS.restartFromFirstDay;
  button.classList.toggle('confirming', isConfirming);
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
  fillCard(card, cardId, { name: DIALOG_TEXTS.deckCount(CARD_TEXTS[cardId].name, count) });
  return card;
}
