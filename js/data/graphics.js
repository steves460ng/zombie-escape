// 역할: 그림 파일의 경로, 크기, 위치를 모아 둔다. 그림 교체는 이 파일에서만 한다.
// 색과 버튼 배경은 css/theme.css에 있다.

const IMAGE_FOLDER = 'img';

/** 바닥 그림 한 장이 몇 칸을 덮는지 적는다. 지도가 더 크면 반복해서 깐다. */
export const FLOOR = { source: `${IMAGE_FOLDER}/floor.webp`, cellsPerImage: 7 };

// width, left, top의 단위는 칸이다. 1이면 칸 하나와 같은 길이다.
export const SPRITES = {
  wallHorizontal: { source: `${IMAGE_FOLDER}/wall-h.webp`, width: 1.2, left: -0.1, top: -0.294 },
  wallVertical: { source: `${IMAGE_FOLDER}/wall-v.webp`, width: 0.333, left: -0.1, top: -0.28 },
  supply: { source: `${IMAGE_FOLDER}/supply.webp`, width: 0.672, left: 0.165, top: 0.112 },
  siren: { source: `${IMAGE_FOLDER}/siren.webp`, width: 0.84, left: 0.08, top: -0.042 },
  exit: { source: `${IMAGE_FOLDER}/exit.webp`, width: 0.994, left: 0, top: -0.266 },
  player: { source: `${IMAGE_FOLDER}/player.webp`, width: 1.16, left: -0.08, top: -0.24 },
  normal: { source: `${IMAGE_FOLDER}/normal.webp`, width: 1.16, left: -0.08, top: -0.24, swaySeconds: 3.4 },
  jumper: { source: `${IMAGE_FOLDER}/jumper.webp`, width: 1.16, left: -0.08, top: -0.24, swaySeconds: 2.1 },
  runner: { source: `${IMAGE_FOLDER}/runner.webp`, width: 1.16, left: -0.08, top: -0.24, swaySeconds: 1.2 },
};

/** 좀비 그림에서 두 눈의 한가운데 위치와 눈 사이 거리다. 단위는 그림 폭이고, 그림 한가운데에서 잰다. */
export const ZOMBIE_EYES = {
  normal: { x: 0.015, y: -0.304, gap: 0.115 },
  jumper: { x: 0, y: -0.206, gap: 0.122 },
  runner: { x: 0.115, y: -0.305, gap: 0.112 },
};

/**
 * 난이도 화면을 채우는 좀비 떼다. 뒷줄부터 적는다.
 * bottom과 size는 화면 높이에 대한 백분율, count는 휴대폰 폭에 서는 마릿수다.
 */
export const CROWD_ROWS = [
  { bottom: 31, size: 8, brightness: 0.2, count: 12 },
  { bottom: 23, size: 11, brightness: 0.34, count: 10 },
  { bottom: 13, size: 14.5, brightness: 0.55, count: 8 },
  { bottom: 1, size: 19, brightness: 0.85, count: 6 },
  { bottom: -11, size: 23.5, brightness: 1.05, count: 5 },
];
const DUSK_FOLDER = `${IMAGE_FOLDER}/dusk`;

/** 좀비 떼 뒤로 보이는 노을 진 도시의 그림이다. 도시 그림은 좌우로 이어 붙일 수 있어야 한다. */
export const DUSK_IMAGES = {
  farCity: `${DUSK_FOLDER}/city-far.svg`,
  nearCity: `${DUSK_FOLDER}/city-near.svg`,
  flame: `${DUSK_FOLDER}/flame.svg`,
};
/**
 * 불타는 건물의 자리다. 단위는 화면 높이에 대한 백분율이다.
 * left는 화면 가운데에서, bottom은 도시 그림의 바닥에서 잰다. 도시 그림을 바꾸면 함께 맞춘다.
 */
export const CITY_FIRES = [
  { left: -80, bottom: 16.5, size: 7 },
  { left: -61, bottom: 8, size: 11 },
  { left: -37, bottom: 6, size: 9 },
  { left: -13.4, bottom: 9, size: 7 },
  { left: 3.6, bottom: 4.5, size: 12 },
  { left: 22.8, bottom: 17.8, size: 5 },
  { left: 46, bottom: 12, size: 10 },
  { left: 66, bottom: 5, size: 9 },
  { left: 76, bottom: 8, size: 8 },
];

