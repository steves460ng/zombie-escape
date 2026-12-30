// 역할: 게임을 시작하고, 누름과 키 입력을 규칙과 화면에 이어 준다.
import { closeIntro, playIntro } from '../intro/intro.js';
import { FIRST_DAY, SUPPLY_GOAL } from './data/config.js';
import { MESSAGES, ZOMBIE_TEXTS } from './data/texts.js';
import { isMoveCardEarly, pickTarget, playCard, takeLoot, toggleCardLock } from './rules/cards.js';
import { escapeNow, gainAllItems } from './rules/cheats.js';
import { addToDeck, createPack, createStartingDeck, isPackFull, removeFromDeck } from './rules/deck.js';
import {
  canMoveTo,
  createGame,
  endTurn,
  findNextDay,
  hasReachedEnding,
  hasZombieGrowth,
  isShortAtExit,
  movePlayer,
} from './rules/game.js';
import { DOWN, findOffsetCell, LEFT, NO_CELL, RIGHT, UP } from './rules/grid.js';
import { findKnownZombies, findVisibleZombies } from './rules/zombies.js';
import {
  clearSavedGame,
  loadDay,
  loadDeck,
  loadDifficulty,
  loadEndingPending,
  loadExtraZombieCount,
  loadGame,
  loadPack,
  packGame,
  saveDay,
  saveDeck,
  saveDifficulty,
  saveEndingPending,
  saveExtraZombieCount,
  saveGame,
  savePack,
  unpackGame,
} from './storage.js';
import { connectAudio } from './view/audio.js';
import { enableMouseDrag, renderBoard, scrollToPlayer } from './view/board.js';
import { connectAppNotice } from './view/app-notice.js';
import { connectCardTooltip } from './view/card-tooltip.js';
import { coverWithDay, liftDarkness } from './view/day.js';
import { askDifficulty } from './view/difficulty.js';
import {
  askEarlyMove,
  openDeck,
  openSettings,
  renderEventDialog,
  renderRestartButton,
  renderSoundOptions,
} from './view/dialogs.js';
import { playAttack } from './view/effects.js';
import { fillStaticTexts, getElement, hasReducedMotion } from './view/element.js';
import { playEnding } from './view/ending.js';
import { loadEndingImages, loadInfectionImages } from './view/images.js';
import { playInfection } from './view/infection.js';
import { changeMusicVolume, loadMusic, playMusic, refreshMusic, toggleMusic } from './view/music.js';
import { openPackPage, renderPackPage, shakePackCount } from './view/pack.js';
import { enterFullscreen } from './view/fullscreen.js';
import { showLoading } from './view/loading.js';
import { renderPanel } from './view/panel.js';
import { shareGame } from './view/share.js';
import {
  changeEffectsVolume,
  loadSoundEffects,
  playCardSound,
  playPlayerStep,
  playSampleEffect,
  playSiren,
  toggleEffects,
} from './view/sound-effects.js';
import {
  playDodge,
  playFootstep,
  playZombieSounds,
  showAttackResult,
  showGainedItem,
  showShortage,
  showStartled,
} from './view/sounds.js';
import { buildStage, playAppearance } from './view/stage.js';
import { buildStatus, renderStatus, showTimeNote } from './view/status.js';

const DIRECTION_KEYS = { ArrowRight: RIGHT, ArrowDown: DOWN, ArrowLeft: LEFT, ArrowUp: UP };
const END_TURN_KEY = 'KeyT';
// 설정의 시네마틱에서 다시 볼 수 있는 장면이다.
const CINEMATICS = { intro: playIntro, infection: playInfection, ending: playEnding };
// 설정의 치트모드에서 고를 수 있는 일이다.
const CHEATS = { escape: escapeNow, items: gainAllItems };

let game;
let difficulty = loadDifficulty();
let day = loadDay();
let deck = loadDeck();
let extraZombieCount = loadExtraZombieCount();
// 탈출한 뒤 다음 날로 가기 전까지만 있다.
let pack = loadPack();
// 엔딩을 보기 전에 앱을 껐다 켜도 이어서 보여 준다.
let isEndingPending = loadEndingPending();
let undoText = null;
let followedCell = null;
let boardWidth = 0;

