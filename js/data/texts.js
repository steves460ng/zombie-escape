// 역할: 화면에 나오는 모든 문구를 모아 둔다. 문구 수정과 번역은 이 파일에서만 한다.
import {
  BITE_LIMIT,
  CHASE_RANGE,
  DAYLIGHT_TURNS,
  DODGE_CHANCE,
  FLASHLIGHT_STEPS,
  FOOTSTEP_CHANCE,
  FREE_MOVES_PER_TURN,
  KEPT_CARD_LIMIT,
  MAX_DIFFICULTY,
  NOISY_DETECTION_RANGE,
  SIGHT_RANGE,
  SIREN_DURATION,
  SUPPLY_GOAL,
  ZOMBIE_GROWTH_DAYS,
} from './config.js';

/** index.html에서 data-text로 불러 쓰는 고정 문구다. */
export const LABELS = {
  title: '좀비 이스케이프',
  loading: '불러오는 중',
  openDeck: '내 덱',
  openSettings: '설정',
  findPlayer: '내 위치',
  escape: '출구로 탈출하기',
  undo: '방금 이동 취소',
  endTurn: '턴 끝내기',
  music: '배경음악',
  soundEffects: '효과음',
  shareGame: '친구에게 공유하기',
  openRules: '규칙 보기',
  openCinematics: '시네마틱',
  watchIntro: '인트로',
  watchInfection: '감염',
  watchEnding: '엔딩',
  openCheats: '치트모드',
  cheatEscape: '바로 탈출',
  cheatItems: '아이템 모두 얻기',
  difficultyTitle: '난이도를 고르세요.',
  closeDeck: '닫기',
  confirm: '확인',
  cancel: '취소',
  packTitle: '덱 정리',
  packSpares: '두고 갈 카드',
  startNextDay: '다음 날로',
};

