// 역할: 몽둥이나 쇠지렛대를 휘둘러 좀비를 쓰러뜨리는 모습을 보여 준다.
import { ATTACK_MILLISECONDS, WEAPON_IMAGES } from '../data/graphics.js';
import { findPosition } from '../rules/grid.js';
import { createElement, getElement, hasReducedMotion, placeAtCell } from './element.js';
import { createImage } from './images.js';
import { createSpriteImage } from './stage.js';

const RIGHT_ANGLE = 90;
const DEGREES_PER_RADIAN = 180 / Math.PI;

/** 무기를 휘두르고, 맞은 좀비가 날아가게 한다. */
export function playAttack(cardId, playerCell, zombie) {
  if (hasReducedMotion()) return;

  const layer = getElement('effects');
  const direction = findDirection(playerCell, zombie.cell);
  const parts = [createStruckZombie(zombie), createImpact(zombie.cell), createWeapon(cardId, playerCell)];
  layer.style.setProperty('--fly-x', direction.x);
  layer.style.setProperty('--fly-y', direction.y);
  layer.style.setProperty('--aim', `${findAimAngle(direction)}deg`);
  // 왼쪽을 칠 때는 반대로 휘둘러야 팔이 뒤집히지 않는다.
  layer.style.setProperty('--turn', direction.x < 0 ? -1 : 1);

  layer.replaceChildren(...parts);
  setTimeout(() => parts.forEach((part) => part.remove()), ATTACK_MILLISECONDS);
}

/** 플레이어에게서 좀비 쪽으로 가는 방향을 구한다. 같은 칸이면 오른쪽으로 친다. */
function findDirection(playerCell, zombieCell) {
  const player = findPosition(playerCell);
  const zombie = findPosition(zombieCell);
  const direction = { x: zombie.column - player.column, y: zombie.row - player.row };
  return playerCell === zombieCell ? { x: 1, y: 0 } : direction;
}

/** 위로 선 무기를 몇 도 돌려야 좀비를 가리키는지 구한다. */
function findAimAngle({ x, y }) {
  const angle = Math.atan2(y, x) * DEGREES_PER_RADIAN + RIGHT_ANGLE;
  return x < 0 ? angle - 360 : angle;
}

/** 이미 사라진 좀비 대신 날아갈 그림을 만든다. */
function createStruckZombie(zombie) {
  const struckZombie = createElement('div', 'effect struck');
  struckZombie.append(createSpriteImage(zombie.type));
  placeAtCell(struckZombie, zombie.cell);
  return struckZombie;
}

/** 맞는 순간 번쩍이는 자국을 만든다. */
function createImpact(cell) {
  const impact = createElement('div', 'effect impact');
  placeAtCell(impact, cell);
  return impact;
}

/** 플레이어의 손에서 도는 무기를 만든다. */
function createWeapon(cardId, playerCell) {
  const weapon = createElement('div', 'effect weapon');
  weapon.append(createImage(WEAPON_IMAGES[cardId]));
  placeAtCell(weapon, playerCell);
  return weapon;
}
