// 역할: 바닥 위에 서 있는 벽, 물건, 인물 그림을 그린다.
import { BOARD_SIZE, CELL_COUNT, EXIT_CELL, ZOMBIE_TYPES } from '../data/config.js';
import {
  APPEAR_MILLISECONDS,
  ATTACK_MILLISECONDS,
  DEPTHS,
  FLOOR,
  DAWN_MILLISECONDS,
  DAY_HOLD_MILLISECONDS,
  SOUND_MILLISECONDS,
  SPRITES,
  STEP_HEIGHTS,
  STEP_MILLISECONDS,
  ZOMBIE_EYES,
} from '../data/graphics.js';
import { CHASE_MARK, NOISE_MARK } from '../data/texts.js';
import { DOWN, findOffsetCell, findPosition, NO_CELL, RIGHT } from '../rules/grid.js';
import { findKnownZombies, findVisibleZombies, isChasingPlayer, isTrackingPlayer } from '../rules/zombies.js';
import { createElement, getElement, hasReducedMotion, placeAtCell, toBoardPercent } from './element.js';
import { createImage } from './images.js';

const PLAYER_ELEMENT_ID = 'actor-player';
// 같은 칸에 모인 좀비를 벌려 세울 때 칸 가운데에서 가장 멀리 가는 거리다. 단위는 칸이다.
const WIDEST_SHIFT = 0.36;

/** 새 지도의 바닥, 벽, 물건을 놓는다. */
export function buildStage(game) {
  getElement('stage').replaceChildren();
  shareSettingsWithStyles();
  layFloor();
  buildOuterWalls();
  for (let cell = 0; cell < CELL_COUNT; cell++) buildInnerWalls(game, cell);
  for (const cell of game.sirenCells) buildItem('siren', cell);
  for (const cell of game.lootCells) buildItem('supply', cell);
  buildItem('exit', EXIT_CELL);
}

/** 지도 크기와 움직임 시간을 CSS에 넘긴다. 같은 값을 두 곳에 적지 않기 위해서다. */
function shareSettingsWithStyles() {
  const pageStyle = document.documentElement.style;
  pageStyle.setProperty('--board-size', BOARD_SIZE);
  pageStyle.setProperty('--step-duration', `${STEP_MILLISECONDS}ms`);
  pageStyle.setProperty('--attack-duration', `${ATTACK_MILLISECONDS}ms`);
  pageStyle.setProperty('--appear-duration', `${APPEAR_MILLISECONDS}ms`);
  pageStyle.setProperty('--sound-duration', `${SOUND_MILLISECONDS}ms`);
  pageStyle.setProperty('--day-hold', `${DAY_HOLD_MILLISECONDS}ms`);
  pageStyle.setProperty('--dawn-duration', `${DAWN_MILLISECONDS}ms`);
}

/** 바닥 그림을 칸 크기에 맞춰 깐다. */
function layFloor() {
  const field = getElement('field');
  const imagePercent = (FLOOR.cellsPerImage / BOARD_SIZE) * 100;
  field.style.backgroundImage = `url(${FLOOR.source})`;
  field.style.backgroundSize = `${imagePercent}% ${imagePercent}%`;
}

/** 그림 하나를 줄과 열에 세운다. */
function addSprite(spriteName, row, column, depth) {
  const { source, width, left, top } = SPRITES[spriteName];
  const image = createImage(source);
  image.style.width = toBoardPercent(width);
  image.style.left = toBoardPercent(column + left);
  image.style.top = toBoardPercent(row + top);
  image.style.zIndex = depth;
  getElement('stage').append(image);
  return image;
}

/** 지도 테두리에 벽을 세운다. */
function buildOuterWalls() {
  for (let index = 0; index < BOARD_SIZE; index++) {
    const depth = index * DEPTHS.perRow + DEPTHS.wallVertical;
    addSprite('wallHorizontal', 0, index, 0);
    addSprite('wallVertical', index, 0, depth);
    addSprite('wallVertical', index, BOARD_SIZE, depth);
  }
}

/** 한 칸의 오른쪽과 아래쪽에 막힌 벽을 세운다. */
function buildInnerWalls(game, cell) {
  const { row, column } = findPosition(cell);
  const rowDepth = row * DEPTHS.perRow;
  const rightCell = findOffsetCell(cell, RIGHT);
  const bottomCell = findOffsetCell(cell, DOWN);
  const hasRightWall = rightCell !== NO_CELL && !game.passages[cell].includes(rightCell);
  const hasBottomWall = bottomCell !== NO_CELL && !game.passages[cell].includes(bottomCell);

  if (hasRightWall) addSprite('wallVertical', row, column + 1, rowDepth + DEPTHS.wallVertical);
  if (hasBottomWall) addSprite('wallHorizontal', row + 1, column, rowDepth + DEPTHS.wallHorizontal);
}