/** 규칙 보기에 나오는 규칙이다. 플레이어가 겪는 상황별로 묶는다. */
export const RULE_GROUPS = [
  {
    title: '목표',
    rules: [
      '물자를 모아 탈출하세요!!',
      '탈출하면 하루를 버티고, 그날 얻은 카드로 덱을 정리해 다음 날로 넘어갑니다.',
      `${ZOMBIE_GROWTH_DAYS}일을 버틸 때마다 1/3 확률로 좀비가 한 마리 늘어납니다.`,
    ],
  },
  {
    title: '내 차례',
    rules: [
      `카드 없이도 턴마다 ${FREE_MOVES_PER_TURN}칸은 갈 수 있습니다. 더 가려면 이동 카드를 쓰세요.`,
      '카드를 누르면 바로 씁니다.',
      `카드 아래 열쇠를 누르면 이번 턴에 못 쓰는 대신 다음 턴까지 남겨 둡니다. ${KEPT_CARD_LIMIT}장까지 남길 수 있고, 다시 누르면 풀립니다.`,
      '물자, 부상, 감염은 쓸 수 없는 카드입니다. 손패에서 자리만 차지합니다.',
    ],
  },
  {
    title: '상자를 찾았을 때',
    rules: [
      '상자 위에서 수색 카드를 쓰고, 물자와 새 카드 중 하나를 고르세요.',
      `물자 ${SUPPLY_GOAL}개를 모은 뒤에 또 물자를 고르면 무작위 아이템이 나옵니다. 등급도 오릅니다.`,
    ],
  },
  {
    title: '좀비를 피할 때',
    rules: [
      `좀비는 ${SIGHT_RANGE}칸 앞까지 보고, 나를 발견하면 쫓아옵니다. 벽 뒤는 보지 못합니다.`,
      `나도 ${SIGHT_RANGE}칸 앞까지만 볼 수 있고, 벽 뒤는 보지 못합니다. 안 보이는 좀비는 가끔 소리를 내고, 그 근처에 말풍선이 뜹니다.`,
      `달리기나 전력질주를 쓰면 소리가 나서, 그 턴에는 ${NOISY_DETECTION_RANGE}칸 안의 좀비가 벽 너머에서도 다가옵니다.`,
      `그냥 걸어도 한 칸마다 ${FOOTSTEP_CHANCE * 100}% 확률로 발소리가 납니다. 좀비에게는 달리는 소리나 마찬가지입니다.`,
    ],
  },
  {
    title: '좀비에게 쫓길 때',
    rules: [
      '머리 위에 !가 뜬 좀비는 나를 쫓고 있습니다. ?가 뜬 좀비는 소리를 듣고 이번 턴에만 다가옵니다. 싸이렌으로 가는 길에 나를 덮칠 좀비에게도 ?가 뜹니다.',
      `붉은 선은 좀비가 올 길입니다. 붉은 칸에서 턴을 끝내면 물리지만, ${DODGE_CHANCE * 100}% 확률로 뿌리칩니다.`,
      `벽 뒤로 숨으면 턴마다 1/3 확률로 따돌리고, ${CHASE_RANGE}칸보다 멀어지면 반드시 따돌립니다.`,
      '은신하면 추격이 끊기고, 그 턴에는 물리지 않습니다.',
      `${BITE_LIMIT}번 물리면 감염되어 첫날로 돌아갑니다. 늘어난 좀비도 처음 수로 돌아갑니다.`,
    ],
  },
  {
    title: '좀비와 싸울 때',
    rules: [
      '좀비가 있는 칸도 밀치고 지나갈 수 있습니다.',
      '몽둥이와 쇠지렛대는 바로 옆 좀비에게 씁니다. 여럿이면 노란 칸 중 하나를 고르세요. 카드를 다시 누르면 취소됩니다.',
      '쇠지렛대는 쓸 때마다 1/3 확률로 부서집니다.',
      '좀비를 처치하면 1/8 확률로 무작위 아이템이 나옵니다.',
    ],
  },
  {
    title: '싸이렌이 울릴 때',
    rules: [
      `싸이렌 칸을 처음 밟으면 싸이렌이 울립니다. 돌을 던져 울릴 수도 있는데, ${SIGHT_RANGE}칸 안에 보이는 것만 맞힐 수 있습니다.`,
      `싸이렌이 울리면 추격이 끊기고, ${SIREN_DURATION}턴 동안 모든 좀비가 싸이렌으로 몰려갑니다.`,
    ],
  },
  {
    title: '밤이 되면',
    rules: [
      `${DAYLIGHT_TURNS}턴이 지나면 밤이 됩니다. 하늘을 누르면 남은 턴이 보입니다.`,
      `밤에는 몇 턴마다 지도 어딘가에 좀비가 나타납니다. 난이도가 높을수록 자주 나타나고, ${MAX_DIFFICULTY}단계에서는 턴마다 나타납니다.`,
    ],
  },
  {
    title: '좀비 종류와 조작법',
    rules: [
      '일반좀비는 한 턴에 1칸, 붉은 옷을 입은 질주좀비는 2칸 움직입니다.',
      '점프좀비는 벽을 넘어 움직입니다.',
      '쫓지 않는 좀비는 가끔 이리저리 떠돕니다.',
      '지도는 손가락이나 마우스로 끌어서 볼 수 있습니다.',
      'PC에서는 방향키로 이동하고, 숫자키로 카드를 쓰고, T 키로 턴을 끝냅니다.',
    ],
  },
];

export const CARD_TEXTS = {
  walk: { name: '걷기', text: '1칸 이동' },
  run: { name: '달리기', text: '2칸 이동, 소음' },
  sprint: { name: '전력질주', text: '3칸 이동, 소음' },
  search: { name: '수색', text: '상자 열기' },
  hide: { name: '은신', text: '좀비를 따돌리고 숨는다.' },
  fight: { name: '몽둥이', text: '좀비를 잡지만 다친다!' },
  stone: { name: '돌', text: '던져서 싸이렌을 울린다.' },
  crowbar: { name: '쇠지렛대', text: '한 방에 보내 버린다.' },
  bandage: { name: '붕대', text: '부상 1장 치료, 1회용' },
  flashlight: { name: '손전등', text: '주변을 밝히고 1장 뽑는다.' },
  supply: { name: '물자', text: '무거운 짐' },
  injury: { name: '부상', text: '쓸 수 없음' },
  infection: { name: '감염', text: '쓸 수 없음' },
};

export const ZOMBIE_TEXTS = {
  normal: { name: '일반좀비', text: '1칸 이동' },
  jumper: { name: '점프좀비', text: '벽 넘어 이동' },
  runner: { name: '질주좀비', text: '2칸 이동' },
};

/** 안 보이는 좀비가 내는 소리다. 소리로 종류를 짐작할 수 있다. */
export const ZOMBIE_SOUNDS = {
  normal: '덜그덕!',
  jumper: '쿵!',
  runner: '타다닥!',
};