/** 첫날이면 난이도부터 묻는다. 오늘의 새 지도를 어둠 속에 준비하고, 좀비가 늘었으면 감염 장면을 보여 준 뒤 어둠을 걷는다. */
async function startNewGame(hasNewZombie = false) {
  if (day === FIRST_DAY) await prepareFirstDay();
  else prepareGame(createTodayGame());
  // 장면이 끝났을 때 지도가 비치지 않게 날짜 화면 위에 겹쳐 보여 준다.
  if (hasNewZombie) await playInfection();
  await beginDay();
}

/** 깔아 둔 첫날의 어둠 위에 엔딩을 보여 주고, 끝나면 하던 난이도 그대로 첫날을 시작한다. */
async function playPendingEnding() {
  await playEnding();
  changeEndingPending(false);
  await beginDay();
}

/** 엔딩을 볼 차례인지 바꾸고 저장한다. */
function changeEndingPending(isPending) {
  isEndingPending = isPending;
  saveEndingPending(isPending);
}

/** 난이도를 고르게 하고, 그 난이도에 맞는 첫날의 판을 준비한다. */
async function prepareFirstDay() {
  // 고르기 전에 앱을 꺼도 다시 물을 수 있게, 고른 뒤에 만든 판만 저장에 남긴다.
  clearSavedGame();
  difficulty = await askDifficulty(difficulty);
  saveDifficulty(difficulty);
  // 지난 판이 비치지 않게 날짜 화면으로 덮은 뒤에 닫는다.
  prepareGame(createTodayGame());
  getElement('difficulty-page').close();
}

/** 지금 난이도, 날짜, 덱, 좀비 수로 오늘의 새 판을 만든다. */
function createTodayGame() {
  return createGame(difficulty, day, deck, extraZombieCount);
}

/** 판을 그리고 어둠으로 덮어 둔다. */
function prepareGame(nextGame) {
  showGame(nextGame);
  coverWithDay(game.day);
}

/** 어둠을 걷는다. 첫 턴의 말풍선은 화면이 다 보인 뒤에 띄운다. */
async function beginDay() {
  playMusic('game');
  await liftDarkness();
  playZombieSounds(game);
}

/** 주어진 상태의 판을 처음부터 그린다. */
function showGame(nextGame) {
  game = nextGame;
  undoText = null;
  followedCell = null;
  boardWidth = getElement('board').clientWidth;
  buildStage(game);
  render();
}

/** 화면 전체를 현재 상태로 맞춘다. */
function render() {
  if (game.result) recordDay();
  saveGame(game);
  renderBoard(game);
  renderPanel(game, undoText !== null);
  renderStatus(game);
  renderEventDialog(game);
  followPlayer();
}

/** 다음 판의 날짜, 덱, 좀비 수를 저장한다. 결과 창에서 앱을 껐다 켜도 결과를 되돌릴 수 없게 바로 한다. */
function recordDay() {
  const nextDay = findNextDay(game);
  if (nextDay === FIRST_DAY) {
    if (hasReachedEnding(game)) reachEnding();
    resetProgress();
    return;
  }
  // 결과 창이 열린 채 화면을 다시 그려도 좀비가 늘어날 기회는 하루에 한 번이어야 한다.
  if (day === nextDay) return;

  day = nextDay;
  saveDay(day);
  const hasNewZombie = hasZombieGrowth(game);
  // 덱을 정리하다 껐다 켜도 감염 장면이 나오도록 덱과 함께 저장한다.
  changePack({ ...createPack(game, deck), hasNewZombie });
  if (!hasNewZombie) return;

  changeExtraZombieCount(extraZombieCount + 1);
  // 덱을 정리하는 동안 미리 받아 두면 장면이 기다림 없이 시작된다.
  loadInfectionImages();
  loadMusic('infection');
}

/** 엔딩을 볼 차례라고 남기고, 결과 창을 보는 동안 그림과 음악을 미리 받는다. */
function reachEnding() {
  changeEndingPending(true);
  loadEndingImages();
  loadMusic('ending');
}

/** 그동안 늘어난 좀비 수를 바꾸고 저장한다. */
function changeExtraZombieCount(count) {
  extraZombieCount = count;
  saveExtraZombieCount(count);
}

/** 날짜, 덱, 좀비 수를 첫날로 되돌린다. */
function resetProgress() {
  day = FIRST_DAY;
  saveDay(day);
  changeExtraZombieCount(0);
  deck = createStartingDeck();
  saveDeck(deck);
  changePack(null);
}

