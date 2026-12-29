// 역할: 안 보이는 좀비가 근처에 있다는 것을 소리 말풍선으로 잠깐 암시한다.
import { SOUND_CHANCE } from '../data/config.js';
import { SOUND_MILLISECONDS } from '../data/graphics.js';
import { ZOMBIE_SOUNDS } from '../data/texts.js';
import { findGridNeighbors } from '../rules/grid.js';
import { shuffleItems } from '../rules/random.js';
import { findVisibleZombies } from '../rules/zombies.js';
import { createElement, getElement, placeAtCell } from './element.js';

let clearTimer;

/** 턴이 시작될 때 한 번 불러, 소리를 낸 좀비의 말풍선을 잠깐 띄운다. */
export function playZombieSounds(game) {
  // 앞 턴의 타이머가 새 말풍선을 일찍 지우지 않게 한다.
  clearTimeout(clearTimer);

  const noisyZombies = game.result ? [] : chooseNoisyZombies(game);
  // 같은 칸에 말풍선이 겹치면 읽을 수 없으므로 칸마다 하나만 남긴다.
  const soundsByCell = new Map();
  for (const zombie of noisyZombies) {
    soundsByCell.set(chooseSoundCell(zombie), ZOMBIE_SOUNDS[zombie.type]);
  }

  const bubbles = [...soundsByCell].map(([cell, sound]) => createSoundBubble(cell, sound));
  getElement('sounds').replaceChildren(...bubbles);
  clearTimer = setTimeout(() => getElement('sounds').replaceChildren(), SOUND_MILLISECONDS);
}

/** 안 보이는 좀비 중 이번 턴에 소리를 낼 좀비를 고른다. */
function chooseNoisyZombies(game) {
  const visibleZombies = findVisibleZombies(game);
  const hiddenZombies = game.zombies.filter((zombie) => !visibleZombies.includes(zombie));
  return hiddenZombies.filter(() => Math.random() < SOUND_CHANCE);
}

/** 정확한 위치를 숨기려고 좀비의 옆 칸 중 하나를 고른다. */
function chooseSoundCell(zombie) {
  return shuffleItems(findGridNeighbors(zombie.cell))[0];
}

/** 말풍선 하나를 만든다. */
function createSoundBubble(cell, sound) {
  const holder = createElement('div', 'sound');
  holder.append(createElement('span', '', sound));
  placeAtCell(holder, cell);
  return holder;
}
