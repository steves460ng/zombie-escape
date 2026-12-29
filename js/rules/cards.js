// 역할: 카드를 뽑고, 쓰고, 덱에 넣는 규칙을 다룬다.
import {
  CARD_TYPES,
  FIGHT_BITE_CHANCE,
  FLASHLIGHT_STEPS,
  KEPT_CARD_LIMIT,
  REWARD_CARDS,
  REWARD_CHOICE_COUNT,
  SUPPLY_GOAL,
} from '../data/config.js';
import { CARD_TEXTS, MESSAGES, PROBLEMS } from '../data/texts.js';
import { canSee, measureDistances } from './grid.js';
import { shuffleItems } from './random.js';
import { revealCells, ringSiren } from './map-events.js';
import { findNearbyZombie, takeBite } from './zombies.js';

/** 카드를 썼을 때 일어나는 일이다. 이동 카드는 applyMoveCard에서 따로 처리한다. */
const CARD_EFFECTS = {
  search: offerLoot,
  hide: hidePlayer,
  fight: fightWithBat,
  crowbar: killNearbyZombie,
  bandage: removeInjury,
  flashlight: lightSurroundings,
};

/** 카드를 뽑고, 더미가 비면 버린 카드를 섞어 다시 쓴다. */
export function drawCards(game, count) {
  for (let drawn = 0; drawn < count; drawn++) {
    if (game.drawPile.length === 0) {
      game.drawPile = shuffleItems(game.discardPile);
      game.discardPile = [];
    }
    if (game.drawPile.length === 0) return;
    game.hand.push(game.drawPile.pop());
  }
}

/** 손패, 보관한 카드, 두 더미의 카드를 모두 모은다. */
export function listAllCards(game) {
  return [...game.hand, ...game.keptCards, ...game.drawPile, ...game.discardPile];
}

/** 돌을 던질 수 있는 싸이렌을 찾는다. */
export function findThrowTargets(game) {
  return game.sirenCells.filter((cell) => canSee(game.passages, game.playerCell, cell));
}

/** 카드를 지금 쓸 수 없는 이유를 돌려준다. 쓸 수 있으면 빈 문자열이다. */
export function findCardProblem(game, cardId) {
  const { isBlocked, isZombieRequired } = CARD_TYPES[cardId];
  const isMissingLoot = cardId === 'search' && !game.lootCells.includes(game.playerCell);
  const isMissingSiren = cardId === 'stone' && findThrowTargets(game).length === 0;
  const isMissingInjury = cardId === 'bandage' && !listAllCards(game).includes('injury');

  if (isBlocked) return PROBLEMS.blocked;
  if (isZombieRequired && !findNearbyZombie(game)) return PROBLEMS.noZombie;
  if (isMissingLoot) return PROBLEMS.noLoot;
  if (isMissingSiren) return PROBLEMS.noSiren;
  if (isMissingInjury) return PROBLEMS.noInjury;
  return '';
}

/** 손패의 카드를 쓴다. */
export function playCard(game, handIndex) {
  const cardId = game.hand[handIndex];
  if (!cardId || game.result || game.lootOffer) return;

  const problem = findCardProblem(game, cardId);
  if (problem) {
    game.message = problem;
    return;
  }

  // 돌은 어느 싸이렌을 울릴지 고른 뒤에 버린다.
  if (cardId === 'stone') {
    togglePickingSiren(game);
    return;
  }

  game.isPickingSiren = false;
  game.hand.splice(handIndex, 1);
  if (!CARD_TYPES[cardId].isSingleUse) game.discardPile.push(cardId);

  if (CARD_TYPES[cardId].move) applyMoveCard(game, cardId);
  else CARD_EFFECTS[cardId](game);
}

/** 카드를 더 보관할 수 있는지 알려 준다. */
export function canKeepCard(game) {
  return game.keptCards.length < KEPT_CARD_LIMIT;
}