/** 정리하던 덱을 바꾸고, 앱을 껐다 켜도 이어 하도록 저장한다. */
function changePack(nextPack) {
  pack = nextPack;
  savePack(pack);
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
  const seenZombies = findKnownZombies(game);

  if (!movePlayer(game, cell)) {
    game.message = game.movePoints < 1 ? MESSAGES.noMoves : MESSAGES.unreachable;
    return;
  }

  const gameBefore = JSON.parse(beforeText);
  const hasFootstep = !gameBefore.hasMadeNoise && game.hasMadeNoise;
  playPlayerStep(hasFootstep);
  if (hasFootstep) playFootstep(game);
  if (game.triggeredSirens.length > gameBefore.triggeredSirens.length) playSiren();
  if (isShortAtExit(game)) tellShortage();

  const hasNewZombie = findKnownZombies(game).some((zombie) => !seenZombies.includes(zombie));
  undoText = hasNewZombie || hasFootstep || hasNewOutcome(gameBefore) ? null : beforeText;
}

/** 이동으로 새 정보를 얻었거나 추격 판정이 났는지 확인한다. 취소하면 공짜 정찰이나 다시 뽑기가 된다. */
function hasNewOutcome(gameBefore) {
  const listNames = ['knownCells', 'triggeredSirens', 'trackedZombieIds'];
  return listNames.some((name) => game[name].length > gameBefore[name].length);
}

/** 출구에 왔지만 물자가 모자라다고 알린다. */
function tellShortage() {
  showShortage(game);
  game.message ||= MESSAGES.missingSupplies(SUPPLY_GOAL - game.supplies);
}

/** 누른 카드를 쓴다. 걸음이 남았으면 이동 카드를 헛되이 쓰지 않게 먼저 묻는다. */
function handleCard(handIndex) {
  if (isMoveCardEarly(game, handIndex)) askEarlyMove(game, handIndex);
  else changeCards(playCard, handIndex);
}

/** 물어본 이동 카드를 쓴다. */
function handleMoveConfirm() {
  const dialog = getElement('move-dialog');
  dialog.close();
  changeCards(playCard, Number(dialog.dataset.handIndex));
}

/** 카드에 관한 규칙을 실행하고 화면을 고친다. 대상은 손패의 자리이거나 고른 칸이다. */
function changeCards(action, target) {
  const usedCard = action(game, target);
  // 쓸 수 없는 카드를 눌렀거나 대상을 고르는 중이면 바뀐 것이 없으므로 이동을 취소할 수 있게 둔다.
  if (usedCard) undoText = null;
  render();
  if (usedCard) playCardSound(usedCard.cardId);
  if (!usedCard?.killedZombie) return;

  playAttack(usedCard.cardId, game.playerCell, usedCard.killedZombie);
  showAttackResult(game, usedCard);
}

/** 카드를 잠그거나 푼다. 이동을 취소하면 잠금까지 되돌아가므로 취소할 수 없게 한다. */
function handleLock(handIndex) {
  toggleCardLock(game, handIndex);
  undoText = null;
  render();
}

/** 첫날부터 다시 시작한다. 버틴 날짜가 사라지므로 두 번 눌러야 한다. */
function handleRestart({ currentTarget }) {
  if (!currentTarget.classList.contains('confirming')) {
    renderRestartButton(true);
    return;
  }

  resetProgress();
  getElement('settings-page').close();
  startNewGame();
}

/** 설정에서 고른 장면을 보여 주고 설정으로 돌아온다. 하던 판과 진행은 건드리지 않는다. */
async function handleCinematic({ target }) {
  const button = target.closest('[data-cinematic]');
  if (!button) return;

  await CINEMATICS[button.dataset.cinematic]();
  playMusic('game');
}

/** 치트모드에서 고른 일을 하던 판에 적용하고, 바뀐 것이 보이게 설정을 닫는다. */
function handleCheat({ target }) {
  const button = target.closest('[data-cheat]');
  if (!button) return;

  CHEATS[button.dataset.cheat](game);
  undoText = null;
  getElement('settings-page').close();
  render();
}

