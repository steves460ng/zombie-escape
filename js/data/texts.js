// 역할: 화면에 나오는 모든 문구를 모아 둔다. 문구 수정과 번역은 이 파일에서만 한다.
import {
  BITE_LIMIT,
  DETECTION_RANGE,
  DAYLIGHT_TURNS,
  FLASHLIGHT_STEPS,
  KEPT_CARD_LIMIT,
  MAX_DIFFICULTY,
  NIGHT_SPAWN_BASE_TURNS,
  NOISY_DETECTION_RANGE,
  SIGHT_RANGE,
  SIREN_DURATION,
  SUPPLY_GOAL,
} from './config.js';

/** index.html에서 data-text로 불러 쓰는 고정 문구다. */
export const LABELS = {
  title: '좀비 이스케이프',
  openDeck: '내 덱',
  newGame: '새 판',
  findPlayer: '내 위치',
  escape: '출구로 탈출하기',
  undo: '방금 이동 취소',
  endTurn: '턴 끝내기',
  openRules: '규칙 보기',
  useCard: '사용',
  cancelCard: '취소',
  difficultyTitle: '난이도 고르기',
  closeDeck: '닫기',
};

export const RULES = [
  `물자 ${SUPPLY_GOAL}개를 모아 맨 오른쪽 위 문에서 탈출하세요. 더 챙기면 등급이 오릅니다.`,
  `${DAYLIGHT_TURNS}턴이 지나면 밤이 됩니다. 밤에는 ${NIGHT_SPAWN_BASE_TURNS}에서 난이도(1~${MAX_DIFFICULTY})를 뺀 턴마다 지도 아무 곳에나 좀비가 나타납니다.`,
  `카드를 누르면 사용하거나 보관할 수 있습니다. 보관한 카드는 이번 턴에 잠기고 다음 턴 손패에 남습니다. 한 번에 ${KEPT_CARD_LIMIT}장까지 보관합니다.`,
  '매 턴 기본으로 1칸 움직일 수 있습니다. 카드로 더 움직일 수 있습니다.',
  `좀비는 ${DETECTION_RANGE}칸 안에 있는 나를 알아채고 쫓아옵니다. 벽 너머도 알아챕니다.`,
  `달리기나 전력질주로 소음을 내면 그 턴에는 ${NOISY_DETECTION_RANGE}칸 안의 좀비가 알아챕니다.`,
  '붉은 선은 나를 알아챈 좀비가 갈 길입니다. 붉은 칸에서 턴을 끝내면 물립니다.',
  `${BITE_LIMIT}번 물리면 끝납니다. 은신하면 그 턴에는 물리지 않습니다.`,
  '상자가 있는 칸에서 수색하면 물자와 새 카드 중 하나만 가져갑니다.',
  '물자, 부상, 감염은 쓸 수 없는 카드로 덱에 섞여 손패를 막습니다.',
  '일반좀비는 한 턴에 1칸, 붉은 옷의 질주좀비는 2칸 움직입니다.',
  '점프좀비는 체스의 나이트처럼 벽을 넘어 움직입니다.',
  `싸이렌 칸을 처음 밟으면 저절로 울립니다. ${SIREN_DURATION}턴 동안 거리에 상관없이 모든 좀비가 그쪽으로 가고, 한 번 더 움직입니다.`,
  `돌은 ${SIGHT_RANGE}칸 안에 있고 벽에 가리지 않은 싸이렌에만 던질 수 있습니다.`,
  '지도는 손가락이나 마우스로 끌어서 둘러볼 수 있습니다.',
  'PC에서는 방향키로 이동하고, 숫자키로 카드를 고르고, T로 턴을 끝냅니다.',
];

export const CARD_TEXTS = {
  walk: { name: '걷기', text: '1칸 이동' },
  run: { name: '달리기', text: '2칸 이동, 소음' },
  sprint: { name: '전력질주', text: '3칸 이동, 소음' },
  search: { name: '수색', text: '상자 열기' },
  hide: { name: '은신', text: '이번 턴 추적 피함' },
  fight: { name: '몽둥이', text: '처치, 부상 입음' },
  stone: { name: '돌', text: '보이는 싸이렌 울리기' },
  crowbar: { name: '쇠지렛대', text: '다치지 않고 처치, 1회용' },
  bandage: { name: '붕대', text: '부상 1장 제거, 1회용' },
  flashlight: { name: '손전등', text: `${FLASHLIGHT_STEPS}걸음 안을 밝히고 1장 뽑기` },
  supply: { name: '물자', text: '무거운 짐', lootText: '목표에 1개 더하지만 손패를 막는다' },
  injury: { name: '부상', text: '쓸 수 없음' },
  infection: { name: '감염', text: '쓸 수 없음' },
};

export const ZOMBIE_TEXTS = {
  normal: { name: '일반좀비', text: '1칸 이동' },
  jumper: { name: '점프좀비', text: '나이트 점프' },
  runner: { name: '질주좀비', text: '2칸 이동' },
};

/** 화면 낭독기가 읽는 칸 설명이다. */
export const TILE_TEXTS = {
  unknown: '모르는 칸',
  empty: '빈 칸',
  exit: '출구',
  supply: '상자',
  siren: '싸이렌',
  danger: '위험',
  position: (row, column) => `${row}행 ${column}열`,
};

