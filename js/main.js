// 역할: 게임을 시작하고, 누름과 키 입력을 규칙과 화면에 이어 준다.
import { closeIntro, playIntro } from '../intro/intro.js';
import { FIRST_DAY, SUPPLY_GOAL } from './data/config.js';
import { CARD_SOUNDS, SIREN_DELAY_AFTER_STONE, SIREN_SOUND } from './data/audio.js';
import { MESSAGES, ZOMBIE_TEXTS } from './data/texts.js';
import { pickTarget, playCard, takeLoot, toggleCardLock } from './rules/cards.js';
import { canMoveTo, createGame, endTurn, findNextDay, isShortAtExit, movePlayer } from './rules/game.js';
import { DOWN, findOffsetCell, LEFT, NO_CELL, RIGHT, UP } from './rules/grid.js';
import { findVisibleZombies } from './rules/zombies.js';
import {
  loadDay,
  loadDifficulty,
  loadGame,
  loadSoundOn,
  packGame,
  saveDay,
  saveDifficulty,
  saveGame,
  saveSoundOn,
  unpackGame,
} from './storage.js';
import { playSound, setSoundOn } from './view/audio.js';
import { enableMouseDrag, renderBoard, scrollToPlayer } from './view/board.js';
import { coverWithDay, liftDarkness } from './view/day.js';
import {
  openDeck,
  openSettings,
  preloadResultImages,
  renderDifficultyChoices,
  renderEventDialog,
  renderRestartButton,
  renderSoundToggle,
} from './view/dialogs.js';
import { playAttack } from './view/effects.js';
import { fillStaticTexts, getElement, hasReducedMotion } from './view/element.js';
import { renderPanel } from './view/panel.js';
import { playDodge, playFootstep, playPlayerStep, playZombieSounds, showShortage } from './view/sounds.js';
import { buildStage } from './view/stage.js';

const DIRECTION_KEYS = { ArrowRight: RIGHT, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowUp: UP };
const END_TURN_KEY = 'KeyT';

let game;
let difficulty = loadDifficulty();
let isSoundOn = loadSoundOn();
let day = loadDay();
let undoText = null;
let followedCell = null;
let boardWidth = 0;

/** 오늘의 새 지도를 어둠 속에 준비한 뒤 어둠을 걷고 시작한다. */
async function startNewGame() {
  prepareGame(createGame(difficulty, day));
  await beginDay();
}

/** 판을 그리고 어둠으로 덮어 둔다. */
function prepareGame(nextGame) {
  showGame(nextGame);
  coverWithDay(game.day);
}

/** 어둠을 걷는다. 첫 턴의 소리는 화면이 다 보인 뒤에 들려준다. */
async function beginDay() {
  await liftDarkness();
  playZombieSounds(game);
}

/** 주어진 상태의 판을 처음부터 그린다. */
function showGame(nextGame) {
  loadGameState(nextGame);
  undoText = null;
  followedCell = null;
  boardWidth = getElement('board').clientWidth;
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
  if (game.result) recordDay();
  saveGame(game);
  renderBoard(game);
  renderPanel(game, undoText !== null);
  renderEventDialog(game);
  followPlayer();
}