/** 플레이어가 발소리를 냈을 때 나오는 말풍선이다. */
export const FOOTSTEP_SOUND = '저벅!';

/** 플레이어가 좀비를 뿌리쳤을 때 나오는 말풍선이다. */
export const DODGE_SOUND = '휙!';

/** 시야 밖에서 좀비가 갑자기 나타났을 때 플레이어가 놀라는 말풍선이다. */
export const STARTLED_SOUND = '헉!';

/** 나를 쫓아오는 좀비 머리 위에 뜨는 표시다. */
export const CHASE_MARK = '!';

/** 소리만 듣고 이번 턴에만 다가오는 좀비의 머리 위에 뜨는 표시다. */
export const NOISE_MARK = '?';

/** 무작위로 얻은 아이템을 알려 주는 말풍선이다. */
export const GAINED_ITEM = (cardName) => `${cardName} 획득!`;

/** 소리 크기를 조절하는 막대의 이름이다. 화면 낭독기가 읽는다. */
export const VOLUME_LABEL = (soundName) => `${soundName} 크기`;

/** 감염 장면을 건너뛰는 버튼의 이름이다. 화면에는 그림만 보이고 화면 낭독기가 읽는다. */
export const SKIP_INFECTION = '감염 장면 건너뛰기';

/** 엔딩을 건너뛰는 버튼의 이름이다. 화면에는 그림만 보이고 화면 낭독기가 읽는다. */
export const SKIP_ENDING = '엔딩 건너뛰기';

/** 무기가 부서졌을 때 나오는 말풍선이다. */
export const BROKEN_WEAPON = '부서졌다!';

/** 물자가 모자란 채 출구에 섰을 때 나오는 말풍선이다. */
export const SHORTAGE_SPEECH = '물자가 부족하다!';

/** 화면 낭독기가 읽는 칸 설명이다. */
export const TILE_TEXTS = {
  unknown: '아직 못 본 칸',
  empty: '빈 칸',
  exit: '출구',
  supply: '상자',
  siren: '싸이렌',
  danger: '위험',
  position: (row, column) => `${row}행 ${column}열`,
};

export const STATUS_TEXTS = {
  turns: '해 질 때까지',
  nightSpawn: '그들이 온다...',
  supplies: '모은 물자',
  bites: '물림',
  turnCount: (count) => `${count}턴`,
  progress: (count, goal) => `${count} / ${goal}`,
};

/** 카드를 쓸 수 없는 이유다. */
export const PROBLEMS = {
  blocked: '자리만 차지하는 카드라 쓸 수 없습니다.',
  noLoot: '상자가 있는 칸에서만 쓸 수 있습니다.',
  noZombie: '바로 옆에 좀비가 있어야 쓸 수 있습니다.',
  noSiren: `${SIGHT_RANGE}칸 안에 싸이렌이 보여야 던질 수 있습니다.`,
  noInjury: '치료할 부상이 없습니다.',
};

