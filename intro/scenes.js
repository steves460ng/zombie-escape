// 역할: 인트로의 장면 순서, 시간, 그림 배치를 정한다. 장면을 바꾸거나 빼려면 이 파일을 고친다.
//
// 위치와 크기의 단위는 화면 폭의 약 1/100이고, x와 y는 화면 한가운데에서 잰 거리다.
// 세로로 긴 휴대폰에서는 x가 -50~50, y가 -90~90까지 보인다.
//
// 층 하나에는 image(그림), backdrop(가로로 반복하는 배경), shape(CSS 도형) 중 하나를 쓴다.
//   motion: 나타나는 움직임, start와 length: 그 움직임을 시작하는 시각과 걸리는 시간(초)
//   action: 그 위에 겹치는 움직임(흔들림, 덮치기 등), actionStart: 시작하는 시각(초)
//   움직임의 이름과 모양은 intro.css에 있다.
const INTRO_IMAGES = 'intro/images';
const GAME_IMAGES = 'img';

/** 영상 파일로 바꾸려면 경로를 적는다. 예: 'intro/intro.mp4'. 비워 두면 아래 장면을 보여 준다. */
export const INTRO_VIDEO = '';

// 좀비 그림 안에서 두 눈의 한가운데 위치와 눈 사이 거리다. 단위는 그림 폭이다.
const ZOMBIE_EYES = {
  normal: { x: 0.015, y: -0.304, gap: 0.115 },
  jumper: { x: 0, y: -0.206, gap: 0.122 },
  runner: { x: 0.115, y: -0.305, gap: 0.112 },
};
// 눈 도형의 폭은 눈 사이 거리의 몇 배인지 나타낸다. intro.css의 shape-eyes와 맞춘 값이다.
const EYES_WIDTH_RATIO = 1.6;

// images/maze.svg의 칸 크기와 한가운데 위치다. 미로는 가로세로 8칸이다.
const MAZE_CELL = 11.2;
const MAZE_MIDDLE = 3.5;
const MAZE_WIDTH = 94;

/** 1. 도시의 불이 차례로 꺼지고 어둠 속에서 눈들이 뜬다. */
const CITY_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'night-sky' },
    { shape: 'moon', x: 18, y: -46, width: 36, motion: 'drift-up', length: 4 },
    { backdrop: `${INTRO_IMAGES}/skyline-back.svg`, y: 48, height: 86, motion: 'drift-left', length: 4 },
    { backdrop: `${INTRO_IMAGES}/skyline.svg`, y: 56, height: 74 },
    {
      backdrop: `${INTRO_IMAGES}/windows.svg`,
      y: 56,
      height: 74,
      motion: 'blackout',
      start: 0.6,
      length: 1.4,
    },
    { shape: 'eyes', x: -36, y: 78, width: 8, motion: 'open-eyes', start: 2.1, length: 4 },
    { shape: 'eyes', x: 8, y: 76, width: 9, motion: 'open-eyes', start: 2.4, length: 4 },
    { shape: 'eyes', x: -14, y: 84, width: 11, motion: 'open-eyes', start: 2.6, length: 4 },
    { shape: 'eyes', x: 36, y: 74, width: 7, motion: 'open-eyes', start: 2.7, length: 4 },
  ],
};

/** 2. 어둠 속의 눈이 다가오고, 번쩍이는 빛에 좀비들이 드러난다. */
const AWAKENING_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'blood-sky', motion: 'switch-on', start: 1.6 },
    ...createHiddenZombie('jumper', { x: -30, y: 4, width: 78 }, 0.5),
    ...createHiddenZombie('runner', { x: 26, y: 2, width: 78 }, 0.8),
    ...createHiddenZombie('normal', { x: 0, y: 26, width: 128 }, 0.1),
  ],
};

/** 3. 손전등을 켜자 바로 앞에 좀비가 있다. */
const HERO_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'torch-glow', x: -20, y: 10, width: 150, motion: 'switch-on', start: 0.5 },
    { shape: 'torch-beam', x: 42, y: 14, width: 90, motion: 'switch-on', start: 0.5 },
    {
      image: `${INTRO_IMAGES}/normal.webp`,
      x: 26,
      y: 10,
      width: 72,
      motion: 'light-up',
      start: 1.7,
      action: 'lunge',
      actionStart: 2.7,
    },
    {
      image: `${INTRO_IMAGES}/player.webp`,
      x: -27,
      y: 10,
      width: 72,
      motion: 'light-up',
      start: 0.5,
      action: 'flinch',
      actionStart: 2,
    },
  ],
};

/** 4. 물자를 주우며 달아나지만 출구 앞을 좀비가 막고 있다. */
const MAZE_SCENE = {
  seconds: 5,
  layers: [
    { image: `${INTRO_IMAGES}/maze.svg`, width: MAZE_WIDTH, motion: 'open-circle', length: 1.2 },
    { shape: 'exit-glow', ...findMazePosition(7, 0), width: 40, action: 'pulse' },
    { image: `${INTRO_IMAGES}/exit.webp`, ...findMazePosition(7, 0), width: 11 },
    createSupply(2, 5, 1.3),
    createSupply(5, 2, 2.65),
    createSupply(7, 4, 3.55),
    { image: `${INTRO_IMAGES}/jumper.webp`, ...findMazePosition(6, 1), width: 15, action: 'sway' },
    { image: `${INTRO_IMAGES}/normal.webp`, ...findMazePosition(7, 1), width: 15, action: 'sway' },
    createMazeRunner('runner', 1.4),
    createMazeRunner('player', 0.4),
  ],
};