/** 다음 판이 며칠째인지 저장한다. 결과 창에서 앱을 껐다 켜도 결과를 되돌릴 수 없게 바로 한다. */
function recordDay() {
  day = findNextDay(game);
  saveDay(day);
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

/** 누른 칸에 따라 카드의 대상을 고르거나, 갈 수 없는 칸의 좀비를 설명하거나, 움직인다. */
function handleCell(cell) {
  const zombie = findVisibleZombies(game).find((other) => other.cell === cell);
  if (game.pickingIndex !== null) {
    changeCards(pickTarget, cell);
    return;
  }

  if (zombie && !canMoveTo(game, cell)) {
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
  const seenZombies = findVisibleZombies(game);
  const isQuietBefore = !game.hasMadeNoise;

  if (!movePlayer(game, cell)) {
    game.message = game.movePoints < 1 ? MESSAGES.noMoves : MESSAGES.unreachable;
    return;
  }

  const hasFootstep = isQuietBefore && game.hasMadeNoise;
  playPlayerStep(game);
  if (hasFootstep) playFootstep(game);
  if (isShortAtExit(game)) tellShortage();

  // 새 정보를 얻은 이동까지 취소하면 공짜 정찰이 되므로 막는다.
  const hasNewCell = game.knownCells.length > knownCount;
  const hasNewSiren = game.triggeredSirens.length > sirenCount;
  if (hasNewSiren) playSound(SIREN_SOUND);
  const hasNewZombie = findVisibleZombies(game).some((zombie) => !seenZombies.includes(zombie));
  const hasNewInformation = hasNewCell || hasNewSiren || hasNewZombie;
  // 발소리가 난 이동을 취소하면 소음을 없던 일로 할 수 있으므로 함께 막는다.
  undoText = hasNewInformation || hasFootstep ? null : beforeText;
}

/** 출구에 왔지만 물자가 모자라다고 알린다. */
function tellShortage() {
  showShortage(game);
  game.message ||= MESSAGES.missingSupplies(SUPPLY_GOAL - game.supplies);
}

/** 카드에 관한 규칙을 실행하고 화면을 고친다. 대상은 손패의 자리이거나 고른 칸이다. */
function changeCards(action, target) {
  const usedCard = action(game, target);
  undoText = null;
  render();
  if (usedCard) presentUsedCard(usedCard);
}

/** 쓴 카드의 소리와 움직임을 보여 준다. */
function presentUsedCard({ cardId, killedZombie }) {
  playSound(CARD_SOUNDS[cardId]);
  if (cardId === 'stone') playSound(SIREN_SOUND, SIREN_DELAY_AFTER_STONE);
  if (killedZombie) playAttack(cardId, game.playerCell, killedZombie);
}

/** 효과음을 켜거나 끄고 저장한다. */
function handleSoundToggle() {
  isSoundOn = !isSoundOn;
  saveSoundOn(isSoundOn);
  setSoundOn(isSoundOn);
  renderSoundToggle(isSoundOn);
  // 켰을 때 바로 크기를 가늠할 수 있게 한 번 들려준다.
  playSound(CARD_SOUNDS.walk);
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

/** 첫날부터 다시 시작한다. 버틴 날짜가 사라지므로 두 번 눌러야 한다. */
function handleRestart({ currentTarget }) {
  if (!currentTarget.classList.contains('confirming')) {
    renderRestartButton(true);
    return;
  }

  day = FIRST_DAY;
  saveDay(day);
  getElement('settings-page').close();
  startNewGame();
}

/** 턴을 끝내고 화면을 고친다. */
function handleEndTurn() {
  const seenZombies = findVisibleZombies(game);
  const cellsBefore = new Map(game.zombies.map((zombie) => [zombie, zombie.cell]));
  const hasDodged = endTurn(game);
  undoText = null;
  render();

  // 안 보이는 좀비가 움직인 것까지 들려주면 위치를 알려 주는 셈이므로 보인 좀비만 고른다.
  const shownZombies = new Set([...seenZombies, ...findVisibleZombies(game)]);
  const hasMoved = (zombie) => cellsBefore.has(zombie) && cellsBefore.get(zombie) !== zombie.cell;
  playZombieSounds(game, [...shownZombies].filter(hasMoved));
  if (game.ringing) playSound(SIREN_SOUND);
  if (hasDodged) playDodge(game);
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

/** 수색 보상이나 다음 판 버튼을 처리한다. */
function handleEventChoice(event) {
  const button = event.target.closest('button');
  if (!button) return;

  if (button.dataset.action === 'start') {
    startNewGame();
    return;
  }
  takeLoot(game, button.dataset.lootCard);
  render();
}

/** 화면 폭이 바뀌면 지도를 내 위치에 다시 맞춘다. */
function handleResize() {
  // 휴대폰 주소창이 움직이면 높이만 바뀐다. 그때마다 옮기면 지도를 둘러볼 수 없다.
  const isSameWidth = getElement('board').clientWidth === boardWidth;
  boardWidth = getElement('board').clientWidth;
  if (!isSameWidth) scrollToPlayer(game, 'instant');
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

  // 길게 누른 키가 여러 턴을 넘기거나 카드를 연달아 쓰지 않게 한다.
  if (event.repeat) return;

  const handIndex = Number(event.key) - 1;
  if (game.hand[handIndex]) changeCards(playCard, handIndex);
  if (event.code === END_TURN_KEY) handleEndTurn();
}

/** 늘 화면에 있는 버튼을 연결한다. */
function connectButtons() {
  const buttonActions = {
    'end-turn': handleEndTurn,
    undo: handleUndo,
    escape: handleEscape,
    'restart-game': handleRestart,
    'open-settings': () => openSettings(difficulty, isSoundOn),
    'sound-toggle': handleSoundToggle,
    'close-settings': () => getElement('settings-page').close(),
    'open-deck': () => openDeck(game),
    'close-deck': () => getElement('deck-dialog').close(),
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
    if (card) changeCards(playCard, Number(card.dataset.handIndex));

    const lock = target.closest('[data-lock-index]');
    if (lock) changeCards(toggleCardLock, Number(lock.dataset.lockIndex));
  });
  getElement('difficulty-choices').addEventListener('click', handleDifficultyChoice);
  getElement('event-choices').addEventListener('click', handleEventChoice);
}

/** 키보드, 창 크기, 끌기 입력을 연결한다. */
function connectPageInputs() {
  // 보상을 고르지 않고 창만 닫으면 게임이 멈추므로 Esc를 막는다.
  getElement('event-dialog').addEventListener('cancel', (event) => event.preventDefault());
  // 연달아 누르면 브라우저가 막아도 닫으므로, 고를 것이 남아 있으면 다시 연다.
  getElement('event-dialog').addEventListener('close', () => renderEventDialog(game));
  document.addEventListener('keydown', handleKey);
  addEventListener('resize', handleResize);
  enableMouseDrag();
}

/** 하던 판이나 새 판을 준비해 두고 인트로를 보여 준다. */
async function startWithIntro() {
  // 인트로가 끝나는 순간 게임 화면이 비치지 않게 어둠을 먼저 깔아 둔다.
  prepareGame(loadGame() ?? createGame(difficulty, day));
  await playIntro();
  preloadResultImages();
  await beginDay();
}

/** 페이지가 새 버전으로 바뀐 것이면 하던 판을 바로 잇고, 아니면 인트로부터 시작한다. */
function resumeOrStart(savedData) {
  const handedGame = unpackGame(savedData);
  if (!handedGame) {
    startWithIntro();
    return;
  }

  closeIntro();
  showGame(handedGame);
}

fillStaticTexts();
setSoundOn(isSoundOn);
connectButtons();
connectBoardAndCards();
connectPageInputs();

// claude.ai에서 페이지가 새 버전으로 바뀔 때 하던 판을 넘겨준다. 다른 곳에서는 그냥 시작한다.
const hotReload = window.claude?.hot;
hotReload?.snapshot?.(() => packGame(game));
if (hotReload?.ready) hotReload.ready(resumeOrStart);
else resumeOrStart(hotReload?.data);
