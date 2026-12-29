// 역할: 남은 턴 같은 현황, 안내 문구, 손패를 그린다.
import { BITE_LIMIT, CARD_TYPES, SUPPLY_GOAL } from '../data/config.js';
import { DIALOG_TEXTS, MESSAGES, STATUS_TEXTS } from '../data/texts.js';
import { canEscape, countTurnsToNightSpawn } from '../rules/game.js';
import { createElement, fillCard, getElement } from './element.js';

// 남은 턴이 이 수 이하면 현황을 붉게 표시한다.
const LOW_TURN_COUNT = 5;

/** 현황, 안내 문구, 손패를 현재 상태로 맞춘다. */
export function renderPanel(game, canUndo) {
  renderStatus(game);
  getElement('message').textContent = findMessage(game);
  getElement('hand').replaceChildren(
    ...game.hand.map((cardId, index) => createHandCard(game, cardId, index)),
    ...game.keptCards.map(createKeptCard),
  );
  getElement('escape').hidden = !canEscape(game);
  getElement('undo').disabled = !canUndo;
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

/** 손패의 카드 한 장을 만든다. */
function createHandCard(game, cardId, index) {
  const card = createElement('button', 'card');
  card.dataset.handIndex = index;
  card.disabled = Boolean(CARD_TYPES[cardId].isBlocked);
  card.classList.toggle('selected', cardId === 'stone' && game.isPickingSiren);
  fillCard(card, cardId);
  return card;
}

/** 보관해서 잠긴 카드 한 장을 만든다. */
function createKeptCard(cardId, index) {
  const card = createElement('button', 'card kept');
  card.dataset.keptIndex = index;
  fillCard(card, cardId);
  card.querySelector('small').textContent = DIALOG_TEXTS.keptCard;
  return card;
}