/** 턴을 끝내고 화면을 고친다. */
function handleEndTurn() {
  const expectedZombies = findKnownZombies(game);
  const seenZombies = findVisibleZombies(game);
  const cellsBefore = new Map(game.zombies.map((zombie) => [zombie.id, zombie.cell]));
  const hasDodged = endTurn(game);
  undoText = null;
  render();

  playZombieSounds(game, findSeenMovingZombies(seenZombies, cellsBefore));
  if (game.ringing) playSiren();
  revealNewZombies(expectedZombies);
  if (hasDodged) playDodge(game);
}

/** 움직이는 모습이 보인 좀비를 찾는다. 안 보이는 좀비의 움직임까지 들려주면 위치가 새어 나간다. */
function findSeenMovingZombies(seenZombies, cellsBefore) {
  const seenIds = new Set([...seenZombies, ...findVisibleZombies(game)].map((zombie) => zombie.id));
  return game.zombies.filter(({ id, cell }) => {
    const hasMoved = cellsBefore.has(id) && cellsBefore.get(id) !== cell;
    return hasMoved && seenIds.has(id);
  });
}

/** 쫓아오는 줄도 모르던 좀비가 어둠 속에서 나타나는 모습을 보여 준다. */
function revealNewZombies(expectedZombies) {
  const newZombies = findVisibleZombies(game).filter((zombie) => !expectedZombies.includes(zombie));
  if (newZombies.length === 0) return;

  for (const zombie of newZombies) playAppearance(zombie);
  showStartled(game);
}

/** 직전 이동을 되돌린다. */
function handleUndo() {
  if (undoText === null) return;
  game = JSON.parse(undoText);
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
    startNext();
    return;
  }

  const chosenCardId = button.dataset.lootCard;
  const gainedCardId = takeLoot(game, chosenCardId);
  render();
  if (gainedCardId !== chosenCardId) showGainedItem(game, gainedCardId);
}

/** 결과 창 다음에 엔딩, 덱 정리, 새 판 중 알맞은 것을 연다. */
function startNext() {
  if (isEndingPending) {
    // 난이도를 다시 물으면 마지막 장면과 첫날이 이어지지 않으므로 바로 첫날의 판을 만든다.
    prepareGame(createTodayGame());
    playPendingEnding();
    return;
  }

  if (pack) openPackPage(pack);
  else startNewGame();
}

/** 덱 정리 페이지에서 누른 카드를 반대쪽으로 옮긴다. */
function handlePackCard({ target }) {
  const card = target.closest('.card');
  if (!card) return;

  const { deckIndex, spareIndex } = card.dataset;
  const isInDeck = deckIndex !== undefined;
  const hasMoved = isInDeck ? removeFromDeck(pack, Number(deckIndex)) : addToDeck(pack, Number(spareIndex));
  if (!hasMoved) {
    if (!isInDeck) shakePackCount();
    return;
  }

  savePack(pack);
  renderPackPage(pack);
}

/** 정리한 덱으로 다음 날을 시작한다. */
function handleNextDay() {
  if (!pack || !isPackFull(pack)) return;

  const { hasNewZombie } = pack;
  deck = pack.deck.map((card) => card.cardId);
  saveDeck(deck);
  changePack(null);
  // 지난 판이 비치지 않게 다음 날의 어둠을 먼저 깔고 닫는다.
  startNewGame(hasNewZombie);
  getElement('pack-page').close();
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
  if (game.hand[handIndex]) handleCard(handIndex);
  if (event.code === END_TURN_KEY) handleEndTurn();
}

/** 늘 화면에 있는 버튼을 연결한다. */
function connectButtons() {
  const buttonActions = {
    'end-turn': handleEndTurn,
    undo: handleUndo,
    escape: handleEscape,
    'confirm-move': handleMoveConfirm,
    'cancel-move': () => getElement('move-dialog').close(),
    'share-game': shareGame,
    'restart-game': handleRestart,
    'start-next-day': handleNextDay,
    'open-settings': openSettings,
    'close-settings': () => getElement('settings-page').close(),
    'open-deck': () => openDeck(game),
    'close-deck': () => getElement('deck-dialog').close(),
    sky: showTimeNote,
    'find-player': () => scrollToPlayer(game, findScrollBehavior()),
  };

  for (const [id, action] of Object.entries(buttonActions)) {
    getElement(id).addEventListener('click', action);
  }
}

