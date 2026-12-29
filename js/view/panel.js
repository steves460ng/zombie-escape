// 역할: 남은 턴 같은 현황, 안내 문구, 손패, 좀비 안내를 그린다.
import { BITE_LIMIT, CARD_TYPES, SUPPLY_GOAL, ZOMBIE_TYPES } from '../data/config.js';
import { SPRITES } from '../data/graphics.js';
import { MESSAGES, STATUS_TEXTS, ZOMBIE_TEXTS } from '../data/texts.js';
import { canEscape } from '../rules/game.js';
import { createElement, createImage, fillCard, getElement } from './element.js';

// 남은 턴이 이 수 이하면 현황을 붉게 표시한다.
const LOW_TURN_COUNT = 5;

/** 현황, 안내 문구, 손패를 현재 상태로 맞춘다. */
export function renderPanel(game, canUndo) {
  renderStatus(game);
  getElement('message').textContent = game.message || MESSAGES.movesLeft(game.movePoints);
  getElement('hand').replaceChildren(
    ...game.hand.map((cardId, index) => createHandCard(game, cardId, index)),
  );
  getElement('escape').hidden = !canEscape(game);
  getElement('undo').disabled = !canUndo;
}

/** 남은 턴, 물자, 물림을 그린다. */
function renderStatus(game) {
  const isShortOfTime = game.turnsLeft <= LOW_TURN_COUNT;
  const isLastBite = game.bites === BITE_LIMIT - 1;
  getElement('status').replaceChildren(
    createStatusItem(STATUS_TEXTS.turns, STATUS_TEXTS.turnCount(game.turnsLeft), isShortOfTime),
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

/** 게임판 아래의 좀비 종류 안내를 채운다. */
export function buildZombieGuide() {
  const items = Object.keys(ZOMBIE_TYPES).map(createZombieGuideItem);
  getElement('zombie-guide').replaceChildren(...items);
}

/** 좀비 한 종류의 그림과 설명을 만든다. */
function createZombieGuideItem(type) {
  const { name, text } = ZOMBIE_TEXTS[type];
  const label = createElement('span', '', text);
  label.prepend(createElement('b', '', name));

  const item = createElement('div');
  item.append(createImage(SPRITES[type].source), label);
  return item;
}
