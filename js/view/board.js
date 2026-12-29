// 역할: 바닥 칸, 불빛, 좀비의 예상 경로를 그리고 지도를 스크롤한다.
import { BOARD_SIZE, CELL_COUNT, EXIT_CELL, ZOMBIE_TYPES } from '../data/config.js';
import { TILE_TEXTS, ZOMBIE_TEXTS } from '../data/texts.js';
import { findPickTargets } from '../rules/cards.js';
import { canMoveTo } from '../rules/game.js';
import { CELL_CENTER, findPosition } from '../rules/grid.js';
import { findKnownZombies, findVisibleZombies, planZombieMoves } from '../rules/zombies.js';
import { createElement, getElement, placeAtCell } from './element.js';
import { renderActors, renderItems } from './stage.js';

// 예상 경로를 그리는 좌표의 단위다. 칸 하나의 폭이 100이다.
const PLAN_CELL_SIZE = 100;
const PLAN_END_RADIUS = 10;
const JUMP_CURVE_HEIGHT = 90;
const DRAG_THRESHOLD_PIXELS = 6;

/** 게임판 전체를 현재 상태로 맞춘다. */
export function renderBoard(game) {
  const plans = findShownPlans(game);

  renderTiles(game, plans);
  renderPlans(plans);
  renderItems(game);
  renderActors(game);
  renderLights(game);
}

/** 화면에 보여 줄 예상 경로를 고른다. 위협이 안 되거나 위치를 모르는 좀비는 뺀다. */
function findShownPlans(game) {
  if (game.isHidden || game.result) return [];

  const knownZombies = findKnownZombies(game);
  return planZombieMoves(game).filter(
    (plan) => knownZombies.includes(plan.zombie) && isThreatening(game, plan),
  );
}

/** 좀비가 움직이거나, 같은 칸에 서 있다가 물 수 있는지 알려 준다. */
function isThreatening(game, { zombie, path }) {
  const isWaitingToBite = zombie.cell === game.playerCell && !zombie.isStunned;
  return path.length > 1 || isWaitingToBite;
}

/** 바닥 칸을 모두 그린다. */
function renderTiles(game, plans) {
  const marks = {
    knownCells: new Set(game.knownCells),
    dangerCells: new Set(plans.flatMap((plan) => plan.path)),
    pickCells: new Set(findPickTargets(game)),
  };
  const tiles = Array.from({ length: CELL_COUNT }, (_, cell) => createTile(game, cell, marks));
  getElement('tiles').replaceChildren(...tiles);
}

/** 바닥 칸 하나를 만든다. */
function createTile(game, cell, { knownCells, dangerCells, pickCells }) {
  const tile = createElement('button', 'tile');
  tile.dataset.cell = cell;
  tile.classList.toggle('fogged', !knownCells.has(cell));
  tile.classList.toggle('danger', dangerCells.has(cell));
  tile.classList.toggle('target', canMoveTo(game, cell));
  tile.classList.toggle('pick', pickCells.has(cell));
  tile.ariaLabel = describeTile(game, cell, knownCells.has(cell), dangerCells.has(cell));
  return tile;
}

/** 화면 낭독기가 읽을 칸 설명을 만든다. */
function describeTile(game, cell, isKnown, isDangerous) {
  const { row, column } = findPosition(cell);
  const zombie = findVisibleZombies(game).find((other) => other.cell === cell);
  const parts = [TILE_TEXTS.position(row + 1, column + 1)];

  parts.push(isKnown ? TILE_TEXTS[findItemName(game, cell)] : TILE_TEXTS.unknown);
  if (zombie) parts.push(ZOMBIE_TEXTS[zombie.type].name);
  if (isDangerous) parts.push(TILE_TEXTS.danger);

  return parts.join(', ');
}

/** 칸에 놓인 물건의 이름을 찾는다. */
function findItemName(game, cell) {
  if (cell === EXIT_CELL) return 'exit';
  if (game.lootCells.includes(cell)) return 'supply';
  if (game.sirenCells.includes(cell)) return 'siren';
  return 'empty';
}

