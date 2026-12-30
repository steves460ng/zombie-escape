// 역할: scenes.js에 적힌 장면을 차례로 그린다. 장면 내용이 바뀌어도 이 파일은 고치지 않는다.
import { SCENES } from './scenes.js';

// 통신이 느려도 검은 화면에서 이보다 오래 기다리게 하지 않는다.
const MAX_LOADING_SECONDS = 3;
const DEFAULT_MOTION_SECONDS = 0.6;

/** 모든 장면을 차례로 보여 준다. 첫 장면이 시작될 때 알리고, 중간에 건너뛰면 다음 장면을 그리지 않고 끝낸다. */
export async function playScenes(stage, { isSkipped, reportStart }) {
  await Promise.race([loadImages(), wait(MAX_LOADING_SECONDS)]);
  if (isSkipped()) return;

  reportStart();

  for (const scene of SCENES) {
    if (isSkipped()) return;
    stage.replaceChildren(createScene(scene));
    await wait(scene.seconds);
  }
}

/** 장면 도중에 그림이 뒤늦게 나타나지 않도록 미리 받아 둔다. */
function loadImages() {
  const layers = SCENES.flatMap((scene) => scene.layers);
  const sources = layers.map((layer) => layer.image ?? layer.backdrop).filter(Boolean);
  const loadings = [...new Set(sources)].map(loadImage);
  // 그림 하나를 못 받아도 나머지 장면은 보여 준다.
  return Promise.allSettled(loadings);
}

/** 그림 하나를 받아 바로 그릴 수 있게 준비한다. */
function loadImage(source) {
  const image = new Image();
  image.src = source;
  return image.decode();
}

/** 정한 초만큼 기다린다. */
function wait(seconds) {
  return new Promise((resolve) => setTimeout(resolve, seconds * 1000));
}

/** 장면 하나를 만든다. */
function createScene({ seconds, layers }) {
  const scene = document.createElement('div');
  scene.className = 'intro-scene';
  scene.style.setProperty('--scene-length', `${seconds}s`);
  scene.append(...layers.map(createLayer));
  return scene;
}

/** 층 하나를 만든다. motion은 바깥, action은 안쪽 요소가 맡아 두 움직임이 겹쳐도 된다. */
function createLayer(layer) {
  const holder = document.createElement('div');
  holder.className = `intro-layer ${findLayerKind(layer)}`;
  if (layer.motion) holder.classList.add(`motion-${layer.motion}`);
  setLayerStyle(holder, layer);

  const content = createContent(layer);
  if (layer.style) content.classList.add(`style-${layer.style}`);
  if (layer.action) content.classList.add(`action-${layer.action}`);
  holder.append(content);
  return holder;
}

/** 화면 전체를 덮는 층인지, 위치가 있는 층인지 가른다. */
function findLayerKind(layer) {
  if (layer.backdrop) return 'is-backdrop';
  return layer.shape && !layer.width ? 'is-full' : 'is-placed';
}

/** 위치, 크기, 시간을 CSS에 넘긴다. */
function setLayerStyle(holder, layer) {
  const values = {
    '--x': layer.x ?? 0,
    '--y': layer.y ?? 0,
    '--width': layer.width,
    '--height': layer.height,
    '--turn': `${layer.turn ?? 0}deg`,
    '--start': `${layer.start ?? 0}s`,
    '--length': `${layer.length ?? DEFAULT_MOTION_SECONDS}s`,
    '--action-start': `${layer.actionStart ?? 0}s`,
  };

  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) holder.style.setProperty(name, value);
  }
}

/** 층에 들어갈 그림, 배경, 도형을 만든다. */
function createContent({ image, backdrop, shape }) {
  if (image) {
    const picture = document.createElement('img');
    picture.src = image;
    picture.alt = '';
    return picture;
  }

  const content = document.createElement('div');
  if (backdrop) content.style.backgroundImage = `url(${backdrop})`;
  if (shape) content.className = `shape-${shape}`;
  return content;
}
