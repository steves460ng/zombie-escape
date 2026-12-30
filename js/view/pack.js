// 역할: 하루를 버틴 뒤 나오는 덱 정리 페이지를 그린다.
import { CARD_TEXTS, PACK_TEXTS, STATUS_TEXTS } from '../data/texts.js';
import { canRemoveCard, DECK_SIZE, isPackFull } from '../rules/deck.js';
import { hideCardTooltip } from './card-tooltip.js';
import { createElement, fillCard, getElement } from './element.js';

// 두고 갈 카드가 이 종류 수를 넘으면 카드를 줄여 한 줄에 더 놓는다.
const LARGE_SPARE_LIMIT = 4;

/** 덱 정리 페이지를 연다. */
export function openPackPage(pack) {
  renderPackPage(pack);
  const page = getElement('pack-page');
  if (!page.open) page.showModal();
}

/** 가져갈 덱과 두고 갈 카드를 지금 상태로 맞춘다. */
export function renderPackPage(pack) {
  // 설명을 띄운 카드가 새로 그려져 사라지므로 설명도 함께 치운다.
  hideCardTooltip();
  const isFull = isPackFull(pack);
  const emptyCount = DECK_SIZE - pack.deck.length;
  const emptySlots = Array.from({ length: emptyCount }, () => createElement('div', 'empty-slot'));
  const count = getElement('pack-count');
  count.textContent = STATUS_TEXTS.progress(pack.deck.length, DECK_SIZE);
  count.className = isFull ? '' : 'short';

  getElement('pack-deck').replaceChildren(
    ...pack.deck.map((card, index) => createDeckCard(pack, card, index)),
    ...emptySlots,
  );
  renderSpares(pack.spares);
  getElement('start-next-day').disabled = !isFull;
}

/** 덱이 꽉 차서 더 넣을 수 없음을 장수를 흔들어 알린다. */
export function shakePackCount() {
  const count = getElement('pack-count');
  count.classList.remove('refused');
  // 연달아 눌러도 다시 흔들리도록 화면 계산을 한 번 끝내게 한다.
  void count.offsetWidth;
  count.classList.add('refused');
}

/** 가져갈 카드 한 장을 만든다. */
function createDeckCard(pack, card, index) {
  const button = createPackCard(card.cardId, card.isNew);
  button.dataset.deckIndex = index;

  const isFixed = !canRemoveCard(pack, index);
  button.classList.toggle('fixed', isFixed);
  button.ariaDisabled = isFixed;
  return button;
}

/** 두고 갈 카드를 종류별로 묶어 그린다. */
function renderSpares(spares) {
  const cardIds = [...new Set(spares.map((card) => card.cardId))];
  const container = getElement('pack-spares');
  container.classList.toggle('many', cardIds.length > LARGE_SPARE_LIMIT);
  container.replaceChildren(...cardIds.map((cardId) => createSpareCard(spares, cardId)));
}

/** 같은 카드 묶음을 장수와 함께 만든다. 누르면 그중 첫 장을 옮긴다. */
function createSpareCard(spares, cardId) {
  const sameCards = spares.filter((card) => card.cardId === cardId);
  const hasNewCard = sameCards.some((card) => card.isNew);
  const button = createPackCard(cardId, hasNewCard);
  button.dataset.spareIndex = spares.findIndex((card) => card.cardId === cardId);

  if (sameCards.length > 1) {
    button.append(createElement('span', 'copies', PACK_TEXTS.copies(sameCards.length)));
  }
  return button;
}

/** 그림과 이름이 있는 카드를 만든다. 오늘 얻은 카드에는 점을 찍는다. */
function createPackCard(cardId, isNew) {
  const button = createElement('button', 'card');
  fillCard(button, cardId);
  button.dataset.cardId = cardId;
  // 설명 글자는 숨겨져 있으므로 화면 낭독기에는 따로 알려 준다.
  button.setAttribute('aria-description', CARD_TEXTS[cardId].text);
  if (!isNew) return button;

  const mark = createElement('span', 'new-mark');
  mark.role = 'img';
  mark.ariaLabel = PACK_TEXTS.newCard;
  button.append(mark);
  return button;
}