/** 좀비의 예상 경로를 그린다. */
function renderPlans(plans) {
  const svg = getElement('plans');
  const size = BOARD_SIZE * PLAN_CELL_SIZE;
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.innerHTML = plans.map(buildPlanMarkup).join('');
}

/** 경로 하나를 선과 도착점으로 만든다. */
function buildPlanMarkup({ zombie, path }) {
  const [start, ...stops] = path.map(findPlanPoint);
  const buildSegment = ZOMBIE_TYPES[zombie.type].canJump ? buildJumpSegment : buildWalkSegment;
  const segments = stops.map((stop, index) => buildSegment(index === 0 ? start : stops[index - 1], stop));
  // 같은 칸에서 무는 좀비는 움직이지 않으므로 선 없이 점만 찍는다.
  const end = stops.at(-1) ?? start;

  return `
    <path class="plan" d="M${start.x} ${start.y}${segments.join('')}"/>
    <circle class="plan-end" cx="${end.x}" cy="${end.y}" r="${PLAN_END_RADIUS}"/>`;
}

/** 칸의 중심을 예상 경로 좌표로 바꾼다. */
function findPlanPoint(cell) {
  const { row, column } = findPosition(cell);
  return { x: (column + CELL_CENTER) * PLAN_CELL_SIZE, y: (row + CELL_CENTER) * PLAN_CELL_SIZE };
}

/** 걷는 길은 곧은 선으로 잇는다. */
function buildWalkSegment(from, to) {
  return `L${to.x} ${to.y}`;
}

/** 점프하는 길은 위로 휜 선으로 구분한다. */
function buildJumpSegment(from, to) {
  const middleX = (from.x + to.x) / 2;
  const middleY = (from.y + to.y) / 2 - JUMP_CURVE_HEIGHT;
  return `Q${middleX} ${middleY} ${to.x} ${to.y}`;
}

/** 손전등 불빛은 플레이어에게, 경광등은 울리는 싸이렌에 맞춘다. */
function renderLights(game) {
  const light = getElement('light');
  const alarm = getElement('alarm');
  placeAtCell(light, game.playerCell);
  light.classList.toggle('off', game.isHidden);
  alarm.hidden = !game.ringing;
  if (game.ringing) placeAtCell(alarm, game.ringing.cell);
}

/** 플레이어가 화면 가운데 오도록 지도를 움직인다. */
export function scrollToPlayer(game, behavior) {
  const board = getElement('board');
  const field = getElement('field');
  const { row, column } = findPosition(game.playerCell);

  const cellSize = field.clientWidth / BOARD_SIZE;
  const centerX = field.offsetLeft + (column + CELL_CENTER) * cellSize;
  const centerY = field.offsetTop + (row + CELL_CENTER) * cellSize;

  board.scrollTo({
    left: centerX - board.clientWidth / 2,
    top: centerY - board.clientHeight / 2,
    behavior,
  });
}

/** PC에서 마우스로 지도를 끌어 볼 수 있게 한다. 휴대폰은 기본 스크롤을 쓴다. */
export function enableMouseDrag() {
  const board = getElement('board');
  let dragStart = null;
  let hasDragged = false;

  const startDrag = (event) => {
    hasDragged = false;
    if (event.pointerType !== 'mouse') return;
    dragStart = { x: event.clientX, y: event.clientY, left: board.scrollLeft, top: board.scrollTop };
  };
  const continueDrag = (event) => {
    if (!dragStart) return;
    const moveX = event.clientX - dragStart.x;
    const moveY = event.clientY - dragStart.y;
    if (Math.hypot(moveX, moveY) > DRAG_THRESHOLD_PIXELS) hasDragged = true;
    if (hasDragged) board.scrollTo(dragStart.left - moveX, dragStart.top - moveY);
  };
  const stopDrag = () => {
    dragStart = null;
  };
  // 끌고 나서 손을 뗀 칸으로 움직이는 실수를 막는다.
  const blockClickAfterDrag = (event) => {
    if (hasDragged) event.stopPropagation();
    hasDragged = false;
  };

  board.addEventListener('pointerdown', startDrag);
  addEventListener('pointermove', continueDrag);
  addEventListener('pointerup', stopDrag);
  board.addEventListener('click', blockClickAfterDrag, true);
}
