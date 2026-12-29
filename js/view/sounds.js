// 역할: 안 보이는 좀비가 근처에 있다는 것을 소리 말풍선으로 암시한다.
import { ZOMBIE_SOUNDS } from '../data/texts.js';
import { findGridNeighbors } from '../rules/grid.js';
import { findVisibleZombies } from '../rules/zombies.js';
import { createElement, getElement, placeAtCell } from './element.js';

/** 안 보이는 좀비마다 말풍선을 띄운다. */
export function renderSounds(game) {
  const visibleZombies = findVisibleZombies(game);
  const hiddenZombies = game.zombies.filter((zombie) => !visibleZombies.includes(zombie));

  // 같은 칸에 말풍선이 겹치면 읽을 수 없으므로 칸마다 하나만 남긴다.
  const soundsByCell = new Map();
  for (const zombie of hiddenZombies) {
    soundsByCell.set(chooseSoundCell(game, zombie), ZOMBIE_SOUNDS[zombie.type]);
  }

  const bubbles = [...soundsByCell].map(([cell, sound]) => createSoundBubble(cell, sound));
  getElement('sounds').replaceChildren(...bubbles);
}

/** 말풍선을 띄울 칸을 좀비의 옆 칸 중에서 고른다. */
function chooseSoundCell(game, zombie) {
  const neighbors = findGridNeighbors(zombie.cell);
  const passedTurns = game.nightTurns - game.turnsLeft;
  // 무작위로 고르면 누를 때마다 자리가 바뀌어 정확한 위치가 드러나므로 한 턴 동안 고정한다.
  const seed = Math.abs(zombie.id + zombie.cell + passedTurns);
  return neighbors[seed % neighbors.length];
}

/** 말풍선 하나를 만든다. */
function createSoundBubble(cell, sound) {
  const holder = createElement('div', 'sound');
  holder.append(createElement('span', '', sound));
  placeAtCell(holder, cell);
  return holder;
}