/** 떼에 섞이는 비율이다. 여러 번 적은 종류가 그만큼 자주 나온다. */
export const CROWD_TYPES = ['normal', 'normal', 'normal', 'runner', 'jumper'];

/** 한 줄 안에서 앞뒤로 겹치는 순서다. 숫자가 클수록 앞에 보인다. */
export const DEPTHS = { item: 3, zombie: 4, player: 5, wallVertical: 6, wallHorizontal: 9, perRow: 10 };

/** 한 칸 움직일 때 떠오르는 높이다. 단위는 칸이다. */
export const STEP_HEIGHTS = { walk: 0.07, jump: 0.75 };
export const STEP_MILLISECONDS = 380;
/** 무기를 휘둘러 좀비가 날아갈 때까지의 시간이다. 맞는 순간은 45% 지점이다. */
export const ATTACK_MILLISECONDS = 600;
/** 갑자기 나타난 좀비가 눈만 빛나다가 모습을 드러낼 때까지의 시간이다. */
export const APPEAR_MILLISECONDS = 1200;
/** 소리 말풍선이 떠 있는 시간이다. */
export const SOUND_MILLISECONDS = 2500;
/** 덱 정리에서 카드를 이만큼 누르고 있으면 설명이 뜬다. 휴대폰이 길게 누름으로 보는 시간에 맞춘다. */
export const CARD_HOLD_MILLISECONDS = 500;
/** 날짜를 보여 주는 시간과, 그 뒤 어둠이 걷히는 데 걸리는 시간이다. */
export const DAY_HOLD_MILLISECONDS = 1300;
export const DAWN_MILLISECONDS = 2000;

/** 결과 창에 넣는 그림이다. 그림이 없는 결과는 제목만 보여 준다. */
export const RESULT_IMAGES = {
  escaped: `${IMAGE_FOLDER}/player-escaped.webp`,
  infected: `${IMAGE_FOLDER}/player-infected.webp`,
};

/** 휘두를 때 보이는 무기 그림이다. 이름은 카드와 같다. */
export const WEAPON_IMAGES = {
  fight: `${IMAGE_FOLDER}/weapon-bat.webp`,
  crowbar: `${IMAGE_FOLDER}/weapon-crowbar.webp`,
};

export const CARD_IMAGES = {
  walk: `${IMAGE_FOLDER}/card-walk.webp`,
  run: `${IMAGE_FOLDER}/card-run.webp`,
  sprint: `${IMAGE_FOLDER}/card-sprint.webp`,
  search: `${IMAGE_FOLDER}/card-search.webp`,
  hide: `${IMAGE_FOLDER}/card-hide.webp`,
  fight: `${IMAGE_FOLDER}/card-fight.webp`,
  stone: `${IMAGE_FOLDER}/card-stone.webp`,
  crowbar: `${IMAGE_FOLDER}/card-crowbar.webp`,
  bandage: `${IMAGE_FOLDER}/card-bandage.webp`,
  flashlight: `${IMAGE_FOLDER}/card-flashlight.webp`,
  supply: `${IMAGE_FOLDER}/card-supply.webp`,
  injury: `${IMAGE_FOLDER}/card-injury.webp`,
  infection: `${IMAGE_FOLDER}/card-infection.webp`,
};

const STATUS_FOLDER = `${IMAGE_FOLDER}/status`;

/** 하늘과 현황에 쓰는 그림이다. */
export const STATUS_IMAGES = {
  sunPath: `${STATUS_FOLDER}/sun-path.svg`,
  stars: `${STATUS_FOLDER}/stars.svg`,
  skyline: `${STATUS_FOLDER}/skyline.svg`,
  heart: `${STATUS_FOLDER}/heart.svg`,
  bittenHeart: `${STATUS_FOLDER}/heart-bitten.svg`,
};

/** 하늘이 다음 턴의 모습으로 바뀌는 데 걸리는 시간이다. */
export const SKY_MILLISECONDS = 900;
/** 하늘을 눌렀을 때 남은 턴을 보여 주는 시간이다. */
export const SKY_NOTE_MILLISECONDS = 2500;

