// 역할: 인트로의 장면 순서, 시간, 그림 배치를 정한다. 장면을 바꾸거나 빼려면 이 파일을 고친다.
//
// 위치와 크기의 단위는 화면 폭의 약 1/100이고, x와 y는 화면 한가운데에서 잰 거리다.
// 세로로 긴 휴대폰에서는 x가 -50~50, y가 -90~90까지 보인다.
//
// 층 하나에는 image(그림), backdrop(가로로 반복하는 배경), text(글자), shape(CSS 도형) 중 하나를 쓴다.
//   start, length: 장면이 시작된 뒤 나타나는 시각과 움직이는 시간(초)
//   motion: 나타나는 움직임, idle: 계속 반복하는 움직임. 이름은 intro.css에 있다.
import { INTRO_TEXTS } from './texts.js';

const INTRO_IMAGES = 'intro/images';
const CARD_IMAGES = 'img';

/** 영상 파일로 바꾸려면 경로를 적는다. 예: 'intro/intro.mp4'. 비워 두면 아래 장면을 보여 준다. */
export const INTRO_VIDEO = '';

/** 1. 도시의 불이 차례로 꺼진다. */
const CITY_SCENE = {
  seconds: 5,
  layers: [
    { shape: 'night-sky' },
    { shape: 'moon', x: 22, y: -52, width: 34, motion: 'drift-up', length: 5 },
    { backdrop: `${INTRO_IMAGES}/skyline-back.svg`, y: 48, height: 86, motion: 'drift-left', length: 5 },
    { backdrop: `${INTRO_IMAGES}/skyline.svg`, y: 56, height: 74 },
    {
      backdrop: `${INTRO_IMAGES}/windows.svg`,
      y: 56,
      height: 74,
      motion: 'blackout',
      start: 0.9,
      length: 1.6,
    },
    { text: INTRO_TEXTS.thatNight, y: -30, size: 8, motion: 'fade-in', start: 0.3, length: 0.8 },
    { text: INTRO_TEXTS.blackout, y: -16, size: 14, motion: 'slam', start: 2.6 },
  ],
};

/** 2. 어둠 속에서 소리가 나고 좀비들이 일어선다. */
const AWAKENING_SCENE = {
  seconds: 5,
  layers: [
    { shape: 'blood-sky', motion: 'fade-in', start: 1.9, length: 0.6 },
    { image: `${INTRO_IMAGES}/jumper.webp`, x: -30, y: 22, width: 78, motion: 'rise', start: 2.1 },
    { image: `${INTRO_IMAGES}/runner.webp`, x: 30, y: 22, width: 78, motion: 'rise', start: 2.3 },
    {
      image: `${INTRO_IMAGES}/normal.webp`,
      y: 44,
      width: 128,
      motion: 'rise',
      start: 2.6,
      idle: 'sway',
    },
    {
      text: INTRO_TEXTS.normalSound,
      x: -20,
      y: -24,
      size: 8,
      style: 'bubble',
      motion: 'pop',
      start: 0.2,
      length: 1.6,
    },
    {
      text: INTRO_TEXTS.jumperSound,
      x: 24,
      y: 4,
      size: 10,
      style: 'bubble',
      motion: 'pop',
      start: 0.8,
      length: 1.4,
    },
    {
      text: INTRO_TEXTS.runnerSound,
      x: -8,
      y: 32,
      size: 9,
      style: 'bubble',
      motion: 'pop',
      start: 1.3,
      length: 1.2,
    },
    { text: INTRO_TEXTS.awakening, y: -56, size: 9, motion: 'slam', start: 3.1 },
  ],
};

/** 3. 손전등이 깜빡이다 켜지고 주인공이 드러난다. */
const HERO_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'torch-glow', x: -10, y: 24, width: 190, motion: 'switch-on', start: 0.5 },
    { shape: 'torch-beam', x: 82, y: 36, width: 110, motion: 'switch-on', start: 0.5, idle: 'flicker' },
    { image: `${INTRO_IMAGES}/player.webp`, x: -16, y: 30, width: 120, motion: 'light-up', start: 0.5 },
    { text: INTRO_TEXTS.flashlight, y: -52, size: 9, motion: 'fade-in', start: 1.3, length: 0.7 },
  ],
};

