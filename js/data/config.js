// 역할: 게임 규칙에 쓰는 숫자와 구성표를 모아 둔다. 난이도는 여기서 조정한다.

export const BOARD_SIZE = 12;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
export const START_CELL = CELL_COUNT - BOARD_SIZE;
export const EXIT_CELL = BOARD_SIZE - 1;
// 통로를 늘릴수록 막다른 길이 줄어 좀비를 피하기 쉬워진다.
export const EXTRA_PASSAGE_COUNT = 48;

// 탈출할 때마다 하루를 버틴다. 마지막 날에 탈출하면 엔딩이다.
export const FIRST_DAY = 1;
export const LAST_DAY = 30;

// 해가 지기 전까지의 턴 수다. 해가 진 뒤에도 판은 이어지고 좀비가 늘어난다.
export const DAYLIGHT_TURNS = 18;
export const HAND_SIZE = 5;
export const KEPT_CARD_LIMIT = 2;
export const FREE_MOVES_PER_TURN = 1;
export const SUPPLY_GOAL = 7;
export const LOOT_COUNT = 28;
export const REWARD_CHOICE_COUNT = 2;
// 플레이어와 좀비가 서로를 볼 수 있는 거리다. 벽에 가리면 이 거리 안이어도 못 본다.
export const SIGHT_RANGE = 3;
export const FLASHLIGHT_STEPS = 6;

export const SIREN_COUNT = 12;
export const SIREN_DURATION = 3;

export const BITE_LIMIT = 3;
// 좀비가 덮쳤을 때 물리지 않고 뿌리칠 확률이다.
export const DODGE_CHANCE = 0.2;
// 한 칸 움직일 때마다 발소리가 날 확률이다.
export const FOOTSTEP_CHANCE = 0.2;
// 안 보이는 좀비가 턴마다 소리를 낼 확률이다.
export const SOUND_CHANCE = 0.3;
// 처치한 좀비가 아이템을 남길 확률이다.
export const ITEM_DROP_CHANCE = 1 / 8;
export const FIGHT_BITE_CHANCE = 1 / 3;
// 한번 쫓기 시작한 좀비는 이 거리 안에 있으면 벽에 가려도 계속 쫓아온다.
export const CHASE_RANGE = 5;
// 벽에 가린 나를 쫓던 좀비가 한 턴에 나를 놓칠 확률이다.
export const LOSE_TRACK_CHANCE = 1 / 3;
// 나를 쫓지 않는 좀비가 한 턴에 무작위로 떠돌 확률이다.
export const WANDER_CHANCE = 1 / 3;
// 소음은 벽 너머까지 들린다.
export const NOISY_DETECTION_RANGE = 5;

// steps는 한 턴에 움직이는 횟수다. 점프좀비의 1회는 나이트 이동 한 번이다.
export const ZOMBIE_TYPES = {
  normal: { steps: 1 },
  jumper: { steps: 1, canJump: true },
  runner: { steps: 2 },
};
// 난이도 1에서 시작하는 좀비다. 질주좀비는 난이도를 가르는 데 쓰려고 여기서는 뺀다.
export const STARTING_ZOMBIES = { normal: 7, jumper: 1 };
// 난이도가 1 오를 때마다 앞에서부터 한 마리씩 더한다. 최고 난이도까지 필요한 수만큼 있어야 한다.
// 종류를 섞으면 어떤 단계는 차이가 거의 없으므로, 가장 위협적인 질주좀비만 더해 간격을 고르게 한다.
export const DIFFICULTY_ZOMBIES = ['runner', 'runner', 'runner', 'runner'];
// 이 날수를 버틸 때마다 다음 날부터 좀비가 한 마리 늘어날 수 있다. 감염되면 처음 수로 돌아간다.
export const ZOMBIE_GROWTH_DAYS = 3;
export const ZOMBIE_GROWTH_CHANCE = 1 / 3;
export const STARTING_ZOMBIE_DISTANCE = 5;
export const DEFAULT_DIFFICULTY = 3;
export const MAX_DIFFICULTY = 5;
// 밤에는 (이 값 - 난이도)턴마다 좀비가 나타난다. 최고 난이도에서 1턴이 되어야 한다.
export const NIGHT_SPAWN_BASE_TURNS = 6;
export const REINFORCEMENT_TURNS = [12, 6];
export const REINFORCEMENT_DISTANCE = { minimum: 4, maximum: 7 };

// isSingleUse는 쓰면 사라지고, breakChance는 쓸 때마다 부서질 확률이다.
export const CARD_TYPES = {
  walk: { move: 1 },
  run: { move: 2, isNoisy: true },
  sprint: { move: 3, isNoisy: true },
  search: {},
  hide: {},
  fight: { isZombieRequired: true },
  stone: {},
  crowbar: { isZombieRequired: true, breakChance: 1 / 3 },
  bandage: { isSingleUse: true },
  flashlight: {},
  supply: { isBlocked: true },
  injury: { isBlocked: true },
  infection: { isBlocked: true },
};
export const STARTING_DECK = { walk: 4, run: 2, search: 3, hide: 1, fight: 1, stone: 1 };
// 덱의 장수를 늘릴 때 더한 카드다. 그 전부터 하던 판의 덱에도 한 장 넣어 준다.
export const DECK_UPGRADE_CARD = 'run';
// 덱을 정리할 때 얻지 않아도 더 넣을 수 있는 장수다.
export const RESERVE_CARDS = { walk: 2, search: 2 };
export const REWARD_CARDS = ['sprint', 'crowbar', 'bandage', 'flashlight', 'stone', 'hide'];
