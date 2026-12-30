// 역할: 게임에 쓰는 그림을 미리 받아 두고, 필요한 순간에 바로 보이게 한다.
import {
  CARD_IMAGES,
  DUSK_IMAGES,
  ENDING_IMAGES,
  FLOOR,
  INFECTION_IMAGES,
  RESULT_IMAGES,
  SPRITES,
  STATUS_IMAGES,
  WEAPON_IMAGES,
} from '../data/graphics.js';

// 통신이 아주 느려도 게임을 시작할 수 있게 그림을 기다리는 시간을 제한한다.
const LONGEST_WAIT_MILLISECONDS = 15000;

// 받은 그림을 들고 있지 않으면 브라우저가 버려서, 판이 길어졌을 때 다시 받느라 늦게 보인다.
const heldImages = new Map();

/** 게임에 쓰는 모든 그림을 받고, 한 장을 받을 때마다 받은 수와 전체 수를 알린다. */
export async function loadImages(reportProgress) {
  const sources = listImageSources();
  let loadedCount = 0;
  reportProgress(loadedCount, sources.length);

  await waitForImages(sources, () => {
    loadedCount++;
    reportProgress(loadedCount, sources.length);
  });
}

/** 감염 장면의 그림을 받는다. 가끔만 나오므로 게임을 시작할 때가 아니라 필요해졌을 때 받는다. */
export async function loadInfectionImages() {
  await waitForImages(Object.values(INFECTION_IMAGES));
}

/** 엔딩의 그림을 받는다. 마지막 날에만 나오므로 필요해졌을 때 받는다. */
export async function loadEndingImages() {
  await waitForImages(Object.values(ENDING_IMAGES));
}

/** 그림을 모두 받을 때까지, 너무 오래 걸리면 정해진 시간까지만 기다린다. */
async function waitForImages(sources, reportLoaded = () => {}) {
  const loadings = sources.map((source) => loadImage(source).then(reportLoaded));
  const timeLimit = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MILLISECONDS));
  await Promise.race([Promise.all(loadings), timeLimit]);
}

/** 게임에 쓰는 그림의 경로를 겹치지 않게 모은다. */
function listImageSources() {
  const sprites = Object.values(SPRITES).map((sprite) => sprite.source);
  const others = [CARD_IMAGES, WEAPON_IMAGES, RESULT_IMAGES, STATUS_IMAGES, DUSK_IMAGES].flatMap(
    Object.values,
  );
  return [...new Set([FLOOR.source, ...sprites, ...others])];
}

/** 그림 한 장을 받아 들고 있는다. */
async function loadImage(source) {
  if (!heldImages.has(source)) heldImages.set(source, createImage(source));
  // 받지 못한 그림이 있어도 게임은 할 수 있으므로 실패는 넘어간다.
  await heldImages
    .get(source)
    .decode()
    .catch(() => {});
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
