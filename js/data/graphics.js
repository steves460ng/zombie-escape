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
