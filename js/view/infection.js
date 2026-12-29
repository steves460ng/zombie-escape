// 역할: 좀비가 늘어난 날에 다른 생존자가 물려 좀비가 되는 장면을 보여 준다. 움직임과 시간은 infection.css가 정한다.
import {
  FLOOR,
  INFECTION_IMAGES,
  INFECTION_MILLISECONDS,
  INFECTION_STILL_MILLISECONDS,
} from '../data/graphics.js';
import { SKIP_INFECTION } from '../data/texts.js';
import { createElement, getElement, hasReducedMotion } from './element.js';
import { createImage, loadInfectionImages } from './images.js';

/** 감염 장면을 보여 주고, 끝나거나 건너뛸 때까지 기다린다. */
export async function playInfection() {
  const screen = getElement('infection-screen');
  const skipButton = getElement('skip-infection');
  skipButton.ariaLabel = SKIP_INFECTION;
  skipButton.onclick = () => screen.close();
  screen.showModal();
  // 창이 열리면 버튼에 자동으로 생기는 굵은 선택 테두리를 없앤다.
  skipButton.blur();

  const closing = new Promise((resolve) => screen.addEventListener('close', resolve, { once: true }));
  // 그림이 늦게 뜨면 이야기가 끊기므로 다 받은 뒤에 시작한다. 기다리는 동안에도 건너뛸 수 있다.
  await Promise.race([loadInfectionImages(), closing]);

  const timer = screen.open ? startScenes(screen) : null;
  await closing;
  // 먼저 건너뛰었을 때 남은 타이머가 다음에 나올 장면까지 닫지 않게 한다.
  clearTimeout(timer);
  getElement('infection-stage').replaceChildren();
}

/** 장면을 한꺼번에 놓아 움직임을 시작하고, 끝나면 창을 닫을 타이머를 돌려준다. */
function startScenes(screen) {
  const frame = createBox('infection-frame', [
    createDiscoveryScene(),
    createBiteScene(),
    createTorchScene(),
    createTurningScene(),
    createElement('div', 'bite-flash full-view'),
  ]);
  frame.style.setProperty('--floor-image', createStyleUrl(FLOOR.source));
  frame.style.setProperty('--wall-image', createStyleUrl(INFECTION_IMAGES.wall));
  frame.style.setProperty('--teeth-image', createStyleUrl(INFECTION_IMAGES.teeth));
  getElement('infection-stage').replaceChildren(frame);

  const length = hasReducedMotion() ? INFECTION_STILL_MILLISECONDS : INFECTION_MILLISECONDS;
  return setTimeout(() => screen.close(), length);
}

/** 1. 걷던 생존자가 뒤돌아 좀비를 발견하고, 좀비가 덮친다. */
function createDiscoveryScene() {
  const walker = createBox('walker', [createElement('div', 'torch-beam'), createPicture('survivor')]);
  return createBox('infection-scene discovery-scene', [
    createElement('div', 'corridor-wall'),
    createElement('div', 'corridor-floor'),
    createElement('div', 'darkness-ahead full-view'),
    createElement('div', 'darkness-behind full-view'),
    createBox('survivor', [createBox('turner', [walker])]),
    createBox('stalker', [createPicture('normal'), ...createEyes()]),
  ]);
}

/** 2. 좀비의 입 안에서 바라본 생존자 앞에서 이빨이 닫힌다. */
function createBiteScene() {
  return createBox('infection-scene bite-scene', [
    createElement('div', 'bite-light full-view'),
    createBox('victim', [createPicture('scared')]),
    createElement('div', 'bite-shade full-view'),
    createElement('div', 'jaw upper-jaw'),
    createElement('div', 'jaw lower-jaw'),
  ]);
}

/** 3. 바닥에 떨어진 손전등이 깜빡이다 꺼진다. */
function createTorchScene() {
  const litFloor = createBox('lit-floor full-view', [createElement('div', 'light-pool full-view')]);
  const torch = createBox('fallen-torch', [createElement('div', 'floor-beam'), createPicture('torch')]);
  return createBox('infection-scene torch-scene', [litFloor, torch]);
}

/** 4. 물린 생존자가 변해 가다가, 같은 옷을 입은 좀비로 일어선다. */
function createTurningScene() {
  const human = createBox('human', [createPicture('bitten'), createPicture('sick', 'sickness')]);
  const turned = createBox('turned', [createPicture('turned')]);
  const body = createBox('body', [human, turned, ...createEyes()]);
  return createBox('infection-scene turning-scene', [
    createElement('div', 'dim-light full-view'),
    createElement('div', 'red-light full-view'),
    createPicture('normal', 'companion left-companion'),
    createPicture('runner', 'companion right-companion'),
    createBox('approach', [body]),
  ]);
}

/** 다른 요소를 담는 상자를 만든다. */
function createBox(className, children) {
  const box = createElement('div', className);
  box.append(...children);
  return box;
}

/** 감염 장면의 그림 한 장을 만든다. */
function createPicture(imageName, className = '') {
  const picture = createImage(INFECTION_IMAGES[imageName]);
  picture.className = className;
  return picture;
}

/** 어둠 속에서 빛나는 두 눈을 만든다. */
function createEyes() {
  return [createElement('i', 'eye left-eye'), createElement('i', 'eye right-eye')];
}

/** 그림 경로를 CSS에서 쓸 수 있는 주소로 바꾼다. 상대 경로는 CSS 파일을 기준으로 풀려 어긋난다. */
function createStyleUrl(source) {
  return `url("${new URL(source, document.baseURI).href}")`;
}
