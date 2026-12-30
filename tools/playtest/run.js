// 역할: 성향과 난이도마다 여러 사람이 첫날부터 도전한 기록을 모은다. 실행: npm run playtest
// 환경 변수로 조건을 바꾼다. 예: PERSONA=beginner,average PLAYERS=1000 RUNS=1 DAYS=1 npm run playtest
import process from 'node:process';
import { BITE_LIMIT, DAYLIGHT_TURNS, FIRST_DAY, LAST_DAY, MAX_DIFFICULTY } from '../../js/data/config.js';
import { createStartingDeck } from '../../js/rules/deck.js';
import { hasZombieGrowth } from '../../js/rules/game.js';
import { playDay } from './day.js';
import { choosePackedDeck } from './packing.js';
import { createPersona, PERSONAS, scaleMistakes } from './personas.js';
import { useRandomSeed } from './seeded-random.js';

// 기본값은 1~2분 안에 끝나는 크기다. 난이도를 조정할 때는 PLAYERS를 늘려야 우연한 차이와 구분된다.
const PLAYER_COUNT = Number(process.env.PLAYERS ?? 20);
const RUNS_PER_PLAYER = Number(process.env.RUNS ?? 5);
// 첫날만 많이 재고 싶을 때 1로 줄인다.
const DAY_LIMIT = Number(process.env.DAYS ?? LAST_DAY);
const MISTAKE_SCALE = Number(process.env.MISTAKES ?? 1);
const RANDOM_SEED = Number(process.env.SEED ?? 1);

/** 첫날부터 감염되거나 마지막 날을 버틸 때까지 진행하며 하루마다 기록을 남긴다. */
function playRun(personaId, difficulty, playerProgress) {
  const records = [];
  let deck = createStartingDeck();
  let extraZombieCount = 0;

  for (let day = FIRST_DAY; day <= DAY_LIMIT; day++) {
    const persona = scaleMistakes(createPersona(personaId, playerProgress.gameCount), MISTAKE_SCALE);
    const { game, record } = playDay({ difficulty, day, deck, extraZombieCount, persona });
    playerProgress.gameCount++;
    records.push({ personaId, difficulty, day, extraZombieCount, ...record });
    if (record.result !== 'escaped') break;

    deck = choosePackedDeck(game, deck, persona);
    if (hasZombieGrowth(game)) extraZombieCount++;
  }
  return records;
}

/** 한 성향의 여러 사람이 정해진 횟수만큼 처음부터 도전한다. */
function playPlayers(personaId, difficulty) {
  const runs = [];

  for (let player = 0; player < PLAYER_COUNT; player++) {
    const playerProgress = { gameCount: 0 };
    for (let run = 0; run < RUNS_PER_PLAYER; run++) {
      runs.push({ player, run, records: playRun(personaId, difficulty, playerProgress) });
    }
  }
  return runs;
}

/** 조건에 맞는 비율을 백분율 문자열로 만든다. */
function formatPercent(items, isMatching) {
  if (items.length === 0) return '-';
  return ((items.filter(isMatching).length / items.length) * 100).toFixed(1);
}

/** 가운뎃값을 구한다. */
function findMedian(numbers) {
  const sorted = [...numbers].sort((first, second) => first - second);
  return sorted[Math.floor(sorted.length / 2)];
}

/** 한 성향과 난이도의 기록을 표 한 줄로 줄인다. */
function summarizeRuns(personaId, difficulty, runs) {
  const firstDays = runs.map((run) => run.records[0]);
  const firstTries = runs.filter((run) => run.run === 0).map((run) => run.records[0]);
  const escapedDays = firstDays.filter((record) => record.result === 'escaped');
  const bites = firstDays.flatMap((record) => record.bites);
  const survivedDays = runs.map((run) => run.records.filter((record) => record.result === 'escaped').length);

  return {
    성향: PERSONAS[personaId].name,
    난이도: difficulty,
    '첫 도전 탈출%': formatPercent(firstTries, (record) => record.result === 'escaped'),
    '첫날 탈출%': formatPercent(firstDays, (record) => record.result === 'escaped'),
    '미완%': formatPercent(firstDays, (record) => record.result === 'unfinished'),
    '탈출 턴': findMedian(escapedDays.map((record) => record.turns)),
    '밤까지 간 판%': formatPercent(firstDays, (record) => record.turns > DAYLIGHT_TURNS),
    '탈출 때 무상%': formatPercent(escapedDays, (record) => record.bites.length === 0),
    '탈출 때 하트1%': formatPercent(escapedDays, (record) => record.bites.length === BITE_LIMIT - 1),
    '예고 없는 물림%': formatPercent(bites, (bite) => bite.cause === 'unwarned'),
    '싸우다 물림%': formatPercent(bites, (bite) => bite.cause === 'fight'),
    '생존일 가운뎃값': findMedian(survivedDays),
    '3일+%': formatPercent(survivedDays, (days) => days >= 3),
    '7일+%': formatPercent(survivedDays, (days) => days >= 7),
    '30일%': formatPercent(survivedDays, (days) => days >= LAST_DAY),
  };
}

useRandomSeed(RANDOM_SEED);
const personaIds = process.env.PERSONA ? process.env.PERSONA.split(',') : Object.keys(PERSONAS);
const allRecords = [];
const rows = [];

for (const personaId of personaIds) {
  for (let difficulty = 1; difficulty <= MAX_DIFFICULTY; difficulty++) {
    const runs = playPlayers(personaId, difficulty);
    rows.push(summarizeRuns(personaId, difficulty, runs));
    allRecords.push(
      ...runs.flatMap(({ player, run, records }) => records.map((item) => ({ player, run, ...item }))),
    );
  }
}

if (process.env.JSON_OUTPUT) console.log(JSON.stringify(allRecords));
else console.table(rows);