/** 상자, 싸이렌, 출구를 칸에 놓는다. */
function buildItem(spriteName, cell) {
  const { row, column } = findPosition(cell);
  const image = addSprite(spriteName, row, column, row * DEPTHS.perRow + DEPTHS.item);
  image.dataset.itemCell = cell;
  image.dataset.itemName = spriteName;
}

/** 아직 못 본 물건과 이미 가져간 상자를 숨긴다. */
export function renderItems(game) {
  for (const image of getElement('stage').querySelectorAll('[data-item-cell]')) {
    const cell = Number(image.dataset.itemCell);
    const isTaken = image.dataset.itemName === 'supply' && !game.lootCells.includes(cell);
    image.hidden = isTaken || !game.knownCells.includes(cell);
  }
}

/** 플레이어와 눈에 보이는 좀비를 그리고, 벽 너머에서 다가오는 좀비는 머리 위 표시만 띄운다. */
export function renderActors(game) {
  const visibleZombies = findVisibleZombies(game);
  const lurkingZombies = findKnownZombies(game).filter((zombie) => !visibleZombies.includes(zombie));
  removeMissingActors([
    ...visibleZombies.map(findZombieElementId),
    ...lurkingZombies.map(findLurkingElementId),
  ]);
  visibleZombies.forEach((zombie) => renderZombie(game, zombie));
  lurkingZombies.forEach((zombie) => renderLurkingZombie(game, zombie));

  const player = findOrCreateActor(PLAYER_ELEMENT_ID, 'player', game.playerCell);
  player.classList.toggle('hidden', game.isHidden);
  moveActor(player, game.playerCell, STEP_HEIGHTS.walk);
  player.style.zIndex = findPosition(game.playerCell).row * DEPTHS.perRow + DEPTHS.player;
}

/** 처치됐거나 시야에서 벗어난 좀비의 그림과 표시를 치운다. */
function removeMissingActors(shownIds) {
  const activeIds = new Set([PLAYER_ELEMENT_ID, ...shownIds]);
  for (const actor of getElement('stage').querySelectorAll('.actor')) {
    if (!activeIds.has(actor.id)) actor.remove();
  }
}

/** 좀비마다 겹치지 않는 요소 id를 정한다. */
function findZombieElementId(zombie) {
  return `zombie-${zombie.id}`;
}

/** 벽 너머에서 쫓아오는 좀비의 요소 id를 정한다. 모습이 보일 때와 다른 요소를 쓴다. */
function findLurkingElementId(zombie) {
  return `lurking-${zombie.id}`;
}

/** 벽 너머에서 다가오는 좀비가 있는 칸에 머리 위 표시만 띄운다. */
function renderLurkingZombie(game, zombie) {
  const elementId = findLurkingElementId(zombie);
  const mark = getElement(elementId) ?? createElement('div', 'actor lurking');
  if (!mark.isConnected) {
    mark.id = elementId;
    getElement('stage').append(mark);
  }
  // 싸이렌에 끌려 지나가다 덮치는 좀비도 나를 쫓는 것은 아니므로 소리를 들은 표시를 띄운다.
  renderZombieMark(mark, findZombieMark(game, zombie) ?? NOISE_MARK);
  placeAtCell(mark, zombie.cell);
  mark.style.marginLeft = toBoardPercent(findCrowdShift(game, zombie));
}

/** 같은 칸에 모인 좀비가 모두 보이도록 칸 가운데에서 옆으로 비켜 설 거리를 정한다. */
function findCrowdShift(game, zombie) {
  const crowd = game.zombies.filter((other) => other.cell === zombie.cell);
  const isWithPlayer = zombie.cell === game.playerCell;
  if (crowd.length === 1 && !isWithPlayer) return 0;

  // 플레이어가 선 가운데를 비우려면 자리가 짝수여야 한다.
  const hasMiddlePlace = crowd.length % 2 === 1;
  const placeCount = isWithPlayer && hasMiddlePlace ? crowd.length + 1 : crowd.length;
  const placeGap = (WIDEST_SHIFT * 2) / (placeCount - 1);
  return crowd.indexOf(zombie) * placeGap - WIDEST_SHIFT;
}