/** 설정의 소리 켜고 끄기와 크기 막대를 연결한다. */
function connectSoundOptions() {
  getElement('toggle-music').addEventListener('change', () => {
    toggleMusic();
    renderSoundOptions();
  });
  getElement('toggle-effects').addEventListener('change', () => {
    toggleEffects();
    renderSoundOptions();
  });
  getElement('music-volume').addEventListener('input', ({ target }) =>
    changeMusicVolume(target.valueAsNumber),
  );
  getElement('effects-volume').addEventListener('input', ({ target }) => {
    changeEffectsVolume(target.valueAsNumber);
    playSampleEffect();
  });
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

    const lock = target.closest('[data-lock-index]');
    if (lock) handleLock(Number(lock.dataset.lockIndex));
  });
  getElement('event-choices').addEventListener('click', handleEventChoice);
  getElement('pack-page').addEventListener('click', handlePackCard);
  connectCardTooltip();
  getElement('cinematics').addEventListener('click', handleCinematic);
  getElement('cheats').addEventListener('click', handleCheat);
}

/** 키보드, 창 크기, 끌기 입력을 연결한다. */
function connectPageInputs() {
  // 고르지 않고 창만 닫으면 게임이 멈추므로 Esc를 막는다.
  for (const id of ['event-dialog', 'pack-page', 'loading-screen', 'difficulty-page']) {
    getElement(id).addEventListener('cancel', (event) => event.preventDefault());
  }
  // 연달아 누르면 브라우저가 막아도 닫으므로, 고를 것이 남아 있으면 다시 연다.
  getElement('event-dialog').addEventListener('close', () => renderEventDialog(game));
  getElement('pack-page').addEventListener('close', () => {
    if (pack) openPackPage(pack);
  });
  // 다른 앱에 다녀오면 전체화면이 풀리므로, 돌아와서 어디든 누르면 다시 넓힌다.
  document.addEventListener('click', enterFullscreen);
  document.addEventListener('keydown', handleKey);
  addEventListener('resize', handleResize);
  enableMouseDrag();
}

/** 하던 판이나 새 판을 준비해 두고 인트로를 보여 준다. */
async function startWithIntro() {
  if (pack) {
    showGame(createTodayGame());
    openPackPage(pack);
    await playIntroWhileLoading();
    playMusic('game');
    return;
  }

  if (isEndingPending) {
    prepareGame(loadGame() ?? createTodayGame());
    await playIntroWhileLoading();
    await playPendingEnding();
    return;
  }

  // 인트로가 끝나는 순간 게임 화면이 비치지 않게 난이도 화면이나 어둠을 먼저 깔아 둔다.
  const savedGame = loadGame();
  if (!savedGame && day === FIRST_DAY) {
    showGame(createTodayGame());
    const preparing = prepareFirstDay();
    await playIntroWhileLoading();
    playMusic('game');
    await preparing;
  } else {
    prepareGame(savedGame ?? createTodayGame());
    await playIntroWhileLoading();
  }
  await beginDay();
}

/** 인트로를 보여 주는 동안 그림을 받는다. 인트로가 먼저 끝나면 뒤에 있던 로딩 화면이 드러난다. */
async function playIntroWhileLoading() {
  const loading = showLoading();
  loadMusic(isEndingPending ? 'ending' : 'game');
  await playIntro();
  await loading;
}

/** 페이지가 새 버전으로 바뀐 것이면 하던 판을 바로 잇고, 아니면 인트로부터 시작한다. */
function resumeOrStart(savedData) {
  const handedGame = unpackGame(savedData);
  if (!handedGame || pack || isEndingPending) {
    startWithIntro();
    return;
  }

  closeIntro();
  showGame(handedGame);
  playMusic('game');
  showLoading();
}

fillStaticTexts();
buildStatus();
connectButtons();
connectSoundOptions();
connectBoardAndCards();
connectPageInputs();
connectAudio(refreshMusic);
connectAppNotice();
loadSoundEffects();

// claude.ai에서 페이지가 새 버전으로 바뀔 때 하던 판을 넘겨준다. 다른 곳에서는 그냥 시작한다.
const hotReload = window.claude?.hot;
hotReload?.snapshot?.(() => packGame(game));
if (hotReload?.ready) hotReload.ready(resumeOrStart);
else resumeOrStart(hotReload?.data);
