// 역할: 안 보이는 좀비의 소리와 플레이어의 소리와 말을 말풍선으로 잠깐 띄운다. 들리는 소리는 sound-effects.js가 낸다.
import { BOARD_SIZE, SOUND_CHANCE } from '../data/config.js';
import { SOUND_MILLISECONDS } from '../data/graphics.js';
import {
  BROKEN_WEAPON,
  CARD_TEXTS,
  DODGE_SOUND,
  FOOTSTEP_SOUND,
  GAINED_ITEM,
  SHORTAGE_SPEECH,
  ZOMBIE_SOUNDS,
  STARTLED_SOUND,
} from '../data/texts.js';
import { findGridNeighbors, findPosition } from '../rules/grid.js';
import { shuffleItems } from '../rules/random.js';
import { findVisibleZombies } from '../rules/zombies.js';
import { createElement, getElement, placeAtCell } from './element.js';
import { playZombieSteps } from './sound-effects.js';

/** 턴이 시작될 때 한 번 불러, 안 보이는 좀비의 말풍선을 잠깐 띄우고 좀비의 발소리를 들려준다. */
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

/** 무작위로 얻은 아이템의 이름을 띄운다. */
export function showGainedItem(game, cardId) {
  showPlayerBubble(game, GAINED_ITEM(CARD_TEXTS[cardId].name));
}

/** 무기가 부서졌거나 좀비가 아이템을 남겼으면 말풍선 하나로 알린다. */
export function showAttackResult(game, { hasBroken, gainedCardId }) {
  const lines = [];
  if (hasBroken) lines.push(BROKEN_WEAPON);
  if (gainedCardId) lines.push(GAINED_ITEM(CARD_TEXTS[gainedCardId].name));
  if (lines.length > 0) showPlayerBubble(game, lines.join('\n'));
}

/** 플레이어 옆에 말풍선을 띄운다. */
function showPlayerBubble(game, sound) {
  // 같은 자리에 겹치면 읽을 수 없으므로 먼저 뜬 것을 치운다.
  getElement('sounds').querySelector('.from-player')?.remove();
  // 오른쪽 끝 두 칸에서는 말풍선이 지도 밖으로 잘리므로 왼쪽에 띄운다.
  const isNearRightEdge = findPosition(game.playerCell).column >= BOARD_SIZE - 2;
  showSoundBubble(game.playerCell, sound, isNearRightEdge ? 'from-player flipped' : 'from-player');
}

/** 갑자기 나타난 좀비를 보고 놀란 것을 말풍선으로 보여 준다. */
export function showStartled(game) {
  showPlayerBubble(game, STARTLED_SOUND);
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
