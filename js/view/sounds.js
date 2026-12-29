// 역할: 안 보이는 좀비의 소리와 플레이어의 소리와 말을 말풍선으로 잠깐 띄우고, 발소리를 들려준다.
import { BOARD_SIZE, SOUND_CHANCE } from '../data/config.js';
import { PLAYER_STEP_SOUNDS, ZOMBIE_STEP_SOUNDS } from '../data/audio.js';
import { SOUND_MILLISECONDS } from '../data/graphics.js';
import { DODGE_SOUND, FOOTSTEP_SOUND, SHORTAGE_SPEECH, ZOMBIE_SOUNDS } from '../data/texts.js';
import { findGridNeighbors, findPosition } from '../rules/grid.js';
import { shuffleItems } from '../rules/random.js';
import { findVisibleZombies } from '../rules/zombies.js';
import { playSound } from './audio.js';
import { createElement, getElement, placeAtCell } from './element.js';

// 종류가 다른 발소리가 한꺼번에 뭉개지지 않게 사이를 둔다. 단위는 초다.
const STEP_GAP_SECONDS = 0.25;

/** 턴이 시작될 때 한 번 불러, 안 보이는 좀비의 말풍선을 띄우고 좀비의 발소리를 들려준다. */
export function playZombieSounds(game, seenMovingZombies = []) {
  const noisyZombies = game.result ? [] : chooseNoisyZombies(game);
  // 같은 칸에 말풍선이 겹치면 읽을 수 없으므로 칸마다 하나만 남긴다.
  const soundsByCell = new Map();
  for (const zombie of noisyZombies) {
    soundsByCell.set(chooseSoundCell(zombie), ZOMBIE_SOUNDS[zombie.type]);
  }

  getElement('sounds').replaceChildren();
  for (const [cell, sound] of soundsByCell) showSoundBubble(cell, sound);
  playZombieSteps([...noisyZombies, ...seenMovingZombies]);
}

/** 좀비의 발소리를 종류마다 한 번씩 들려준다. */
function playZombieSteps(zombies) {
  const types = new Set(zombies.map((zombie) => zombie.type));
  [...types].forEach((type, index) => playSound(ZOMBIE_STEP_SOUNDS[type], index * STEP_GAP_SECONDS));
}

/** 한 칸 걷는 소리를 들려준다. 소음을 낸 턴에는 더 크게 난다. */
export function playPlayerStep(game) {
  playSound(game.hasMadeNoise ? PLAYER_STEP_SOUNDS.loud : PLAYER_STEP_SOUNDS.quiet);
}

/** 걷다가 난 발소리를 띄운다. */
export function playFootstep(game) {
  showPlayerBubble(game, FOOTSTEP_SOUND);
}

/** 좀비를 뿌리친 소리를 띄운다. 물리지 않은 것이 고장으로 보이지 않게 한다. */
export function playDodge(game) {
  showPlayerBubble(game, DODGE_SOUND);
}

/** 출구에서 탈출할 수 없는 이유를 플레이어의 말로 띄운다. */
export function showShortage(game) {
  showPlayerBubble(game, SHORTAGE_SPEECH);
}

/** 플레이어 옆에 말풍선을 띄운다. */
function showPlayerBubble(game, sound) {
  // 같은 자리에 겹치면 읽을 수 없으므로 먼저 뜬 것을 치운다.
  getElement('sounds').querySelector('.from-player')?.remove();
  // 맨 오른쪽 칸에서는 말풍선이 지도 밖으로 잘리므로 왼쪽에 띄운다.
  const isLastColumn = findPosition(game.playerCell).column === BOARD_SIZE - 1;
  showSoundBubble(game.playerCell, sound, isLastColumn ? 'from-player flipped' : 'from-player');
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

/** 말풍선 하나를 띄우고 잠시 뒤 지운다. */
function showSoundBubble(cell, sound, extraClass = '') {
  const bubble = createElement('div', `sound ${extraClass}`);
  bubble.append(createElement('span', '', sound));
  placeAtCell(bubble, cell);
  getElement('sounds').append(bubble);
  setTimeout(() => bubble.remove(), SOUND_MILLISECONDS);
}