/** 좀비 하나를 그린다. */
function renderZombie(game, zombie) {
  const stepHeight = ZOMBIE_TYPES[zombie.type].canJump ? STEP_HEIGHTS.jump : STEP_HEIGHTS.walk;

  const actor = findOrCreateActor(findZombieElementId(zombie), zombie.type, zombie.cell);
  actor.classList.toggle('stunned', zombie.isStunned);
  renderZombieMark(actor, findZombieMark(game, zombie));
  moveActor(actor, zombie.cell, stepHeight);
  actor.style.marginLeft = toBoardPercent(findCrowdShift(game, zombie));
  actor.style.zIndex = findPosition(zombie.cell).row * DEPTHS.perRow + DEPTHS.zombie;
}

/** 좀비가 어둠 속에서 눈부터 빛나며 나타나게 한다. */
export function playAppearance(zombie) {
  const actor = getElement(findZombieElementId(zombie));
  const eyes = createGlowingEyes(zombie.type);
  actor.append(eyes);
  actor.classList.add('appearing');

  setTimeout(() => {
    eyes.remove();
    actor.classList.remove('appearing');
  }, APPEAR_MILLISECONDS);
}

/** 좀비 그림의 눈 위치에 맞춰 빛나는 두 눈을 만든다. */
function createGlowingEyes(zombieType) {
  const { width, left, top } = SPRITES[zombieType];
  const { x, y, gap } = ZOMBIE_EYES[zombieType];
  // 좀비 그림은 가로와 세로가 같아 폭만으로 한가운데를 구할 수 있다.
  const middleX = left + width * (0.5 + x);
  const middleY = top + width * (0.5 + y);

  const eyes = createElement('div', 'glowing-eyes');
  for (const side of [-0.5, 0.5]) {
    const eye = createElement('i');
    eye.style.left = `${(middleX + width * gap * side) * 100}%`;
    eye.style.top = `${middleY * 100}%`;
    eyes.append(eye);
  }
  return eyes;
}

/** 좀비 머리 위에 띄울 표시를 고른다. 쫓지 않으면 null이다. */
function findZombieMark(game, zombie) {
  if (!isChasingPlayer(game, zombie)) return null;
  return isTrackingPlayer(game, zombie) ? CHASE_MARK : NOISE_MARK;
}

/** 좀비 머리 위의 표시를 지금 상태에 맞춘다. */
function renderZombieMark(actor, markText) {
  const mark = actor.querySelector('.chase-mark');
  // 그대로인 표시까지 새로 만들면 화면을 고칠 때마다 튀어나오는 움직임이 되풀이된다.
  if ((mark?.textContent ?? null) === markText) return;

  mark?.remove();
  if (markText === null) return;
  const newMark = createElement('b', 'chase-mark', markText);
  newMark.classList.toggle('noise-mark', markText === NOISE_MARK);
  actor.append(newMark);
}

/** 칸 안에서의 크기와 위치를 맞춘 그림을 만든다. */
export function createSpriteImage(spriteName) {
  const { source, width, left, top } = SPRITES[spriteName];
  const image = createImage(source);
  image.style.width = `${width * 100}%`;
  image.style.left = `${left * 100}%`;
  image.style.top = `${top * 100}%`;
  return image;
}

/** 이미 있는 인물은 다시 써서 움직임이 부드럽게 이어지게 한다. */
function findOrCreateActor(elementId, spriteName, cell) {
  const existingActor = getElement(elementId);
  if (existingActor) return existingActor;

  const { swaySeconds } = SPRITES[spriteName];
  const image = createSpriteImage(spriteName);
  if (swaySeconds) image.style.animationDuration = `${swaySeconds}s`;

  const actor = createElement('div', swaySeconds ? 'actor swaying' : 'actor');
  actor.id = elementId;
  actor.dataset.cell = cell;
  actor.append(image);
  getElement('stage').append(actor);
  return actor;
}

/** 인물을 새 칸으로 옮기고 가는 방향을 보게 한다. */
function moveActor(actor, cell, stepHeight) {
  const previousCell = Number(actor.dataset.cell);
  const columnChange = findPosition(cell).column - findPosition(previousCell).column;
  if (columnChange !== 0) actor.classList.toggle('flipped', columnChange < 0);
  if (previousCell !== cell) animateStep(actor, stepHeight);

  actor.dataset.cell = cell;
  placeAtCell(actor, cell);
}

/** 걸을 때는 살짝, 점프할 때는 높이 뜨게 한다. */
function animateStep(actor, stepHeight) {
  if (hasReducedMotion()) return;

  const keyframes = [{ translate: '0 0' }, { translate: `0 ${-stepHeight * 100}%` }, { translate: '0 0' }];
  actor.animate(keyframes, { duration: STEP_MILLISECONDS, easing: 'ease-out' });
}
