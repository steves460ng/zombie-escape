// 역할: 남은 턴 같은 현황, 안내 문구, 손패를 그린다.
import { BITE_LIMIT, CARD_TYPES, EXIT_CELL, SUPPLY_GOAL } from '../data/config.js';
import { CARD_TEXTS, DIALOG_TEXTS, LABELS, MESSAGES, STATUS_TEXTS } from '../data/texts.js';
import { canToggleLock, findCardProblem } from '../rules/cards.js';
import { canEscape, countTurnsToNightSpawn } from '../rules/game.js';
import { createElement, fillCard, getElement } from './element.js';

// 남은 턴이 이 수 이하면 현황을 붉게 표시한다.
const LOW_TURN_COUNT = 5;

/** 현황, 안내 문구, 손패를 현재 상태로 맞춘다. */
export function renderPanel(game, canUndo) {
  renderStatus(game);
  getElement('message').textContent = findMessage(game);
  getElement('hand').replaceChildren(
    ...game.hand.map((cardId, index) => createHandSlot(game, cardId, index)),
  );
  renderEscapeButton(game);
  getElement('undo').disabled = !canUndo;
}

/** 출구에 서면 탈출 버튼을 보여 준다. 물자가 모자라면 누를 수 없게 하고 이유를 적는다. */
function renderEscapeButton(game) {
  const button = getElement('escape');
  const missingCount = SUPPLY_GOAL - game.supplies;

  button.hidden = game.playerCell !== EXIT_CELL;
  button.disabled = !canEscape(game);
  button.textContent = missingCount > 0 ? STATUS_TEXTS.missingSupplies(missingCount) : LABELS.escape;
}

/** 화면 낭독기가 읽을 안내 문구를 고른다. 알릴 것이 없으면 빈 문자열이다. */
function findMessage(game) {
  if (game.message) return game.message;
  return game.movePoints > 0 ? MESSAGES.movesLeft(game.movePoints) : '';
}

/** 남은 턴, 물자, 물림을 그린다. */
function renderStatus(game) {
  const isNight = game.turnsLeft === 0;
  const turnLabel = isNight ? STATUS_TEXTS.nightSpawn : STATUS_TEXTS.turns;
  const turnCount = isNight ? countTurnsToNightSpawn(game) : game.turnsLeft;
  const isShortOfTime = game.turnsLeft <= LOW_TURN_COUNT;
  const isLastBite = game.bites === BITE_LIMIT - 1;
  getElement('status').replaceChildren(
    createStatusItem(turnLabel, STATUS_TEXTS.turnCount(turnCount), isShortOfTime),
    createStatusItem(STATUS_TEXTS.supplies, STATUS_TEXTS.progress(game.supplies, SUPPLY_GOAL), false),
    createStatusItem(STATUS_TEXTS.bites, STATUS_TEXTS.progress(game.bites, BITE_LIMIT), isLastBite),
  );
}

/** 현황 한 칸을 만든다. */
function createStatusItem(label, value, isAlert) {
  const item = createElement('div', isAlert ? 'alert' : '', label);
  item.append(createElement('b', '', value));
  return item;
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