/** 게임이 진행되면서 바뀌는 안내 문구다. */
export const MESSAGES = {
  cardKept: (cardName) => `${cardName} 카드를 보관했습니다. 다음 턴에 쓸 수 있습니다.`,
  cardReleased: (cardName) => `${cardName} 카드의 보관을 풀었습니다.`,
  nightZombie: (zombieName) => `밤이 깊어지자 어딘가에서 ${zombieName}가 나타났습니다.`,
  start: '점선 칸을 눌러 움직이세요. 출구는 지도 맨 오른쪽 위에 있습니다.',
  movesLeft: (count) => `${count}칸 더 갈 수 있습니다.`,
  noise: `소리가 났습니다! 이번 턴에는 ${NOISY_DETECTION_RANGE}칸 안의 좀비가 알아챕니다.`,
  footstep: `발소리가 났습니다! 이번 턴에는 ${NOISY_DETECTION_RANGE}칸 안의 좀비가 알아챕니다.`,
  noMoves: '더 움직일 수 없습니다. 이동 카드를 쓰거나 턴을 끝내세요.',
  unreachable: '점선이 있는 옆 칸으로만 갈 수 있습니다.',
  sirenTrap: '싸이렌이 울렸습니다! 좀비가 몰려오기 전에 이 칸을 벗어나세요.',
  sirenThrown: `싸이렌이 울립니다. ${SIREN_DURATION}턴 동안 좀비가 그쪽으로 몰려갑니다.`,
  pickSiren: '울릴 싸이렌 칸을 누르세요.',
  pickZombie: '공격할 좀비 칸을 누르세요.',
  cancelPicking: '카드를 쓰지 않기로 했습니다.',
  hidden: '숨을 죽였습니다. 이번 턴에는 물리지 않습니다.',
  flashlight: `${FLASHLIGHT_STEPS}걸음 안을 밝히고 카드 1장을 뽑았습니다.`,
  killed: '좀비를 처치했습니다.',
  killedHurt: '좀비를 처치했지만 다쳤습니다. 부상 카드가 덱에 섞입니다.',
  killedBitten: '좀비를 처치했지만 다치고 물렸습니다. 부상과 감염 카드가 덱에 섞입니다.',
  weaponBroken: (cardName) => `${cardName} 카드가 부서져 사라졌습니다.`,
  healed: '부상 1장을 치료했습니다.',
  cardGained: (cardName) => `${cardName} 카드가 덱에 들어갔습니다.`,
  allItemsGained: '모든 아이템을 한 장씩 덱에 넣었습니다.',
  missingSupplies: (count) => `물자를 ${count}개 더 모아야 탈출할 수 있습니다.`,
  goalReached: '물자를 다 모았습니다! 출구로 가거나 더 챙기세요.',
  bitten: '물렸습니다! 감염 카드가 덱에 섞입니다. 어서 달아나세요.',
  dodged: '좀비를 뿌리쳤습니다. 어서 달아나세요.',
  newTurn: '새 카드를 뽑았습니다.',
  reinforcement: (zombieName) => `근처 어둠 속에서 ${zombieName}가 나타났습니다.`,
  zombieInfo: (zombie) => `${zombie.name}: 한 턴에 ${zombie.text}합니다.`,
};

export const DIALOG_TEXTS = {
  movesRemain: (count) => `카드 없이도 ${count}칸 더 갈 수 있습니다.\n그래도 카드를 쓸까요?`,
  lootTitle: '하나만 고르세요',
  randomItem: '무작위 아이템',
  lockCard: (cardName) => `${cardName} 보관`,
  deckCount: (cardName, count) => `${cardName} ×${count}`,
  nextDay: '오늘도 생존',
  ending: '옥상으로',
  restart: '게임 다시 하기',
  restartFromFirstDay: '처음부터 다시 하기',
  confirmRestart: '한 번 더 누르면 첫날로 돌아갑니다',
};

/** 설정의 공유 버튼 아래에 나오는 안내다. */
export const SHARE_TEXTS = {
  copied: '게임 주소를 복사했습니다. 친구에게 붙여 넣어 보내세요.',
  copyFailed: (address) => `아래 주소를 길게 눌러 복사해 주세요.\n${address}`,
};

/** 인트로 위쪽에 뜨는 설치와 업데이트 안내다. */
export const NOTICE_TEXTS = {
  notInstalled: '설치하면 전체 화면으로 바로 즐길 수 있습니다.',
  install: '설치',
  androidGuide:
    '브라우저 메뉴(⋮ 또는 ≡)에서 "홈 화면에 추가"를 누르세요. 카카오톡에서 열었다면 먼저 크롬으로 여세요.',
  appleGuide: '사파리에서 공유 버튼을 누르고 "홈 화면에 추가"를 누르세요.',
  outdated: '새 버전이 나왔습니다.',
  update: '업데이트',
  close: '안내 닫기',
};

/** 덱 정리 페이지의 카드에 붙는 문구다. */
export const PACK_TEXTS = {
  copies: (count) => `×${count}`,
  newCard: '새로 얻은 카드',
};

/** 판을 시작할 때 어둠 속에 보이는 날짜다. */
export const DAY_TITLE = (day) => `DAY ${day}`;

/** 게임 제목 옆에 늘 보이는 생존 날짜다. */
export const SURVIVAL_DAY = (day) => `생존 ${day}일째`;

export const RESULT_TITLES = {
  infected: '감염되었다',
  escaped: (grade) => `탈출 성공: ${grade}`,
};

/** 목표보다 더 챙긴 물자 수에 따른 등급이다. 마지막 등급이 최고다. */
export const GRADES = ['생존자', '약탈의 달인', '미로의 전설'];
