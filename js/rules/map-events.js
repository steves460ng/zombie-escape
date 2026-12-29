// 역할: 지도에서 일어나는 변화(칸 밝히기, 싸이렌 울리기)를 다룬다.
import { SIREN_DURATION } from '../data/config.js';

/** 칸을 밝혀진 것으로 기록한다. */
export function revealCells(game, cells) {
  game.knownCells = [...new Set([...game.knownCells, ...cells])];
}

/** 싸이렌을 울려 좀비의 목표를 바꾼다. */
export function ringSiren(game, cell) {
  if (!game.triggeredSirens.includes(cell)) game.triggeredSirens.push(cell);
  game.ringing = { cell, turnsLeft: SIREN_DURATION };
  game.isPickingSiren = false;
}
