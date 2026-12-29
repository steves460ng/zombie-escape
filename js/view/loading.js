// 역할: 그림을 다 받을 때까지 로딩 화면을 보여 준다.
import { getElement } from './element.js';
import { loadImages } from './images.js';

/** 로딩 화면을 열고 그림을 다 받으면 닫는다. 인트로보다 먼저 열면 인트로 뒤에 가려져 있다. */
export async function showLoading() {
  const screen = getElement('loading-screen');
  screen.showModal();
  await loadImages(renderProgress);
  screen.close();
}

/** 받은 만큼 막대를 채운다. */
function renderProgress(loadedCount, totalCount) {
  const bar = getElement('loading-bar');
  bar.max = totalCount;
  bar.value = loadedCount;
}