/** 손패의 카드를 잠가 다음 턴까지 보관한다. */
export function keepCard(game, handIndex) {
  const cardId = game.hand[handIndex];
  if (!cardId || game.result || game.lootOffer) return;
  if (CARD_TYPES[cardId].isBlocked || !canKeepCard(game)) return;

  // 던지려던 돌을 보관할 수도 있으므로 싸이렌 고르기를 끝낸다.
  game.isPickingSiren = false;
  game.hand.splice(handIndex, 1);
  game.keptCards.push(cardId);
  game.message = MESSAGES.cardKept(CARD_TEXTS[cardId].name);
}

/** 보관한 카드를 손패로 되돌려 이번 턴에 쓸 수 있게 한다. */
export function releaseCard(game, keptIndex) {
  const [cardId] = game.keptCards.splice(keptIndex, 1);
  if (!cardId) return;

  game.hand.push(cardId);
  game.message = MESSAGES.cardReleased(CARD_TEXTS[cardId].name);
}

/** 이동력을 더하고, 시끄러운 카드면 소음을 남긴다. */
function applyMoveCard(game, cardId) {
  const { move, isNoisy } = CARD_TYPES[cardId];
  game.movePoints += move;
  game.message = MESSAGES.movesLeft(game.movePoints);
  if (!isNoisy) return;

  game.hasMadeNoise = true;
  game.message = MESSAGES.noise;
}

/** 상자에서 고를 카드를 정한다. */
function offerLoot(game) {
  game.lootOffer = shuffleItems(REWARD_CARDS).slice(0, REWARD_CHOICE_COUNT);
}

/** 이번 턴 동안 숨는다. */
function hidePlayer(game) {
  game.isHidden = true;
  game.message = MESSAGES.hidden;
}

/** 걸어서 닿는 주변을 밝히고 카드를 한 장 뽑는다. */
function lightSurroundings(game) {
  const distances = measureDistances(game.passages, game.playerCell);
  const litCells = [...distances.keys()].filter((cell) => distances[cell] <= FLASHLIGHT_STEPS);

  revealCells(game, litCells);
  drawCards(game, 1);
  game.message = MESSAGES.flashlight;
}

/** 바로 옆의 좀비를 없앤다. */
function killNearbyZombie(game) {
  const target = findNearbyZombie(game);
  game.zombies = game.zombies.filter((zombie) => zombie !== target);
  game.message = MESSAGES.killed;
}

/** 몽둥이로 싸운다. 반드시 다치고 물릴 수도 있다. */
function fightWithBat(game) {
  killNearbyZombie(game);
  game.discardPile.push('injury');
  game.message = MESSAGES.killedHurt;
  if (Math.random() >= FIGHT_BITE_CHANCE) return;

  takeBite(game);
  game.message = MESSAGES.killedBitten;
}

/** 어느 더미에 있든 부상 한 장을 없앤다. */
function removeInjury(game) {
  const pile = [game.hand, game.discardPile, game.drawPile].find((cards) => cards.includes('injury'));
  pile.splice(pile.indexOf('injury'), 1);
  game.message = MESSAGES.healed;
}

/** 돌을 던질 싸이렌 고르기를 시작하거나 취소한다. */
function togglePickingSiren(game) {
  game.isPickingSiren = !game.isPickingSiren;
  game.message = game.isPickingSiren ? MESSAGES.pickSiren : MESSAGES.cancelStone;
}

/** 발견한 싸이렌에 돌을 던진다. */
export function throwStone(game, cell) {
  const canRing = game.isPickingSiren && findThrowTargets(game).includes(cell);
  if (!canRing) return false;

  game.hand.splice(game.hand.indexOf('stone'), 1);
  game.discardPile.push('stone');
  ringSiren(game, cell);
  game.message = MESSAGES.sirenThrown;
  return true;
}

/** 수색 보상 하나를 덱에 넣는다. */
export function takeLoot(game, cardId) {
  if (cardId === 'supply') game.supplies++;
  game.discardPile.push(cardId);
  game.lootCells = game.lootCells.filter((cell) => cell !== game.playerCell);
  game.lootOffer = null;

  const hasReachedGoal = game.supplies >= SUPPLY_GOAL;
  game.message = hasReachedGoal ? MESSAGES.goalReached : MESSAGES.cardGained(CARD_TEXTS[cardId].name);
}
