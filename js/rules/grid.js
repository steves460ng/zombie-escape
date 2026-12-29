// 역할: 칸의 위치, 거리, 시야를 계산한다. 게임 상태는 바꾸지 않는다.
import { BOARD_SIZE, CELL_COUNT, SIGHT_RANGE } from '../data/config.js';

// 판 밖이거나 벽에 막혀 갈 칸이 없다는 뜻이다. 칸 번호는 0부터라 음수와 겹치지 않는다.
export const NO_CELL = -1;
// 칸의 왼쪽 위에서 중심까지의 거리다. 단위는 칸이다.
export const CELL_CENTER = 0.5;

// 방향은 [행 변화, 열 변화]로 적는다.
export const RIGHT = [0, 1];
export const DOWN = [1, 0];
export const LEFT = [0, -1];
export const UP = [-1, 0];
const DIRECTIONS = [RIGHT, DOWN, LEFT, UP];
const KNIGHT_JUMPS = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
];

/** 행과 열만큼 떨어진 칸을 찾는다. 판 밖이면 NO_CELL이다. */
export function findOffsetCell(cell, [rowOffset, columnOffset]) {
  const row = Math.floor(cell / BOARD_SIZE) + rowOffset;
  const column = (cell % BOARD_SIZE) + columnOffset;
  const isInside = row >= 0 && row < BOARD_SIZE && column >= 0 && column < BOARD_SIZE;
  return isInside ? row * BOARD_SIZE + column : NO_CELL;
}

/** 벽을 무시하고 맞닿은 칸을 모두 찾는다. */
export function findGridNeighbors(cell) {
  return DIRECTIONS.map((offset) => findOffsetCell(cell, offset)).filter((neighbor) => neighbor !== NO_CELL);
}

/** 점프좀비가 체스의 나이트처럼 착지할 수 있는 칸을 찾는다. */
export function findJumpCells(cell) {
  return KNIGHT_JUMPS.map((offset) => findOffsetCell(cell, offset)).filter(
    (jumpCell) => jumpCell !== NO_CELL,
  );
}

// 점프는 벽의 영향을 받지 않으므로 지도와 상관없이 한 번만 계산한다.
export const JUMP_LINKS = Array.from({ length: CELL_COUNT }, (_, cell) => findJumpCells(cell));

/** 칸 번호를 줄과 열로 바꾼다. */
export function findPosition(cell) {
  return { row: Math.floor(cell / BOARD_SIZE), column: cell % BOARD_SIZE };
}

/** 벽을 무시하고 두 칸이 몇 칸 떨어졌는지 센다. 대각선은 두 칸으로 센다. */
export function countCellsBetween(firstCell, secondCell) {
  const first = findPosition(firstCell);
  const second = findPosition(secondCell);
  return Math.abs(first.row - second.row) + Math.abs(first.column - second.column);
}

/** 한 칸에서 모든 칸까지의 걸음 수를 구한다. */
export function measureDistances(passages, startCell) {
  const distances = Array(CELL_COUNT).fill(Infinity);
  const queue = [startCell];
  distances[startCell] = 0;

  for (const cell of queue) {
    for (const neighbor of passages[cell]) {
      if (distances[neighbor] !== Infinity) continue;
      distances[neighbor] = distances[cell] + 1;
      queue.push(neighbor);
    }
  }

  return distances;
}

/** 벽에 막히지 않고 시야 거리 안에 보이는 칸을 찾는다. */
export function findVisibleCells(passages, viewerCell) {
  return [...Array(CELL_COUNT).keys()].filter((cell) => canSee(passages, viewerCell, cell));
}

/** 한 칸에서 다른 칸이 보이는지 알려 준다. */
export function canSee(passages, viewerCell, cell) {
  if (countCellsBetween(viewerCell, cell) > SIGHT_RANGE) return false;

  const viewer = findPosition(viewerCell);
  const target = findPosition(cell);
  return hasClearLine(passages, viewerCell, target.row - viewer.row, target.column - viewer.column);
}

/** 칸의 중심끼리 이은 선이 벽에 막히지 않는지 확인한다. */
export function hasClearLine(passages, startCell, rowChange, columnChange) {
  const rowOffset = [Math.sign(rowChange), 0];
  const columnOffset = [0, Math.sign(columnChange)];
  const rowCount = Math.abs(rowChange);
  const columnCount = Math.abs(columnChange);
  let currentCell = startCell;
  let rowsCrossed = 0;
  let columnsCrossed = 0;

  while (rowsCrossed < rowCount || columnsCrossed < columnCount) {
    // 선이 다음 가로 경계와 세로 경계 중 어느 쪽을 먼저 지나는지 비교한다.
    const nextRowCrossing = (rowsCrossed + CELL_CENTER) * columnCount;
    const nextColumnCrossing = (columnsCrossed + CELL_CENTER) * rowCount;
    const isCrossingRow = nextRowCrossing <= nextColumnCrossing && rowChange !== 0;
    const isCrossingColumn = nextColumnCrossing <= nextRowCrossing && columnChange !== 0;
    const nextCell = crossLine(
      passages,
      currentCell,
      isCrossingRow ? rowOffset : null,
      isCrossingColumn ? columnOffset : null,
    );
    if (nextCell === NO_CELL) return false;

    currentCell = nextCell;
    if (isCrossingRow) rowsCrossed++;
    if (isCrossingColumn) columnsCrossed++;
  }

  return true;
}

/** 경계를 넘은 칸을 돌려준다. 벽에 막히면 NO_CELL이다. */
export function crossLine(passages, cell, rowOffset, columnOffset) {
  const canPass = (from, to) => passages[from].includes(to);
  if (!rowOffset || !columnOffset) {
    const nextCell = findOffsetCell(cell, rowOffset ?? columnOffset);
    return canPass(cell, nextCell) ? nextCell : NO_CELL;
  }

  // 모서리를 정확히 지날 때는 둘러 가는 두 길 중 하나만 열려 있어도 보인다.
  const rowCell = findOffsetCell(cell, rowOffset);
  const columnCell = findOffsetCell(cell, columnOffset);
  const diagonalCell = findOffsetCell(rowCell, columnOffset);
  const isOpen = [rowCell, columnCell].some(
    (middleCell) => canPass(cell, middleCell) && canPass(middleCell, diagonalCell),
  );
  return isOpen ? diagonalCell : NO_CELL;
}
