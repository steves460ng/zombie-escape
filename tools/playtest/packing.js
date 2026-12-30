// 역할: 하루를 버틴 뒤 봇이 다음 날 덱을 고른다.
import { createPack, DECK_SIZE } from '../../js/rules/deck.js';
import { drawGaussian } from './judgment.js';

const CARD_VALUES = {
  search: 9,
  sprint: 7,
  crowbar: 7,
  hide: 7,
  run: 5.5,
  flashlight: 5,
  walk: 4,
  fight: 4,
  stone: 3,
  bandage: 1,
};
// 같은 카드가 겹칠수록 덜 쓸모 있어, 한 장 늘 때마다 가치를 이만큼 곱한다.
const DUPLICATE_SCALE = 0.85;

/** 정리 화면에 나온 카드 중에서 가치가 높아 보이는 순서로 덱을 채운다. */
export function choosePackedDeck(game, startingDeck, persona) {
  const pack = createPack(game, startingDeck);
  const remainingCards = [...pack.deck, ...pack.spares].map((card) => card.cardId);
  const perceivedValues = perceiveCardValues(persona);
  // 마지막 수색은 뺄 수 없는 규칙이라 먼저 넣는다.
  const deck = remainingCards.splice(remainingCards.indexOf('search'), 1);

  while (deck.length < DECK_SIZE) {
    const scores = remainingCards.map((cardId) => scoreCard(deck, perceivedValues, cardId));
    const bestIndex = scores.indexOf(Math.max(...scores));
    deck.push(...remainingCards.splice(bestIndex, 1));
  }
  return deck;
}

/** 사람마다 카드 가치를 조금씩 다르게 느끼게 한다. */
function perceiveCardValues(persona) {
  const entries = Object.entries(CARD_VALUES);
  return Object.fromEntries(
    entries.map(([cardId, value]) => [cardId, Math.max(0, value + drawGaussian() * persona.packNoise)]),
  );
}

/** 이미 덱에 있는 장수를 생각해 카드의 가치를 매긴다. */
function scoreCard(deck, perceivedValues, cardId) {
  const ownedCount = deck.filter((ownedCard) => ownedCard === cardId).length;
  return perceivedValues[cardId] * DUPLICATE_SCALE ** ownedCount;
}