/** 5. 카드 다섯 장 가운데 돌을 고른다. */
const CARD_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'table-light', width: 200 },
    createCard('card-run', 0, { x: -36, y: 12, turn: -16 }),
    createCard('card-hide', 1, { x: -18, y: 4, turn: -8 }),
    createCard('card-fight', 3, { x: 18, y: 4, turn: 8 }),
    createCard('card-flashlight', 4, { x: 36, y: 12, turn: 16 }),
    { ...createCard('card-stone', 2, { x: 0, y: 1, turn: 0 }), action: 'choose', actionStart: 2 },
  ],
};

/** 6. 던진 돌에 싸이렌이 울리고 좀비가 그쪽으로 몰려든다. */
const SIREN_SCENE = {
  seconds: 5,
  layers: [
    // 울리기 전에도 싸이렌의 윤곽이 보이게 뒤를 은은하게 비춘다.
    { shape: 'table-light', y: -10, width: 200 },
    { shape: 'siren-light', y: -30, width: 440, motion: 'fade-in', start: 1.1, length: 0.3, action: 'spin' },
    { shape: 'sound-ring', y: -30, width: 200, motion: 'fade-in', start: 1.1, action: 'ripple' },
    {
      shape: 'sound-ring',
      y: -30,
      width: 200,
      motion: 'fade-in',
      start: 1.6,
      action: 'ripple',
      actionStart: 0.5,
    },
    {
      image: `${INTRO_IMAGES}/siren.webp`,
      y: -10,
      width: 80,
      motion: 'light-up',
      start: 1.1,
      action: 'shake',
      actionStart: 1.1,
    },
    { image: `${INTRO_IMAGES}/stone.webp`, y: -34, width: 16, motion: 'throw', start: 0.4, length: 0.7 },
    { image: `${INTRO_IMAGES}/runner.webp`, x: -36, y: 34, width: 84, motion: 'come-left', start: 1.8 },
    { image: `${INTRO_IMAGES}/jumper.webp`, x: 36, y: 38, width: 84, motion: 'come-right', start: 2.2 },
    { image: `${INTRO_IMAGES}/normal.webp`, y: 56, width: 110, motion: 'rise', start: 2.8, action: 'sway' },
  ],
};

/** 7. 그 틈에 출구로 달려가 빛 속으로 빠져나간다. */
const ESCAPE_SCENE = {
  seconds: 4,
  layers: [
    { shape: 'exit-glow', y: -6, width: 220, action: 'pulse' },
    { image: `${INTRO_IMAGES}/exit.webp`, y: -10, width: 80 },
    // 문짝은 출구 그림의 가운데 절반이고, 그림 한가운데보다 조금 아래에 있다.
    { shape: 'door-light', y: -0.8, width: 40, motion: 'open-door', start: 1, length: 0.7 },
    {
      image: `${INTRO_IMAGES}/player.webp`,
      y: 6,
      width: 50,
      motion: 'run-away',
      start: 0.2,
      length: 2.3,
      action: 'jog',
    },
    { shape: 'flood', motion: 'flood', start: 2.4, length: 1 },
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
  ESCAPE_SCENE,
];

/** 눈부터 보이다가 빛이 번쩍이면 드러나 덮치는 좀비를 만든다. */
function createHiddenZombie(type, position, eyesStart) {
  const { x, y, gap } = ZOMBIE_EYES[type];
  const { width } = position;
  return [
    {
      image: `${INTRO_IMAGES}/${type}.webp`,
      ...position,
      motion: 'light-up',
      start: 1.6,
      action: 'lunge',
      actionStart: 2.8,
    },
    {
      shape: 'eyes',
      x: position.x + x * width,
      y: position.y + y * width,
      width: gap * width * EYES_WIDTH_RATIO,
      motion: 'open-eyes',
      start: eyesStart,
      // 몸이 드러날 때쯤 눈빛이 사라져 그림의 눈과 자연스럽게 바뀐다.
      length: 2 - eyesStart,
    },
  ];
}

/** 미로의 칸을 화면 위치로 바꾼다. */
function findMazePosition(column, row) {
  return { x: (column - MAZE_MIDDLE) * MAZE_CELL, y: (row - MAZE_MIDDLE) * MAZE_CELL };
}

/** 주인공이 지나갈 때 사라지는 물자를 만든다. */
function createSupply(column, row, collectedAt) {
  return {
    image: `${GAME_IMAGES}/supply.webp`,
    ...findMazePosition(column, row),
    width: 9,
    motion: 'collect',
    start: collectedAt,
    length: 0.4,
  };
}

/** 미로의 길을 따라 달리는 인물을 만든다. */
function createMazeRunner(imageName, start) {
  return { image: `${INTRO_IMAGES}/${imageName}.webp`, width: 15, motion: 'run-maze', start, length: 3.4 };
}

/** 게임의 카드 그림으로 차례대로 펼쳐지는 카드 한 장을 만든다. 고르지 않은 카드는 어두워진다. */
function createCard(imageName, order, position) {
  return {
    image: `${GAME_IMAGES}/${imageName}.webp`,
    width: 32,
    style: 'card',
    motion: 'deal',
    start: 0.2 + order * 0.18,
    action: 'dim',
    actionStart: 2,
    ...position,
  };
}
