// 역할: 게임에 쓰는 그림을 미리 받아 두고, 필요한 순간에 바로 보이게 한다.
import { CARD_IMAGES, FLOOR, RESULT_IMAGES, SPRITES, WEAPON_IMAGES } from '../data/graphics.js';

// 통신이 아주 느려도 게임을 시작할 수 있게 그림을 기다리는 시간을 제한한다.
const LONGEST_WAIT_MILLISECONDS = 4000;

// 받은 그림을 들고 있지 않으면 브라우저가 버려서, 판이 길어졌을 때 다시 받느라 늦게 보인다.
const heldImages = new Map();

/** 게임에 쓰는 모든 그림을 받기 시작한다. */
export function preloadImages() {
  const sources = [
    FLOOR.source,
    ...Object.values(SPRITES).map((sprite) => sprite.source),
    ...Object.values(CARD_IMAGES),
    ...Object.values(WEAPON_IMAGES),
    ...Object.values(RESULT_IMAGES),
  ];
  for (const source of sources) heldImages.set(source, createImage(source));
}

/** 그림을 다 받을 때까지 기다린다. 너무 오래 걸리면 그냥 넘어간다. */
export async function waitForImages() {
  // 받지 못한 그림이 있어도 게임은 할 수 있으므로 실패는 무시한다.
  const loading = Promise.allSettled([...heldImages.values()].map((image) => image.decode()));
  const timeLimit = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MILLISECONDS));
  await Promise.race([loading, timeLimit]);
}

/** 장식용 그림을 만든다. 뜻은 옆의 글자가 전하므로 대체 문구는 비운다. */
export function createImage(source) {
  const image = document.createElement('img');
  // 맡겨 두면 글자를 먼저 보여 주고 그림은 한 박자 늦게 그리므로, 함께 그리게 한다.
  image.decoding = 'sync';
  image.src = source;
  image.alt = '';
  return image;
}
