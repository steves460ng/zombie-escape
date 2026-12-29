// 역할: 판마다 새로운 미로를 만든다.
import { CELL_COUNT, EXTRA_PASSAGE_COUNT, START_CELL } from '../data/config.js';
import { findGridNeighbors } from './grid.js';
import { shuffleItems } from './random.js';

/** 모든 칸이 이어진 미로를 만든다. */
export function createMaze() {
  const passages = Array.from({ length: CELL_COUNT }, () => []);
  const visitedCells = new Set([START_CELL]);
  const path = [START_CELL];

  while (path.length > 0) {
    const currentCell = path[path.length - 1];
    const neighbors = shuffleItems(findGridNeighbors(currentCell));
    const nextCell = neighbors.find((cell) => !visitedCells.has(cell));

    if (nextCell === undefined) {
      path.pop();
      continue;
    }

    openPassage(passages, currentCell, nextCell);
    visitedCells.add(nextCell);
    path.push(nextCell);
  }

  addExtraPassages(passages);
  return passages;
}

/** 두 칸 사이에 통로를 뚫는다. */
export function openPassage(passages, firstCell, secondCell) {
  passages[firstCell].push(secondCell);
  passages[secondCell].push(firstCell);
}

/** 외길에서 좀비에게 막혀 지는 일을 줄이려고 우회로를 더한다. */
export function addExtraPassages(passages) {
  const closedPairs = [];

  for (let cell = 0; cell < CELL_COUNT; cell++) {
    for (const neighbor of findGridNeighbors(cell)) {
      if (neighbor > cell && !passages[cell].includes(neighbor)) closedPairs.push([cell, neighbor]);
    }
  }

  const pairsToOpen = shuffleItems(closedPairs).slice(0, EXTRA_PASSAGE_COUNT);
  for (const [firstCell, secondCell] of pairsToOpen) {
    openPassage(passages, firstCell, secondCell);
  }
}
