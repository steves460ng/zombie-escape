// 역할: 마지막 날에 탈출하면 글 없는 엔딩을 보여 준다. 장면의 내용은 ending-scenes.js, 움직임은 ending.css에 있다.
import { SKIP_ENDING } from '../data/texts.js';
import { ENDING_SCENES } from './ending-scenes.js';
import { loadEndingImages } from './images.js';
import { createBox, playStory, waitFor } from './story.js';

/** 엔딩을 보여 주고, 끝나거나 건너뛸 때까지 기다린다. */
export function playEnding() {
  return playStory({
    name: 'ending',
    skipLabel: SKIP_ENDING,
    loadPictures: loadEndingImages,
    showScenes,
  });
}

/** 장면을 차례로 보여 준다. 건너뛰면 다음 장면을 그리지 않는다. */
async function showScenes(stage, isSkipped) {
  // CSS 하나로 이어 붙이지 않고 하나씩 바꿔야, 움직임을 끈 기기에서도 모든 장면이 그림으로 보인다.
  for (const { name, seconds, createLayers } of ENDING_SCENES) {
    if (isSkipped()) return;

    const scene = createBox(`story-frame ending-frame ${name}-scene`, createLayers());
    scene.style.setProperty('--scene-length', `${seconds}s`);
    stage.replaceChildren(scene);
    await waitFor(seconds * 1000);
  }
}
