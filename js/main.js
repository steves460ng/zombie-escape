// 역할: 게임을 시작하고, 누름과 키 입력을 규칙과 화면에 이어 준다.
import { BOARD_SIZE, CARD_TYPES } from './data/config.js';
import { MESSAGES, ZOMBIE_TEXTS } from './data/texts.js';
import { keepCard, playCard, releaseCard, takeLoot, throwStone } from './rules/cards.js';
import { createGame, endTurn, movePlayer } from './rules/game.js';
import { DOWN, findOffsetCell, LEFT, NO_CELL, RIGHT, UP } from './rules/grid.js';
import { loadDifficulty, saveDifficulty } from './settings.js';
import { enableMouseDrag, renderBoard, scrollToPlayer } from './view/board.js';
import {
  closeOnOutsideClick,
  openCardDialog,
  openDeck,
  openSettings,
  renderDifficultyChoices,
  renderEventDialog,
} from './view/dialogs.js';
import { fillStaticTexts, getElement, hasReducedMotion } from './view/element.js';
import { renderPanel } from './view/panel.js';
import { buildStage } from './view/stage.js';

// 게임 상태의 형식을 바꾸면 이 값도 바꾼다. 옛 형식의 판을 이어 하다 멈추는 일을 막는다.
const SAVE_FORMAT = `maze-${BOARD_SIZE}-night`;
const DIRECTION_KEYS = { ArrowRight: RIGHT, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowUp: UP };
const END_TURN_KEY = 'KeyT';

let game;
let difficulty = loadDifficulty();
let firstGameText;
let undoText = null;
let followedCell = null;

/** 새 지도를 만들어 시작한다. */
function startNewGame() {
  startGame(JSON.stringify(createGame()));
}

/** 저장한 첫 상태로 시작한다. */
function startGame(gameText) {
  firstGameText = gameText;
  showGame(JSON.parse(firstGameText));
}

/** 주어진 상태의 판을 처음부터 그린다. */
function showGame(nextGame) {
  loadGameState(nextGame);
  undoText = null;
  followedCell = null;
  buildStage(game);
  render();
}

/** 저장된 상태를 불러온다. 저장한 뒤 난이도를 바꿨어도 지금 설정을 따르게 한다. */
function loadGameState(savedGame) {
  game = savedGame;
  game.difficulty = difficulty;
}

/** 화면 전체를 현재 상태로 맞춘다. */
function render() {
  renderBoard(game);
  renderPanel(game, undoText !== null);
  renderEventDialog(game);
  followPlayer();
}

/** 플레이어가 움직였을 때만 지도를 따라 옮긴다. 둘러보는 중에는 건드리지 않는다. */
function followPlayer() {
  if (followedCell === game.playerCell) return;

  const isFirstView = followedCell === null;
  scrollToPlayer(game, isFirstView ? 'instant' : findScrollBehavior());
  followedCell = game.playerCell;
}

/** 움직임 줄이기 설정에 맞는 스크롤 방식을 고른다. */
function findScrollBehavior() {
  return hasReducedMotion() ? 'instant' : 'smooth';
}

/** 누른 칸에 따라 돌을 던지거나, 좀비를 설명하거나, 움직인다. */
function handleCell(cell) {
  const zombie = game.zombies.find((other) => other.cell === cell);
  if (game.isPickingSiren) {
    if (throwStone(game, cell)) undoText = null;
  } else if (zombie) {
    game.message = MESSAGES.zombieInfo(ZOMBIE_TEXTS[zombie.type]);
  } else {
    tryMove(cell);
  }
  render();
}

/** 플레이어를 옮기고, 취소할 수 있는 이동이면 직전 상태를 남긴다. */
function tryMove(cell) {
  const beforeText = JSON.stringify(game);
  const knownCount = game.knownCells.length;
  const sirenCount = game.triggeredSirens.length;

  if (!movePlayer(game, cell)) {
    game.message = game.movePoints < 1 ? MESSAGES.noMoves : MESSAGES.unreachable;
    return;
  }

  // 새 정보를 얻은 이동까지 취소하면 공짜 정찰이 되므로 막는다.
  const hasNewInformation = game.knownCells.length > knownCount || game.triggeredSirens.length > sirenCount;
  undoText = hasNewInformation ? null : beforeText;
}

/** 누른 카드의 사용/보관 창을 연다. */
function handleCard(handIndex) {
  // 던질 싸이렌을 고르는 중에 돌을 다시 누르면 바로 취소한다.
  if (game.isPickingSiren && game.hand[handIndex] === 'stone') {
    changeCards(playCard, handIndex);
    return;
  }
  openCardDialog(game, handIndex);
}

/** 손패에 있고 막힌 카드가 아닌지 알려 준다. */
function canChooseCard(handIndex) {
  const cardId = game.hand[handIndex];
  return Boolean(cardId) && !CARD_TYPES[cardId].isBlocked;
}

/** 카드 창에서 고른 일을 하고 창을 닫는다. */
function finishCardDialog(action) {
  const dialog = getElement('card-dialog');
  dialog.close();
  changeCards(action, Number(dialog.dataset.handIndex));
}