/** 4. 미로를 달리는 주인공을 좀비가 뒤쫓는다. */
const MAZE_SCENE = {
  seconds: 4,
  layers: [
    { image: `${INTRO_IMAGES}/maze.svg`, y: 14, width: 94, motion: 'open-circle', length: 1.4 },
    {
      image: `${INTRO_IMAGES}/player.webp`,
      y: 11,
      width: 15,
      motion: 'run-maze',
      start: 0.5,
      length: 3.2,
    },
    {
      image: `${INTRO_IMAGES}/runner.webp`,
      y: 11,
      width: 15,
      motion: 'run-maze',
      start: 1.1,
      length: 3.2,
    },
    {
      image: `${INTRO_IMAGES}/normal.webp`,
      y: 11,
      width: 15,
      motion: 'run-maze',
      start: 1.6,
      length: 3.2,
    },
    { text: INTRO_TEXTS.maze, y: -54, size: 8.4, motion: 'fade-in', start: 0.6, length: 0.7 },
  ],
};

/** 5. 카드 다섯 장이 한 장씩 펼쳐진다. */
const CARD_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'table-light', y: 20, width: 200 },
    createCardLayer('card-run', 0, { x: -36, y: 28, turn: -16 }),
    createCardLayer('card-hide', 1, { x: -18, y: 20, turn: -8 }),
    createCardLayer('card-fight', 2, { x: 0, y: 17, turn: 0 }),
    createCardLayer('card-flashlight', 3, { x: 18, y: 20, turn: 8 }),
    createCardLayer('card-stone', 4, { x: 36, y: 28, turn: 16 }),
    { text: INTRO_TEXTS.cards, y: -44, size: 8.4, motion: 'fade-in', start: 1.2, length: 0.7 },
  ],
};

/** 6. 싸이렌이 울리고 좀비가 양쪽에서 몰려든다. */
const SIREN_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'siren-light', y: -8, width: 440, idle: 'spin' },
    { image: `${INTRO_IMAGES}/siren.webp`, y: 4, width: 76, motion: 'slam', idle: 'shake' },
    { image: `${INTRO_IMAGES}/runner.webp`, x: -38, y: 46, width: 84, motion: 'come-left', start: 0.8 },
    { image: `${INTRO_IMAGES}/jumper.webp`, x: 38, y: 48, width: 84, motion: 'come-right', start: 1.1 },
    { image: `${INTRO_IMAGES}/normal.webp`, y: 62, width: 110, motion: 'rise', start: 1.6, idle: 'sway' },
    { text: INTRO_TEXTS.siren, y: -58, size: 8.8, motion: 'slam', start: 0.9 },
  ],
};

/** 7. 출구 앞에 제목이 떨어진다. */
const TITLE_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'exit-glow', y: 26, width: 200, idle: 'pulse' },
    { image: `${INTRO_IMAGES}/exit.webp`, y: 30, width: 72, motion: 'zoom-in', length: 4 },
    { text: INTRO_TEXTS.title, y: -36, size: 13, motion: 'slam', start: 0.5 },
    {
      text: INTRO_TEXTS.subtitle,
      y: -20,
      size: 7,
      style: 'subtitle',
      motion: 'fade-in',
      start: 1.4,
      length: 0.7,
    },
  ],
};

/** 보여 줄 순서다. 모두 더하면 30초다. */
export const SCENES = [
  CITY_SCENE,
  AWAKENING_SCENE,
  HERO_SCENE,
  MAZE_SCENE,
  CARD_SCENE,
  SIREN_SCENE,
  TITLE_SCENE,
];

/** 게임의 카드 그림으로, 앞 카드보다 조금 늦게 펼쳐지는 카드 한 장을 만든다. */
function createCardLayer(imageName, order, position) {
  return {
    image: `${CARD_IMAGES}/${imageName}.webp`,
    width: 32,
    style: 'card',
    motion: 'deal',
    start: 0.2 + order * 0.18,
    ...position,
  };
}
