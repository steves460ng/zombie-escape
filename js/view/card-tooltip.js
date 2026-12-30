// 역할: 덱 정리 페이지에서 카드에 마우스를 올리거나 손가락으로 길게 누르면 설명을 띄운다.
import { CARD_HOLD_MILLISECONDS } from '../data/graphics.js';
import { CARD_TEXTS } from '../data/texts.js';
import { getElement } from './element.js';

// 툴팁이 카드의 윗부분을 덮는 정도다. 카드 높이의 이만큼을 덮고 이름은 가리지 않는다.
const COVERED_CARD_RATIO = 0.3;
// 툴팁과 화면 끝 사이에 두는 가장 좁은 간격(px)이다.
const SCREEN_EDGE_GAP = 8;

// 가만히 눌러도 손가락은 조금씩 흔들리므로, 이만큼(px) 넘게 움직여야 화면을 미는 것으로 본다.
const LONGEST_HOLD_MOVE = 20;

let holdTimer = null;
let holdStart = null;
let isOpenedByHold = false;

/** 덱 정리 페이지의 마우스와 손가락 움직임에 툴팁을 연결한다. */
export function connectCardTooltip() {
  const page = getElement('pack-page');
  page.addEventListener('pointerover', handleHover);
  page.addEventListener('pointerleave', handleMouseLeave);
  page.addEventListener('wheel', hideCardTooltip, { passive: true });

  // 안드로이드는 길게 누르면 손을 떼지 않아도 취소 신호(pointercancel, touchcancel)를 보내기도 한다.
  // 그때도 설명이 떠야 하므로 취소 신호는 일부러 듣지 않는다.
  page.addEventListener('touchstart', startHold, { passive: true });
  page.addEventListener('touchmove', stopHoldWhenMoved, { passive: true });
  page.addEventListener('touchend', stopWaiting);

  // 카드를 옮기는 누름보다 먼저 받아야 막을 수 있으므로 내려가는 단계에서 듣는다.
  page.addEventListener('click', ignoreClickAfterHold, { capture: true });
  page.addEventListener('contextmenu', openByLongPress);
}

/** 툴팁을 숨기고, 길게 누르는 중이었으면 그만 기다린다. */
export function hideCardTooltip() {
  stopWaiting();
  getElement('card-tooltip').hidden = true;
}

/** 마우스가 카드 위에 있으면 설명을 띄우고, 벗어나면 숨긴다. */
function handleHover({ target, pointerType }) {
  // 손가락은 닿기만 해도 이 신호가 오므로 길게 누를 때만 띄운다.
  if (pointerType === 'touch') return;
  // 카드 사이의 틈을 지날 때마다 숨기면 깜빡이므로 그대로 둔다.
  if (target.matches('#pack-deck, #pack-spares')) return;

  const card = target.closest('.card');
  if (card) showCardTooltip(card);
  else hideCardTooltip();
}

/** 마우스가 페이지를 벗어나면 숨긴다. 손가락은 뗄 때도 이 신호가 오므로 넘어간다. */
function handleMouseLeave({ pointerType }) {
  if (pointerType !== 'touch') hideCardTooltip();
}

/** 손가락으로 카드를 누르면 정해진 시간 뒤에 설명을 띄운다. 떠 있던 설명은 어디를 누르든 숨긴다. */
function startHold({ target, touches }) {
  isOpenedByHold = false;
  hideCardTooltip();

  const card = target.closest('.card');
  if (!card) return;

  holdStart = { x: touches[0].clientX, y: touches[0].clientY };
  holdTimer = setTimeout(() => openByHold(card), CARD_HOLD_MILLISECONDS);
}

/** 길게 누른 카드의 설명을 띄운다. */
function openByHold(card) {
  clearTimeout(holdTimer);
  isOpenedByHold = true;
  showCardTooltip(card);
}

/** 화면을 밀려고 손가락을 움직였으면 설명을 띄우지 않고, 떠 있으면 숨긴다. */
function stopHoldWhenMoved({ touches }) {
  if (!holdStart) return;

  const { clientX, clientY } = touches[0];
  const movedDistance = Math.hypot(clientX - holdStart.x, clientY - holdStart.y);
  if (movedDistance > LONGEST_HOLD_MOVE) hideCardTooltip();
}

/** 길게 누르기를 더 기다리지 않는다. 이미 뜬 설명은 손을 떼고도 읽을 수 있게 남긴다. */
function stopWaiting() {
  clearTimeout(holdTimer);
  holdStart = null;
}

/** 설명을 보려고 길게 누른 카드가 손을 뗄 때 옮겨지지 않게 한다. */
function ignoreClickAfterHold(event) {
  if (!isOpenedByHold) return;

  isOpenedByHold = false;
  event.stopPropagation();
}

/** 휴대폰이 길게 누름을 알아채 메뉴를 띄우려 하면, 메뉴 대신 설명을 띄운다. */
function openByLongPress(event) {
  const card = event.target.closest('.card');
  if (!card) return;

  event.preventDefault();
  // 기기마다 길게 누름으로 보는 시간이 달라, 기다리던 시간이 남았어도 기기의 판단을 따른다.
  if (holdStart) openByHold(card);
}

/** 카드 설명을 그 카드의 그림 위에 겹쳐 띄운다. */
function showCardTooltip(card) {
  const tooltip = getElement('card-tooltip');
  tooltip.textContent = CARD_TEXTS[card.dataset.cardId].text;
  // 숨긴 요소는 크기를 잴 수 없으므로 먼저 보이게 한다.
  tooltip.hidden = false;
  placeOverCard(tooltip, card);
}

/** 툴팁을 카드의 가운데에 맞추되 화면 밖으로 나가지 않게 한다. */
function placeOverCard(tooltip, card) {
  const cardBox = card.getBoundingClientRect();
  const { width, height } = tooltip.getBoundingClientRect();
  const centeredLeft = cardBox.left + (cardBox.width - width) / 2;
  const maximumLeft = document.documentElement.clientWidth - width - SCREEN_EDGE_GAP;
  const left = Math.max(SCREEN_EDGE_GAP, Math.min(centeredLeft, maximumLeft));
  const top = cardBox.top + cardBox.height * COVERED_CARD_RATIO - height;

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(SCREEN_EDGE_GAP, top)}px`;
}
