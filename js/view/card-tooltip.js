// 역할: 덱 정리 페이지에서 카드에 마우스를 올리거나 손가락으로 길게 누르면 설명을 띄운다.
import { CARD_HOLD_MILLISECONDS } from '../data/graphics.js';
import { CARD_TEXTS } from '../data/texts.js';
import { getElement } from './element.js';

// 툴팁과 카드 사이, 툴팁과 화면 끝 사이에 두는 간격(px)이다.
const TOOLTIP_GAP = 8;

let holdTimer = null;
let isOpenedByHold = false;

/** 덱 정리 페이지의 마우스와 손가락 움직임에 툴팁을 연결한다. */
export function connectCardTooltip() {
  const page = getElement('pack-page');
  page.addEventListener('pointerover', handleHover);
  page.addEventListener('pointerdown', startHold);
  for (const eventName of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) {
    page.addEventListener(eventName, hideCardTooltip);
  }

  // 카드를 옮기는 누름보다 먼저 받아야 막을 수 있으므로 내려가는 단계에서 듣는다.
  page.addEventListener('click', ignoreClickAfterHold, { capture: true });
  page.addEventListener('contextmenu', preventCardMenu);
}

/** 툴팁을 숨기고, 길게 누르는 중이었으면 그만 기다린다. */
export function hideCardTooltip() {
  clearTimeout(holdTimer);
  getElement('card-tooltip').hidden = true;
}

/** 마우스가 카드 위에 있으면 설명을 띄우고, 벗어나면 숨긴다. */
function handleHover({ target, pointerType }) {
  // 손가락은 닿기만 해도 이 신호가 오므로 길게 누를 때만 띄운다.
  if (pointerType === 'touch') return;

  const card = target.closest('.card');
  if (card) showCardTooltip(card);
  else hideCardTooltip();
}

/** 손가락으로 카드를 누르면 정해진 시간 뒤에 설명을 띄운다. */
function startHold({ target, pointerType }) {
  isOpenedByHold = false;
  if (pointerType !== 'touch') return;

  hideCardTooltip();
  const card = target.closest('.card');
  if (!card) return;

  holdTimer = setTimeout(() => {
    isOpenedByHold = true;
    showCardTooltip(card);
  }, CARD_HOLD_MILLISECONDS);
}

/** 설명을 보려고 길게 누른 카드가 손을 뗄 때 옮겨지지 않게 한다. */
function ignoreClickAfterHold(event) {
  if (!isOpenedByHold) return;

  isOpenedByHold = false;
  event.stopPropagation();
}

/** 휴대폰에서 길게 누를 때 뜨는 그림 메뉴가 설명을 가로막지 않게 한다. */
function preventCardMenu(event) {
  if (event.target.closest('.card')) event.preventDefault();
}

/** 카드 위쪽에 설명을 띄운다. 위에 자리가 없으면 아래쪽에 띄운다. */
function showCardTooltip(card) {
  const tooltip = getElement('card-tooltip');
  tooltip.textContent = CARD_TEXTS[card.dataset.cardId].text;
  // 숨긴 요소는 크기를 잴 수 없으므로 먼저 보이게 한다.
  tooltip.hidden = false;

  const cardBox = card.getBoundingClientRect();
  const { width, height } = tooltip.getBoundingClientRect();
  const centeredLeft = cardBox.left + (cardBox.width - width) / 2;
  const maximumLeft = document.documentElement.clientWidth - width - TOOLTIP_GAP;
  const left = Math.max(TOOLTIP_GAP, Math.min(centeredLeft, maximumLeft));

  const topAboveCard = cardBox.top - height - TOOLTIP_GAP;
  const hasRoomAbove = topAboveCard >= TOOLTIP_GAP;
  const top = hasRoomAbove ? topAboveCard : cardBox.bottom + TOOLTIP_GAP;

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}
