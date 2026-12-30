// 역할: 사람 흉내 봇의 성향을 모아 둔다. 실제 사람을 잰 값이 아니라 가정이므로, 기록이 생기면 여기를 고친다.

// missChance: 좀비 하나의 위협을 한 턴 동안 놓칠 확률. 점프좀비는 길을 읽기 어려워 jumperMissChance를 더한다.
// carelessEndChance: 붉은 칸인지 확인하지 않고 턴을 끝낼 확률.
// scoreNoise: 갈 곳을 고르는 판단의 흔들림. 단위는 걸음 수다.
// caution: 물릴 위험 하나를 몇 걸음의 손해와 맞바꾸는지 나타낸다.
// quietness: 소음을 내지 않으려고 포기하는 걸음 수.
// memoryTurns: 눈앞에서 사라진 좀비를 기억하는 턴 수.
// lockChance, undoChance, toolChance: 카드 보관, 이동 취소, 돌과 손전등을 떠올릴 확률.
// impulsiveFightChance: 급하지 않은데도 옆 좀비를 몽둥이로 칠 확률.
// itemChance: 물자가 모자란데도 상자에서 새 카드를 고를 확률.
// surplusGoal: 목표를 채운 뒤 더 챙기려는 물자 수.
// packNoise: 덱을 정리할 때 카드 가치를 잘못 매기는 정도.
export const PERSONAS = {
  beginner: {
    name: '처음 하는 사람',
    missChance: 0.25,
    jumperMissChance: 0.35,
    carelessEndChance: 0.12,
    scoreNoise: 2.5,
    caution: 6,
    quietness: 0,
    memoryTurns: 1,
    lockChance: 0.15,
    undoChance: 0.1,
    toolChance: 0.4,
    impulsiveFightChance: 0.35,
    itemChance: 0.3,
    surplusGoal: 0,
    packNoise: 3,
  },
  average: {
    name: '보통',
    missChance: 0.1,
    jumperMissChance: 0.2,
    carelessEndChance: 0.04,
    scoreNoise: 1.3,
    caution: 9,
    quietness: 0.7,
    memoryTurns: 2,
    lockChance: 0.6,
    undoChance: 0.4,
    toolChance: 0.75,
    impulsiveFightChance: 0.1,
    itemChance: 0.2,
    surplusGoal: 0,
    packNoise: 1.5,
  },
  hasty: {
    name: '성급한 사람',
    missChance: 0.18,
    jumperMissChance: 0.22,
    carelessEndChance: 0.1,
    scoreNoise: 1.5,
    caution: 4,
    quietness: 0,
    memoryTurns: 1,
    lockChance: 0.3,
    undoChance: 0.1,
    toolChance: 0.5,
    impulsiveFightChance: 0.3,
    itemChance: 0.15,
    surplusGoal: 0,
    packNoise: 2,
  },
  careful: {
    name: '신중한 사람',
    missChance: 0.06,
    jumperMissChance: 0.15,
    carelessEndChance: 0.02,
    scoreNoise: 1.2,
    caution: 15,
    quietness: 1.5,
    memoryTurns: 3,
    lockChance: 0.75,
    undoChance: 0.7,
    toolChance: 0.85,
    impulsiveFightChance: 0.02,
    itemChance: 0.25,
    surplusGoal: 0,
    packNoise: 1.5,
  },
  greedy: {
    name: '욕심 많은 사람',
    missChance: 0.1,
    jumperMissChance: 0.2,
    carelessEndChance: 0.04,
    scoreNoise: 1.3,
    caution: 8,
    quietness: 0.7,
    memoryTurns: 2,
    lockChance: 0.6,
    undoChance: 0.4,
    toolChance: 0.75,
    impulsiveFightChance: 0.1,
    itemChance: 0.35,
    surplusGoal: 2,
    packNoise: 1.5,
  },
  expert: {
    name: '숙련자',
    missChance: 0.02,
    jumperMissChance: 0.04,
    carelessEndChance: 0.005,
    scoreNoise: 0.5,
    caution: 12,
    quietness: 1,
    memoryTurns: 4,
    lockChance: 0.95,
    undoChance: 0.95,
    toolChance: 0.95,
    impulsiveFightChance: 0,
    itemChance: 0.15,
    surplusGoal: 0,
    packNoise: 0.3,
  },
};

// 처음 하는 사람이 이만큼 판을 하면 보통 사람과의 실력 차이가 약 3분의 1로 준다.
const LEARNING_GAMES = 10;

/** 처음 하는 사람은 판을 거듭할수록 보통 사람에 가까워진다. 다른 성향은 이미 규칙에 익숙하다고 본다. */
export function createPersona(personaId, playedGameCount) {
  const persona = PERSONAS[personaId];
  if (personaId !== 'beginner') return persona;

  const remainingGap = Math.exp(-playedGameCount / LEARNING_GAMES);
  const learnedPersona = { ...persona };
  for (const [trait, averageValue] of Object.entries(PERSONAS.average)) {
    if (typeof averageValue !== 'number') continue;
    learnedPersona[trait] = averageValue + (persona[trait] - averageValue) * remainingGap;
  }
  return learnedPersona;
}

/** 실수와 판단의 흔들림만 몇 배로 바꾼다. 가정이 틀렸을 때 결론이 바뀌는지 볼 때 쓴다. */
export function scaleMistakes(persona, mistakeScale) {
  const mistakeTraits = ['missChance', 'jumperMissChance', 'carelessEndChance', 'scoreNoise'];
  const scaledTraits = mistakeTraits.map((trait) => [trait, persona[trait] * mistakeScale]);
  return { ...persona, ...Object.fromEntries(scaledTraits) };
}
