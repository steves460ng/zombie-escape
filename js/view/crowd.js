// 역할: 난이도를 고르는 화면의 배경을 바글거리는 좀비 떼로 채운다.
import { CROWD_ROWS, CROWD_TYPES, SPRITES } from '../data/graphics.js';
import { createElement, getElement } from './element.js';
import { createImage } from './images.js';

// 줄마다 적힌 마릿수가 맞는 화면의 가로세로 비율이다.
const PHONE_ASPECT = 0.55;
// 옆 좀비와의 간격에 비해 자리를 흩뜨리는 정도다. 0이면 줄 맞춰 선 것처럼 보인다.
const PLACE_JITTER = 0.7;
const HEIGHT_JITTER = 3;
const SWAY_SECONDS = { shortest: 1.1, longest: 2.4 };

/** 좀비 떼를 새로 세운다. */
export function fillCrowd() {
  // 화면이 넓으면 그만큼 더 세워야 빈틈이 없다.
  const { clientWidth, clientHeight } = document.documentElement;
  const crowding = Math.max(1, clientWidth / clientHeight / PHONE_ASPECT);
  const zombies = CROWD_ROWS.flatMap((row) => createRow(row, Math.round(row.count * crowding)));
  getElement('difficulty-crowd').replaceChildren(...zombies);
}

/** 한 줄에 설 좀비를 만든다. */
function createRow(row, count) {
  return Array.from({ length: count }, (_, index) => {
    const jitter = (Math.random() - 0.5) * PLACE_JITTER;
    return createCrowdZombie(row, (index + 0.5 + jitter) / count);
  });
}

/** 떼에 섞일 좀비 하나를 만든다. 자리는 화면 왼쪽 끝이 0, 오른쪽 끝이 1이다. */
function createCrowdZombie({ bottom, size, brightness }, place) {
  const type = CROWD_TYPES[Math.floor(Math.random() * CROWD_TYPES.length)];
  const image = createImage(SPRITES[type].source);
  image.style.filter = `brightness(${brightness})`;
  if (Math.random() < 0.5) image.style.scale = '-1 1';

  const zombie = createElement('div', 'crowd-zombie');
  zombie.style.left = `${place * 100}%`;
  zombie.style.bottom = `${bottom + Math.random() * HEIGHT_JITTER}%`;
  zombie.style.width = `${size}vh`;
  setSwayRhythm(zombie);
  zombie.append(image);
  return zombie;
}

/** 모두 한 박자로 흔들리지 않게 빠르기와 시작점을 저마다 다르게 한다. */
function setSwayRhythm(zombie) {
  const { shortest, longest } = SWAY_SECONDS;
  const seconds = shortest + Math.random() * (longest - shortest);
  zombie.style.animationDuration = `${seconds}s`;
  zombie.style.animationDelay = `${-Math.random() * seconds * 2}s`;
}