/**
 * 낮이 얼마나 지났는지(0은 아침, 1은 해가 진 때)에 따른 하늘, 해, 지도의 빛깔이다.
 * 사이의 시간은 앞뒤 빛깔을 섞어 만든다. 지도의 빛깔이 흰색이면 원래 색 그대로다.
 */
export const DAYTIME_COLORS = [
  { progress: 0, top: '#6d8aa0', bottom: '#e8b98a', sun: '#ffe08a', map: '#ffffff' },
  { progress: 0.25, top: '#4f8fb8', bottom: '#a9cfd6', sun: '#ffe08a', map: '#ffffff' },
  { progress: 0.6, top: '#5a86a6', bottom: '#d9c48e', sun: '#ffdc80', map: '#ffffff' },
  { progress: 0.85, top: '#6a3f5c', bottom: '#f07a35', sun: '#ff9a3c', map: '#ffc9a6' },
  { progress: 1, top: '#2a2038', bottom: '#a83a22', sun: '#ff6a2a', map: '#f0a58c' },
];
export const NIGHT_COLORS = { top: '#070a18', bottom: '#23263f', sun: '#ff6a2a', map: '#b4bff0' };

/** 해가 지나가는 길이다. sun-path.svg의 점선과 맞춘 값이고, 단위는 하늘의 폭과 높이에 대한 %다. */
export const SUN_PATH = { left: 12, right: 88, bottom: 72, height: 44 };

/** 밤에 다가오는 좀비 그림자의 종류와 자리다. 자리는 하늘의 폭에 대한 %다. */
export const NIGHT_SHADOWS = [
  { spriteName: 'normal', left: 27 },
  { spriteName: 'jumper', left: 52 },
  { spriteName: 'runner', left: 77 },
];

const INFECTION_FOLDER = `${IMAGE_FOLDER}/infection`;

/** 좀비가 늘어난 날에 보여 주는 감염 장면의 그림이다. 움직임과 시간은 infection.css가 정한다. */
export const INFECTION_IMAGES = {
  wall: `${INFECTION_FOLDER}/wall.svg`,
  survivor: `${INFECTION_FOLDER}/survivor.webp`,
  scared: `${INFECTION_FOLDER}/scared.webp`,
  teeth: `${INFECTION_FOLDER}/teeth.webp`,
  torch: `${INFECTION_FOLDER}/torch.webp`,
  bitten: `${INFECTION_FOLDER}/bitten.webp`,
  sick: `${INFECTION_FOLDER}/sick.webp`,
  turned: `${INFECTION_FOLDER}/turned.webp`,
  normal: `${INFECTION_FOLDER}/normal.webp`,
  runner: `${INFECTION_FOLDER}/runner.webp`,
};

/** 감염 장면의 전체 길이다. infection.css의 마지막 움직임이 끝나는 때와 맞춘다. */
export const INFECTION_MILLISECONDS = 15200;
/** 움직임 줄이기를 켠 기기에서 마지막 모습만 보여 주는 시간이다. */
export const INFECTION_STILL_MILLISECONDS = 3500;

const ENDING_FOLDER = `${IMAGE_FOLDER}/ending`;

/** 마지막 날에 탈출하면 보여 주는 엔딩의 그림이다. 도시, 불, 좀비는 다른 화면의 그림을 함께 쓴다. */
export const ENDING_IMAGES = {
  ...DUSK_IMAGES,
  heroBack: `${ENDING_FOLDER}/hero-back.webp`,
  heroReach: `${ENDING_FOLDER}/hero-reach.webp`,
  heroJump: `${ENDING_FOLDER}/hero-jump.webp`,
  heroClimb: `${ENDING_FOLDER}/hero-climb.webp`,
  heroClimbArms: `${ENDING_FOLDER}/hero-climb-arms.webp`,
  heroFront: `${ENDING_FOLDER}/player.webp`,
  helicopter: `${ENDING_FOLDER}/helicopter.webp`,
  shelter: `${ENDING_FOLDER}/shelter.svg`,
  shelterLights: `${ENDING_FOLDER}/shelter-lights.svg`,
  splash: `${ENDING_FOLDER}/splash.svg`,
  hangingZombie: `${ENDING_FOLDER}/zombie-hang.webp`,
  normal: SPRITES.normal.source,
  runner: SPRITES.runner.source,
  jumper: SPRITES.jumper.source,
};
