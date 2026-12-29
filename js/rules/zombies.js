// 역할: 좀비가 플레이어를 알아채고, 움직이고, 무는 규칙을 다룬다.
import {
  BITE_LIMIT,
  DETECTION_RANGE,
  NOISY_DETECTION_RANGE,
  REINFORCEMENT_DISTANCE,
  SIREN_EXTRA_STEPS,
  ZOMBIE_TYPES,
} from '../data/config.js';
import { MESSAGES, ZOMBIE_TEXTS } from '../data/texts.js';
import { countCellsBetween, JUMP_LINKS, measureDistances } from './grid.js';
import { shuffleItems } from './random.js';

/** 싸울 수 있는 거리의 좀비를 찾는다. */
export function findNearbyZombie(game) {
  const reachableCells = [game.playerCell, ...game.passages[game.playerCell]];
  return reachableCells.map((cell) => game.zombies.find((zombie) => zombie.cell === cell)).find(Boolean);
}

/** 좀비가 이번 턴에 갈 길을 미리 계산한다. 예고와 실제 이동에 함께 쓴다. */
export function planZombieMoves(game) {
  const targetCell = game.ringing ? game.ringing.cell : game.playerCell;
  const walkDistances = measureDistances(game.passages, targetCell);
  const jumpDistances = measureDistances(JUMP_LINKS, targetCell);

  return game.zombies.map((zombie) => {
    const canJump = ZOMBIE_TYPES[zombie.type].canJump;
    const links = canJump ? JUMP_LINKS : game.passages;
    const distances = canJump ? jumpDistances : walkDistances;
    const steps = countZombieSteps(game, zombie);
    return { zombie, path: findZombiePath(links, distances, zombie.cell, steps) };
  });
}

/** 좀비가 플레이어를 알아챘는지 판단한다. 소음이 나면 더 멀리서도 알아챈다. */
export function hasNoticedPlayer(game, zombie) {
  if (game.isHidden) return false;
  const range = game.hasMadeNoise ? NOISY_DETECTION_RANGE : DETECTION_RANGE;
  return countCellsBetween(zombie.cell, game.playerCell) <= range;
}

/** 좀비가 이번 턴에 몇 번 움직이는지 센다. */
export function countZombieSteps(game, zombie) {
  if (zombie.isStunned) return 0;

  const { steps } = ZOMBIE_TYPES[zombie.type];
  if (game.ringing) return steps + SIREN_EXTRA_STEPS;
  return hasNoticedPlayer(game, zombie) ? steps : 0;
}

/** 목표에 가까워지는 길을 걸음 수만큼 따라간다. */
export function findZombiePath(links, targetDistances, startCell, steps) {
  const path = [startCell];

  for (let step = 0; step < steps; step++) {
    const currentCell = path[path.length - 1];
    if (targetDistances[currentCell] === 0) break;
    path.push(links[currentCell].find((cell) => targetDistances[cell] < targetDistances[currentCell]));
  }

  return path;
}

/** 좀비를 움직이고 물림을 처리한다. */
export function moveZombies(game) {
  let hasBitten = false;

  for (const { zombie, path } of planZombieMoves(game)) {
    const wasStunned = zombie.isStunned;
    zombie.isStunned = false;
    zombie.cell = path[path.length - 1];
    const canBite = path.includes(game.playerCell) && !wasStunned && !game.isHidden && !hasBitten;
    if (!canBite) continue;

    // 한 번에 여러 번 물려 바로 지지 않도록 턴마다 한 번만 문다.
    hasBitten = true;
    zombie.cell = game.playerCell;
    zombie.isStunned = true;
    takeBite(game);
  }

  return hasBitten;
}

/** 물린 횟수를 올리고 감염 카드를 덱에 넣는다. */
export function takeBite(game) {
  game.bites++;
  game.discardPile.push('infection');
  if (game.bites >= BITE_LIMIT) game.result = 'infected';
}

/** 플레이어에게서 조금 떨어진 곳에 좀비를 추가한다. */
export function addZombie(game) {
  const distances = measureDistances(game.passages, game.playerCell);
  const { minimum, maximum } = REINFORCEMENT_DISTANCE;
  // 넓은 지도 끝에 나타나면 영향이 없으므로 조금 떨어진 곳을 고른다.
  const candidateCells = [...distances.keys()].filter(
    (cell) => distances[cell] >= minimum && distances[cell] <= maximum,
  );
  const spawnCell = shuffleItems(candidateCells)[0] ?? distances.indexOf(Math.max(...distances));
  const nextId = Math.max(-1, ...game.zombies.map((zombie) => zombie.id)) + 1;
  const type = shuffleItems(Object.keys(ZOMBIE_TYPES))[0];
  game.zombies.push({ id: nextId, type, cell: spawnCell, isStunned: false });
  game.message += ` ${MESSAGES.reinforcement(ZOMBIE_TEXTS[type].name)}`;
}
