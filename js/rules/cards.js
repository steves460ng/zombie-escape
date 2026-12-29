// 역할: 카드를 뽑고, 쓰고, 덱에 넣는 규칙을 다룬다.
import {
  CARD_TYPES,
  FIGHT_BITE_CHANCE,
  FLASHLIGHT_STEPS,
  ITEM_DROP_CHANCE,
  KEPT_CARD_LIMIT,
  REWARD_CARDS,
  REWARD_CHOICE_COUNT,
  SUPPLY_GOAL,
} from '../data/config.js';
import { CARD_TEXTS, MESSAGES, PROBLEMS } from '../data/texts.js';
import { canSee, measureDistances } from './grid.js';
import { shuffleItems } from './random.js';
import { revealCells, ringSiren } from './map-events.js';
import { findNearbyZombieCells, takeBite, updateChases } from './zombies.js';

/** 카드를 썼을 때 일어나는 일이다. 이동 카드는 applyMoveCard에서 따로 처리한다. */
const CARD_EFFECTS = {
  search: offerLoot,
  hide: hidePlayer,
  fight: fightWithBat,
  stone: throwStone,
  crowbar: killZombie,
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

/** 손패와 두 더미의 카드를 모두 모은다. */
export function listAllCards(game) {
  return [...game.hand, ...game.drawPile, ...game.discardPile];
}

/** 돌을 던질 수 있는 싸이렌을 찾는다. */
function findThrowTargets(game) {
  return game.sirenCells.filter((cell) => canSee(game.passages, game.playerCell, cell));
}

/** 카드를 쓸 대상이 될 수 있는 칸을 찾는다. 대상이 필요 없는 카드면 빈 목록이다. */
function findCardTargets(game, cardId) {
  if (cardId === 'stone') return findThrowTargets(game);
  return CARD_TYPES[cardId].isZombieRequired ? findNearbyZombieCells(game) : [];
}

/** 지금 고를 수 있는 칸을 찾는다. 고르는 중이 아니면 빈 목록이다. */
export function findPickTargets(game) {
  if (game.pickingIndex === null) return [];
  return findCardTargets(game, game.hand[game.pickingIndex]);
}

/** 카드를 지금 쓸 수 없는 이유를 돌려준다. 쓸 수 있으면 빈 문자열이다. */
export function findCardProblem(game, cardId) {
  const { isBlocked, isZombieRequired } = CARD_TYPES[cardId];
  const isMissingLoot = cardId === 'search' && !game.lootCells.includes(game.playerCell);
  const isMissingSiren = cardId === 'stone' && findThrowTargets(game).length === 0;
  const isMissingInjury = cardId === 'bandage' && !listAllCards(game).includes('injury');

  if (isBlocked) return PROBLEMS.blocked;
  if (isZombieRequired && findNearbyZombieCells(game).length === 0) return PROBLEMS.noZombie;
  if (isMissingLoot) return PROBLEMS.noLoot;
  if (isMissingSiren) return PROBLEMS.noSiren;
  if (isMissingInjury) return PROBLEMS.noInjury;
  return '';
}

/** 걸음이 남았는데 이동 카드를 쓰려는 것인지 알려 준다. */
export function isMoveCardEarly(game, handIndex) {
  const cardId = game.hand[handIndex];
  const canPlay = cardId && !game.result && !game.lootOffer && !game.lockedIndexes.includes(handIndex);
  return Boolean(canPlay && CARD_TYPES[cardId].move && game.movePoints > 0);
}

/** 손패의 카드를 쓴다. 실제로 썼으면 쓴 결과를, 아니면 null을 돌려준다. */
export function playCard(game, handIndex) {
  const cardId = game.hand[handIndex];
  if (!cardId || game.result || game.lootOffer) return null;
  if (game.lockedIndexes.includes(handIndex)) return null;

  const problem = findCardProblem(game, cardId);
  if (problem) {
    game.message = problem;
    return null;
  }

  const targets = findCardTargets(game, cardId);
  // 돌은 대상이 하나여도 고르게 한다. 울릴 곳을 보고 취소할 수 있어야 하기 때문이다.
  const isPickNeeded = cardId === 'stone' || targets.length > 1;
  if (isPickNeeded) {
    togglePicking(game, handIndex);
    return null;
  }
  return spendCard(game, handIndex, targets[0]);
}

/** 고른 칸에 카드를 쓴다. 실제로 썼으면 쓴 결과를, 아니면 null을 돌려준다. */
export function pickTarget(game, cell) {
  if (!findPickTargets(game).includes(cell)) return null;
  return spendCard(game, game.pickingIndex, cell);
}

/** 카드를 손에서 내고 효과를 일으킨다. 처치한 좀비, 무기가 부서졌는지, 얻은 아이템을 돌려준다. */
function spendCard(game, handIndex, targetCell) {
  const cardId = game.hand[handIndex];
  const zombiesBefore = game.zombies;
  game.pickingIndex = null;
  removeHandCard(game, handIndex);
  const { isSingleUse, breakChance = 0 } = CARD_TYPES[cardId];
  const hasBroken = Math.random() < breakChance;
  if (!isSingleUse && !hasBroken) game.discardPile.push(cardId);

  if (CARD_TYPES[cardId].move) applyMoveCard(game, cardId);
  else CARD_EFFECTS[cardId](game, targetCell);

  const killedZombie = zombiesBefore.find((zombie) => !game.zombies.includes(zombie)) ?? null;
  updateChases(game);
  if (hasBroken) game.message += ` ${MESSAGES.weaponBroken(CARD_TEXTS[cardId].name)}`;

  const gainedCardId = killedZombie ? dropItem(game) : null;
  return { cardId, killedZombie, hasBroken, gainedCardId };
}

/** 처치한 좀비가 가끔 아이템을 남긴다. 얻은 카드를, 없으면 null을 돌려준다. */
function dropItem(game) {
  if (Math.random() >= ITEM_DROP_CHANCE) return null;

  const [cardId] = shuffleItems(REWARD_CARDS);
  game.discardPile.push(cardId);
  game.message += ` ${MESSAGES.cardGained(CARD_TEXTS[cardId].name)}`;
  return cardId;
}

/** 손패에서 카드 한 장을 뺀다. */
function removeHandCard(game, handIndex) {
  game.hand.splice(handIndex, 1);
  // 뒤에 있던 카드가 한 자리씩 당겨지므로 잠근 자리도 함께 당긴다.
  game.lockedIndexes = game.lockedIndexes.map((index) => (index > handIndex ? index - 1 : index));
}

/** 이 카드의 잠금을 지금 바꿀 수 있는지 알려 준다. */
export function canToggleLock(game, handIndex) {
  const cardId = game.hand[handIndex];
  if (!cardId || game.result || game.lootOffer) return false;
  if (CARD_TYPES[cardId].isBlocked) return false;
  return game.lockedIndexes.includes(handIndex) || game.lockedIndexes.length < KEPT_CARD_LIMIT;
}

/** 카드를 잠가 다음 턴까지 보관하거나, 잠근 카드를 푼다. */
export function toggleCardLock(game, handIndex) {
  if (!canToggleLock(game, handIndex)) return;

  const { name } = CARD_TEXTS[game.hand[handIndex]];
  // 대상을 고르던 카드를 잠글 수도 있으므로 고르기를 끝낸다.
  game.pickingIndex = null;

  if (game.lockedIndexes.includes(handIndex)) {
    game.lockedIndexes = game.lockedIndexes.filter((index) => index !== handIndex);
    game.message = MESSAGES.cardReleased(name);
    return;
  }
  game.lockedIndexes.push(handIndex);
  game.message = MESSAGES.cardKept(name);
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

  game.litCells = litCells;
  revealCells(game, litCells);
  drawCards(game, 1);
  game.message = MESSAGES.flashlight;
}

/** 고른 칸의 좀비 하나를 없앤다. */
function killZombie(game, targetCell) {
  const target = game.zombies.find((zombie) => zombie.cell === targetCell);
  game.zombies = game.zombies.filter((zombie) => zombie !== target);
  game.message = MESSAGES.killed;
}

/** 몽둥이로 싸운다. 반드시 다치고 물릴 수도 있다. */
function fightWithBat(game, targetCell) {
  killZombie(game, targetCell);
  game.discardPile.push('injury');
  game.message = MESSAGES.killedHurt;
  if (Math.random() >= FIGHT_BITE_CHANCE) return;

  takeBite(game);
  game.message = MESSAGES.killedBitten;
}

/** 어느 더미에 있든 부상 한 장을 없앤다. */
function removeInjury(game) {
  game.message = MESSAGES.healed;
  const handIndex = game.hand.indexOf('injury');
  if (handIndex !== -1) {
    removeHandCard(game, handIndex);
    return;
  }

  const pile = [game.discardPile, game.drawPile].find((cards) => cards.includes('injury'));
  pile.splice(pile.indexOf('injury'), 1);
}

/** 대상 고르기를 시작한다. 고르던 카드를 다시 누르면 취소한다. */
function togglePicking(game, handIndex) {
  if (game.pickingIndex === handIndex) {
    game.pickingIndex = null;
    game.message = MESSAGES.cancelPicking;
    return;
  }

  game.pickingIndex = handIndex;
  game.message = game.hand[handIndex] === 'stone' ? MESSAGES.pickSiren : MESSAGES.pickZombie;
}

/** 싸이렌에 돌을 던져 울린다. */
function throwStone(game, targetCell) {
  ringSiren(game, targetCell);
  game.message = MESSAGES.sirenThrown;
}

/** 물자를 이미 다 모아서, 더 고르면 무작위 아이템으로 바뀌는지 알려 준다. */
export function hasEnoughSupplies(game) {
  return game.supplies >= SUPPLY_GOAL;
}

/** 수색 보상 하나를 덱에 넣고, 실제로 들어간 카드를 돌려준다. */
export function takeLoot(game, chosenCardId) {
  const isSurplus = chosenCardId === 'supply' && hasEnoughSupplies(game);
  const gainedCardId = isSurplus ? drawSurplusItem(game) : chosenCardId;

  // 등급은 더 챙긴 물자 수로 정하므로 아이템으로 바뀌어도 센다.
  if (chosenCardId === 'supply') game.supplies++;
  game.discardPile.push(gainedCardId);
  game.lootCells = game.lootCells.filter((cell) => cell !== game.playerCell);
  game.lootOffer = null;

  const hasJustReachedGoal = gainedCardId === 'supply' && hasEnoughSupplies(game);
  game.message = hasJustReachedGoal
    ? MESSAGES.goalReached
    : MESSAGES.cardGained(CARD_TEXTS[gainedCardId].name);
  return gainedCardId;
}

/** 넘치는 물자 대신 받을 아이템을 뽑는다. */
function drawSurplusItem(game) {
  // 옆에 보이는 카드가 나오면 무작위로 고른 뜻이 없으므로 뺀다.
  const hiddenItems = REWARD_CARDS.filter((cardId) => !game.lootOffer.includes(cardId));
  return shuffleItems(hiddenItems)[0];
}
