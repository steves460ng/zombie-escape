// 역할: 게임 상태에서 화면에 실제로 보이는 것만 골라 봇에게 준다. 봇이 숨은 정보를 쓰지 못하게 막는다.
import { SOUND_CHANCE } from '../../js/data/config.js';
import { canEscape } from '../../js/rules/game.js';
import { findGridNeighbors } from '../../js/rules/grid.js';
import { shuffleItems } from '../../js/rules/random.js';
import {
  findKnownZombies,
  findVisibleZombies,
  isChasingPlayer,
  isTrackingPlayer,
  planZombieMoves,
} from '../../js/rules/zombies.js';

/** 지금 화면에 보이는 것을 모은다. */
export function createView(game) {
  const visibleZombies = findVisibleZombies(game);
  const knownCells = new Set(game.knownCells);
  // 벽은 어둠 속에서도 그려지므로 미로는 모두 준다. 상자와 싸이렌은 밝혀진 칸의 것만 보인다.
  return {
    passages: game.passages,
    playerCell: game.playerCell,
    knownCells,
    lootCells: game.lootCells.filter((cell) => knownCells.has(cell)),
    sirenCells: game.sirenCells.filter((cell) => knownCells.has(cell)),
    triggeredSirens: game.triggeredSirens.filter((cell) => knownCells.has(cell)),
    ringingCell: game.ringing?.cell ?? null,
    hand: [...game.hand],
    movePoints: game.movePoints,
    supplies: game.supplies,
    bites: game.bites,
    hasMadeNoise: game.hasMadeNoise,
    lootOffer: game.lootOffer,
    canEscape: canEscape(game),
    zombies: findKnownZombies(game).map((zombie) => ({
      id: zombie.id,
      type: zombie.type,
      cell: zombie.cell,
      isStunned: zombie.isStunned,
      isVisible: visibleZombies.includes(zombie),
      isTracking: isChasingPlayer(game, zombie) && isTrackingPlayer(game, zombie),
    })),
    threatIds: findShownThreatIds(game),
  };
}

/** 붉은 선이 내 칸에 닿는 좀비를 찾는다. 화면에 예고가 나오는 좀비만 센다. */
export function findShownThreatIds(game) {
  if (game.isHidden) return [];

  const knownZombies = findKnownZombies(game);
  const plans = planZombieMoves(game).filter(({ zombie, path }) => {
    return !zombie.isStunned && knownZombies.includes(zombie) && path.includes(game.playerCell);
  });
  return plans.map(({ zombie }) => zombie.id);
}

/** 턴이 시작될 때 들리는 말풍선을 만든다. 화면 코드(sounds.js)와 같은 규칙으로 옆 칸에 띄운다. */
export function hearZombies(game) {
  const visibleZombies = findVisibleZombies(game);
  const hiddenZombies = game.zombies.filter((zombie) => !visibleZombies.includes(zombie));
  const noisyZombies = hiddenZombies.filter(() => Math.random() < SOUND_CHANCE);
  return noisyZombies.map(({ type, cell }) => ({ type, cell: shuffleItems(findGridNeighbors(cell))[0] }));
}
