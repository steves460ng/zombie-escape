// 역할: 인트로 창을 열고 닫는다. 게임은 이 파일의 두 함수만 쓴다.
//
// 인트로를 바꾸는 방법
//   장면과 시간: scenes.js / 색과 움직임: intro.css / 그림: images 폴더 (원본은 art 폴더)
//   영상으로 교체: 영상 파일을 이 폴더에 넣고 scenes.js의 INTRO_VIDEO에 경로를 적는다.
import { isMusicBlocked, loadMusic, playMusic, stopMusic } from '../js/view/music.js';
import { playScenes } from './scene-player.js';
import { INTRO_VIDEO } from './scenes.js';
import { SKIP_LABEL, START_LABEL } from './texts.js';

const dialog = document.getElementById('intro');
const stage = document.getElementById('intro-stage');
const skipButton = document.getElementById('intro-skip');
const startButton = document.getElementById('intro-start');

/** 인트로를 보여 주고, 끝나거나 건너뛸 때까지 기다린다. */
export async function playIntro() {
  // 이미 열린 창은 뒤쪽 게임의 입력을 막는 방식으로 다시 열 수 없어 먼저 닫는다.
  dialog.open = false;
  dialog.showModal();
  // 창이 열리면 버튼에 자동으로 생기는 굵은 선택 테두리를 없앤다.
  skipButton.blur();
  skipButton.ariaLabel = SKIP_LABEL;
  skipButton.addEventListener('click', () => dialog.close(), { once: true });

  const closing = new Promise((resolve) => dialog.addEventListener('close', resolve, { once: true }));
  // 인트로에 문제가 생겨도 게임은 시작되어야 하므로 실패해도 창을 닫는다.
  playContent()
    .catch((problem) => console.warn(problem))
    .finally(() => dialog.close());

  await closing;
  stopMusic();
  stage.replaceChildren();
}

/** 하던 판을 이어 할 때처럼 인트로가 필요 없을 때 바로 닫는다. */
export function closeIntro() {
  dialog.open = false;
}

/** 영상이 정해져 있으면 영상을, 아니면 음악과 함께 장면을 보여 준다. */
async function playContent() {
  if (INTRO_VIDEO) return playVideo(INTRO_VIDEO);

  loadMusic('intro');
  if (await isMusicBlocked()) await waitForStart();
  return playScenes(stage, { isSkipped: () => !dialog.open, reportStart: () => playMusic('intro') });
}

/** 브라우저가 소리를 막아 두었을 때, 화면을 눌러 시작하게 한다. */
async function waitForStart() {
  startButton.textContent = START_LABEL;
  startButton.hidden = false;
  startButton.focus({ focusVisible: false });
  await new Promise((resolve) => startButton.addEventListener('click', resolve, { once: true }));
  startButton.hidden = true;
}

/** 영상 파일을 끝까지 보여 준다. */
function playVideo(source) {
  const video = document.createElement('video');
  video.src = source;
  // 브라우저는 소리가 켜진 영상의 자동 재생을 막는다.
  video.muted = true;
  video.playsInline = true;
  stage.replaceChildren(video);

  const ending = new Promise((resolve) => {
    video.addEventListener('ended', resolve);
    video.addEventListener('error', resolve);
  });
  return Promise.all([ending, video.play()]);
}
