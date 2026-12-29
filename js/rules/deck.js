// 역할: 하루를 버틴 뒤 다음 날 가져갈 덱을 고르는 규칙을 다룬다.
import { CARD_TYPES, DECK_UPGRADE_CARD, RESERVE_CARDS, STARTING_DECK } from '../data/config.js';
import { listAllCards } from './cards.js';
import { expandCounts } from './random.js';

const CARD_ORDER = Object.keys(CARD_TYPES);
// 쇠지렛대가 부서지거나 붕대를 써서 모자란 자리는 가장 기본인 이 카드로 채운다.
const FILLER_CARD = 'walk';
// 이 카드가 하나도 없으면 물자를 모을 수 없어 탈출할 수 없다.
const REQUIRED_CARD = 'search';
// 상자에서 나오지 않는 무기라, 한 번 두고 가면 다시 얻을 길이 없으므로 없을 때마다 다시 준다.
const RECOVERED_WEAPON = 'fight';

/** 첫날의 덱을 만든다. */
export function createStartingDeck() {
  return expandCounts(STARTING_DECK);
}

/** 하루에 가져갈 수 있는 장수다. */
export const DECK_SIZE = createStartingDeck().length;

/** 덱의 장수를 늘리기 전에 저장한 덱이면 한 장을 더해, 모아 둔 카드를 잃지 않고 이어 하게 한다. */
export function upgradeDeck(cardIds) {
  const isOldDeck = Array.isArray(cardIds) && cardIds.length === DECK_SIZE - 1;
  return isOldDeck ? [...cardIds, DECK_UPGRADE_CARD] : cardIds;
}

/** 가져갈 수 있는 카드로 장수를 맞춘 덱인지 확인한다. */
export function isValidDeck(cardIds) {
  if (!Array.isArray(cardIds) || cardIds.length !== DECK_SIZE) return false;
  return cardIds.every(isCarriedCard) && cardIds.includes(REQUIRED_CARD);
}

/** 다음 날로 가져갈 수 있는 카드인지 알려 준다. 물자, 부상, 감염은 두고 간다. */
export function isCarriedCard(cardId) {
  return Object.hasOwn(CARD_TYPES, cardId) && !CARD_TYPES[cardId].isBlocked;
}

/** 끝난 판의 카드를 가져갈 덱과 두고 갈 카드로 나눈다. 처음에는 쓰던 덱을 그대로 둔다. */
export function createPack(game, startingDeck) {
  const unmatchedCards = [...startingDeck];
  const pack = { deck: [], spares: [] };

  for (const cardId of listAllCards(game).filter(isCarriedCard)) {
    const matchedIndex = unmatchedCards.indexOf(cardId);
    const isNew = matchedIndex === -1;
    if (!isNew) unmatchedCards.splice(matchedIndex, 1);
    pack[isNew ? 'spares' : 'deck'].push({ cardId, isNew });
  }

  sortCards(pack.spares);
  fillDeck(pack);
  // 새로 얻은 카드로 빈자리를 먼저 채우도록 여유분은 나중에 놓는다.
  addReserveCards(pack);
  return pack;
}

/** 얻지 않아도 넣을 수 있는 기본 카드를 두고 갈 카드에 더한다. */
function addReserveCards(pack) {
  const cardIds = expandCounts(RESERVE_CARDS);
  const hasWeapon = [...pack.deck, ...pack.spares].some((card) => card.cardId === RECOVERED_WEAPON);
  if (!hasWeapon) cardIds.push(RECOVERED_WEAPON);

  const reserveCards = cardIds.map((cardId) => ({ cardId, isNew: false }));
  pack.spares.push(...reserveCards);
  sortCards(pack.spares);
}

/** 써서 없어진 자리를 새로 얻은 카드로 채우고, 그래도 모자라면 기본 카드로 채운다. */
function fillDeck(pack) {
  while (pack.deck.length < DECK_SIZE) {
    pack.deck.push(pack.spares.shift() ?? { cardId: FILLER_CARD, isNew: false });
  }
  sortCards(pack.deck);
}

/** 같은 카드가 모이도록 정해진 순서로 놓는다. */
function sortCards(cards) {
  cards.sort((first, second) => CARD_ORDER.indexOf(first.cardId) - CARD_ORDER.indexOf(second.cardId));
}

/** 덱에서 뺄 수 있는 카드인지 알려 준다. 마지막 수색은 뺄 수 없다. */
export function canRemoveCard(pack, deckIndex) {
  const { cardId } = pack.deck[deckIndex];
  if (cardId !== REQUIRED_CARD) return true;
  return pack.deck.filter((card) => card.cardId === REQUIRED_CARD).length > 1;
}

/** 덱의 카드 한 장을 두고 갈 카드로 옮긴다. 옮겼는지 돌려준다. */
export function removeFromDeck(pack, deckIndex) {
  if (!canRemoveCard(pack, deckIndex)) return false;

  pack.spares.push(...pack.deck.splice(deckIndex, 1));
  sortCards(pack.spares);
  return true;
}

/** 두고 갈 카드 한 장을 덱에 넣는다. 덱이 꽉 찼으면 넣지 않는다. 옮겼는지 돌려준다. */
export function addToDeck(pack, spareIndex) {
  if (isPackFull(pack)) return false;

  pack.deck.push(...pack.spares.splice(spareIndex, 1));
  sortCards(pack.deck);
  return true;
}

/** 덱의 장수를 다 채웠는지 알려 준다. */
export function isPackFull(pack) {
  return pack.deck.length >= DECK_SIZE;
}