/** 보관한 카드를 손패로 되돌린다. */
function handleKeptCard(keptIndex) {
  changeCards(releaseCard, keptIndex);
}

/** 카드에 관한 규칙을 실행하고 화면을 고친다. */
function changeCards(action, cardIndex) {
  action(game, cardIndex);
  undoText = null;
  render();
}

/** 고른 난이도를 저장하고 하던 판에도 바로 적용한다. */
function handleDifficultyChoice({ target }) {
  const button = target.closest('[data-difficulty]');
  if (!button) return;

  difficulty = Number(button.dataset.difficulty);
  saveDifficulty(difficulty);
  game.difficulty = difficulty;
  renderDifficultyChoices(difficulty);
  render();
}

/** 턴을 끝내고 화면을 고친다. */
function handleEndTurn() {
  endTurn(game);
  undoText = null;
  render();
}

/** 직전 이동을 되돌린다. */
function handleUndo() {
  if (undoText === null) return;
  loadGameState(JSON.parse(undoText));
  undoText = null;
  render();
}

/** 출구로 나가 판을 끝낸다. */
function handleEscape() {
  game.result = 'escaped';
  render();
}

/** 수색 보상이나 다시 하기 버튼을 처리한다. */
function handleEventChoice(event) {
  const button = event.target.closest('button');
  if (!button) return;

  const { restart, lootCard } = button.dataset;
  if (restart === 'same') {
    startGame(firstGameText);
    return;
  }
  if (restart === 'new') {
    startNewGame();
    return;
  }
  takeLoot(game, lootCard);
  render();
}

/** PC 단축키를 처리한다. */
function handleKey(event) {
  const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
  if (hasModifier || document.querySelector('dialog[open]')) return;

  if (event.code in DIRECTION_KEYS) {
    event.preventDefault();
    const nextCell = findOffsetCell(game.playerCell, DIRECTION_KEYS[event.code]);
    if (nextCell !== NO_CELL) handleCell(nextCell);
    return;
  }

  const handIndex = Number(event.key) - 1;
  if (canChooseCard(handIndex)) handleCard(handIndex);
  if (event.code === END_TURN_KEY) handleEndTurn();
}

/** 늘 화면에 있는 버튼을 연결한다. */
function connectButtons() {
  const buttonActions = {
    'end-turn': handleEndTurn,
    undo: handleUndo,
    escape: handleEscape,
    'new-game': startNewGame,
    'open-settings': () => openSettings(difficulty),
    'close-settings': () => getElement('settings-page').close(),
    'open-deck': () => openDeck(game),
    'close-deck': () => getElement('deck-dialog').close(),
    'use-card': () => finishCardDialog(playCard),
    'keep-card': () => finishCardDialog(keepCard),
    'find-player': () => scrollToPlayer(game, findScrollBehavior()),
  };

  for (const [id, action] of Object.entries(buttonActions)) {
    getElement(id).addEventListener('click', action);
  }
}

/** 상태에 따라 새로 그려지는 칸, 카드, 선택 버튼을 연결한다. */
function connectBoardAndCards() {
  // 안쪽 요소는 그릴 때마다 바뀌므로 바뀌지 않는 바깥 요소에서 누름을 받는다.
  getElement('tiles').addEventListener('click', ({ target }) => {
    const tile = target.closest('[data-cell]');
    if (tile) handleCell(Number(tile.dataset.cell));
  });
  getElement('hand').addEventListener('click', ({ target }) => {
    const card = target.closest('[data-hand-index]');
    if (card) handleCard(Number(card.dataset.handIndex));

    const keptCard = target.closest('[data-kept-index]');
    if (keptCard) handleKeptCard(Number(keptCard.dataset.keptIndex));
  });
  getElement('difficulty-choices').addEventListener('click', handleDifficultyChoice);
  getElement('event-choices').addEventListener('click', handleEventChoice);
}

/** 키보드, 창 크기, 끌기 입력을 연결한다. */
function connectPageInputs() {
  closeOnOutsideClick(getElement('card-dialog'));
  // 보상을 고르지 않고 창만 닫으면 게임이 멈추므로 Esc를 막는다.
  getElement('event-dialog').addEventListener('cancel', (event) => event.preventDefault());
  document.addEventListener('keydown', handleKey);
  addEventListener('resize', () => scrollToPlayer(game, 'instant'));
  enableMouseDrag();
}

/** 저장된 판이 있으면 이어 하고, 없으면 새로 시작한다. */
function resumeOrStart(savedData) {
  if (savedData?.format !== SAVE_FORMAT) {
    startNewGame();
    return;
  }
  firstGameText = savedData.firstGameText;
  showGame(savedData.game);
}

fillStaticTexts();
connectButtons();
connectBoardAndCards();
connectPageInputs();

// claude.ai에서 페이지가 새 버전으로 바뀔 때 하던 판을 넘겨준다. 다른 곳에서는 그냥 시작한다.
const hotReload = window.claude?.hot;
hotReload?.snapshot?.(() => ({ format: SAVE_FORMAT, game, firstGameText }));
if (hotReload?.ready) hotReload.ready(resumeOrStart);
else resumeOrStart(hotReload?.data);
