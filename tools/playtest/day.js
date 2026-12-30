// 역할: 봇의 선택을 실제 규칙 함수에 전달해 하루를 끝까지 진행하고 기록한다.
import { DAYLIGHT_TURNS } from '../../js/data/config.js';
import { findPickTargets, pickTarget, playCard, takeLoot, toggleCardLock } from '../../js/rules/cards.js';
import { createGame, endTurn, movePlayer } from '../../js/rules/game.js';
import { findKnownZombies } from '../../js/rules/zombies.js';
import { chooseAction, chooseCardsToKeep } from './bot.js';
import { createMind, rememberZombies, startMindTurn } from './judgment.js';
import { createView, findShownThreatIds, hearZombies } from './view.js';

// 끝나지 않는 판은 사람이라면 그만두므로 미완으로 센다.
const TURN_LIMIT = 120;
const ACTION_LIMIT_PER_TURN = 60;

/** 하루를 진행하고 마지막 게임 상태와 기록을 돌려준다. */
export function playDay({ difficulty, day, deck, extraZombieCount, persona }) {
  const game = createGame(difficulty, day, deck, extraZombieCount);
  const mind = createMind();
  const record = { turns: 0, bites: [], undoCount: 0, idleTurns: 0 };

  while (!game.result && record.turns < TURN_LIMIT) {
    startMindTurn(mind, hearZombies(game));
    playTurn(game, mind, persona, record);
  }
  return { game, record: { ...record, result: game.result ?? 'unfinished', supplies: game.supplies } };
}

/** 한 턴을 진행한다. */
function playTurn(game, mind, persona, record) {
  const startCell = game.playerCell;
  const startSupplies = game.supplies;

  for (let count = 0; count < ACTION_LIMIT_PER_TURN; count++) {
    const view = createView(game);
    rememberZombies(mind, view, persona);
    const action = chooseAction(view, mind, persona);
    if (action.kind === 'end') break;

    performAction(game, mind, persona, record, action);
    if (game.result) return;
  }

  if (game.playerCell === startCell && game.supplies === startSupplies) record.idleTurns++;
  finishTurn(game, mind, persona, record);
}

/** 고른 행동을 규칙에 전달한다. */
function performAction(game, mind, persona, record, action) {
  if (action.kind === 'take') takeLoot(game, action.cardId);
  if (action.kind === 'escape') game.result = 'escaped';
  if (action.kind === 'card') performCard(game, record, action);
  if (action.kind === 'move') performMove(game, mind, persona, record, action);
}

/** 카드를 쓰고 대상을 고른다. 몽둥이로 싸우다 물리면 기록한다. */
function performCard(game, record, { cardId, targetCell }) {
  const bitesBefore = game.bites;
  const targetType = game.zombies.find((zombie) => zombie.cell === targetCell)?.type;
  const usedCard = playCard(game, game.hand.indexOf(cardId));

  if (!usedCard && findPickTargets(game).length > 0) pickTarget(game, targetCell);
  if (game.bites > bitesBefore) recordBite(game, record, 'fight', targetType);
}

/** 한 칸 움직인다. 멈추려던 칸이 붉으면 실제 게임에서 취소할 수 있을 때만 되돌린다. */
function performMove(game, mind, persona, record, { cell, isLastStep }) {
  const { passages } = game;
  // 되돌릴 수 있는 것은 멈추려던 칸뿐이라 그때만 상태를 떠 둔다.
  const beforeText = isLastStep ? JSON.stringify({ ...game, passages: null }) : null;
  const knownBefore = findKnownZombies(game);
  const didMove = movePlayer(game, cell);
  if (!didMove) throw new Error(`봇이 갈 수 없는 칸을 골랐다: ${cell}`);
  if (!isLastStep || findShownThreatIds(game).length === 0 || Math.random() >= persona.undoChance) return;

  const gameBefore = JSON.parse(beforeText);
  const hasNewZombie = findKnownZombies(game).some((zombie) => !knownBefore.includes(zombie));
  if (hasNewZombie || hasNewOutcome(gameBefore, game)) return;

  Object.assign(game, gameBefore, { passages });
  mind.rejectedCells.add(cell);
  record.undoCount++;
}

/** main.js의 이동 취소 규칙과 같다. 새 정보를 얻은 이동은 취소할 수 없다. */
function hasNewOutcome(gameBefore, game) {
  const listNames = ['knownCells', 'triggeredSirens', 'trackedZombieIds'];
  const hasFootstep = !gameBefore.hasMadeNoise && game.hasMadeNoise;
  return hasFootstep || listNames.some((name) => game[name].length > gameBefore[name].length);
}

/** 카드를 보관하고 턴을 끝낸다. 물렸으면 화면에 예고가 있었는지도 남긴다. */
function finishTurn(game, mind, persona, record) {
  for (const cardId of chooseCardsToKeep(createView(game), mind, persona)) {
    toggleCardLock(game, game.hand.indexOf(cardId));
  }

  const hadWarning = findShownThreatIds(game).length > 0;
  const bitesBefore = game.bites;
  record.turns++;
  endTurn(game);
  if (game.bites === bitesBefore) return;

  const biter = game.zombies.find((zombie) => zombie.isStunned && zombie.cell === game.playerCell);
  recordBite(game, record, hadWarning ? 'warned' : 'unwarned', biter?.type);
}

/** 언제, 어떤 좀비에게, 어떻게 물렸는지 남긴다. */
function recordBite(game, record, cause, zombieType) {
  record.bites.push({
    cause,
    zombieType,
    turn: record.turns,
    isNight: record.turns > DAYLIGHT_TURNS,
    supplies: game.supplies,
  });
}