export const STATUS_TEXTS = {
  turns: '해 질 때까지',
  nightSpawn: '다음 좀비까지',
  supplies: '모은 물자',
  bites: '물림',
  turnCount: (count) => `${count}턴`,
  progress: (count, goal) => `${count} / ${goal}`,
};

/** 카드를 쓸 수 없는 이유다. */
export const PROBLEMS = {
  blocked: '손패를 막는 카드라 쓸 수 없습니다.',
  noLoot: '상자가 있는 칸에서 쓸 수 있습니다.',
  noZombie: '바로 옆에 좀비가 있을 때 쓸 수 있습니다.',
  noSiren: `${SIGHT_RANGE}칸 안에 벽에 가리지 않은 싸이렌이 있을 때 던질 수 있습니다.`,
  noInjury: '치료할 부상이 없습니다.',
};

/** 게임이 진행되면서 바뀌는 안내 문구다. */
export const MESSAGES = {
  cardKept: (cardName) => `${cardName} 카드를 보관했습니다. 다음 턴에 쓸 수 있습니다.`,
  cardReleased: (cardName) => `${cardName} 카드의 보관을 취소했습니다.`,
  nightZombie: (zombieName) => `밤이 깊어 어딘가에 ${zombieName}가 나타났습니다.`,
  start: '점선 칸을 눌러 움직이세요. 출구는 지도 맨 오른쪽 위에 있습니다.',
  movesLeft: (count) => `${count}칸 더 움직일 수 있습니다.`,
  noise: `소리가 났다! 이번 턴에는 ${NOISY_DETECTION_RANGE}칸 안의 좀비가 알아챕니다.`,
  noMoves: '이동력이 없습니다. 이동 카드를 쓰거나 턴을 끝내세요.',
  unreachable: '점선이 있는 옆 칸으로만 움직일 수 있습니다.',
  sirenTrap: '싸이렌이 울렸다! 좀비가 몰려오기 전에 이 칸을 벗어나세요.',
  sirenThrown: `싸이렌이 울린다. ${SIREN_DURATION}턴 동안 좀비가 그쪽으로 달려갑니다.`,
  pickSiren: '울릴 싸이렌 칸을 누르세요.',
  cancelStone: '돌 던지기를 취소했습니다.',
  hidden: '숨을 죽였다. 이번 턴에는 물리지 않습니다.',
  flashlight: `${FLASHLIGHT_STEPS}걸음 안을 밝히고 카드 1장을 뽑았습니다.`,
  killed: '좀비를 처치했습니다.',
  killedHurt: '좀비를 처치했지만 다쳤습니다. 부상이 덱에 섞입니다.',
  killedBitten: '좀비를 처치했지만 다치고 물렸습니다. 부상과 감염이 덱에 섞입니다.',
  healed: '부상 1장을 덱에서 없앴습니다.',
  cardGained: (cardName) => `${cardName} 카드가 덱에 들어갔습니다.`,
  goalReached: '목표 달성! 출구로 가거나, 더 챙길 수 있습니다.',
  bitten: '물렸다! 감염 카드가 덱에 섞입니다. 어서 떨어지세요.',
  newTurn: '새 카드를 뽑았습니다.',
  reinforcement: (zombieName) => `근처 어둠 속에서 ${zombieName}가 나타났습니다.`,
  zombieInfo: (zombie) => `${zombie.name}: 한 턴에 ${zombie.text}합니다.`,
};

export const DIALOG_TEXTS = {
  confirmMove: (movesLeft, cardName, movesAfter) =>
    `아직 ${movesLeft}칸 움직일 수 있습니다. ${cardName} 카드를 쓰면 ${movesAfter}칸이 됩니다.`,
  lootTitle: '하나만 가져갈 수 있다',
  lootText: (supplies) => `물자는 ${supplies}개 모았습니다.`,
  keepCard: (count) => `보관 (${count} / ${KEPT_CARD_LIMIT})`,
  keptCard: '보관 중, 누르면 취소',
  difficulty: (level) => `난이도 ${level}`,
  difficultyText: (turns) => `밤에 ${turns}턴마다 좀비 1마리`,
  deckCount: (cardName, count) => `${cardName} ×${count}`,
  restartNew: '새 지도로 하기',
  restartSame: '같은 지도로 다시 하기',
};

export const RESULT_TEXTS = {
  infected: {
    title: '감염되었다',
    text: `${BITE_LIMIT}번 물렸습니다. 좀비를 떼어 낼 돌과 은신을 아껴 보세요.`,
  },
  escaped: {
    title: (grade) => `탈출 성공: ${grade}`,
    dayText: (supplies, turnsLeft) => `물자 ${supplies}개를 들고 해 지기 ${turnsLeft}턴 전에 빠져나왔습니다.`,
    nightText: (supplies, difficulty) =>
      `물자 ${supplies}개를 들고 난이도 ${difficulty}의 밤을 뚫고 빠져나왔습니다.`,
  },
};

/** 목표보다 더 챙긴 물자 수에 따른 등급이다. 마지막 등급이 최고다. */
export const GRADES = ['생존자', '약탈의 달인', '미로의 전설'];
