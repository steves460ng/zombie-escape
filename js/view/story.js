// 역할: 글 없이 그림으로 보여 주는 장면(감염, 엔딩)의 창을 열고, 끝나거나 건너뛰면 닫는다.
import { createElement, getElement } from './element.js';
import { loadMusic, playMusic, stopMusic } from './music.js';

/**
 * 장면 창을 열어 보여 주고, 끝나거나 건너뛸 때까지 기다린다.
 * name은 index.html에 있는 창 이름의 앞부분이자 js/data/audio.js에 있는 곡 이름이고, showScenes는 장면을 다 보여 줄 때까지 기다리는 함수다.
 */
export async function playStory({ name, skipLabel, loadPictures, showScenes }) {
  const screen = getElement(`${name}-screen`);
  const stage = getElement(`${name}-stage`);
  let isOver = false;
  const closing = new Promise((resolve) => screen.addEventListener('close', resolve, { once: true }));
  closing.then(() => {
    isOver = true;
  });
  openScreen(screen, getElement(`skip-${name}`), skipLabel);

  loadMusic(name);
  // 그림이 늦게 뜨면 이야기가 끊기므로 다 받은 뒤에 시작한다. 기다리는 동안에도 건너뛸 수 있다.
  await Promise.race([loadPictures(), closing]);
  if (!isOver) {
    playMusic(name);
    await Promise.race([showScenes(stage, () => isOver), closing]);
  }

  // 먼저 건너뛰었으면 닫지 않는다. 그사이 다시 열린 창을 닫을 수 있기 때문이다.
  if (!isOver) screen.close();
  await closing;
  stopMusic();
  stage.replaceChildren();
}

/** 창을 열고 건너뛰기 버튼을 연결한다. */
function openScreen(screen, skipButton, skipLabel) {
  skipButton.ariaLabel = skipLabel;
  skipButton.onclick = () => screen.close();
  screen.showModal();
  // 창이 열리면 버튼에 자동으로 생기는 굵은 선택 테두리를 없앤다.
  skipButton.blur();
}

/** 정한 시간만큼 기다린다. */
export function waitFor(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** 다른 요소를 담는 상자를 만든다. */
export function createBox(className, children) {
  const box = createElement('div', className);
  box.append(...children);
  return box;
}

/** 그림 경로를 CSS에서 쓸 수 있는 주소로 바꾼다. 상대 경로는 CSS 파일을 기준으로 풀려 어긋난다. */
export function createStyleUrl(source) {
  return `url("${new URL(source, document.baseURI).href}")`;
}
