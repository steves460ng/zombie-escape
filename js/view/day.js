// 역할: 판을 시작할 때 며칠째인지 어둠 속에 보여 주고, 어둠을 걷어 게임을 드러낸다.
import { DAWN_MILLISECONDS, DAY_HOLD_MILLISECONDS } from '../data/graphics.js';
import { DAY_TITLE } from '../data/texts.js';
import { createElement, getElement } from './element.js';

const MARKS_PER_GROUP = 5;

/** 화면을 어둠으로 덮고 날짜와 버틴 날만큼의 금을 보여 준다. */
export function coverWithDay(day) {
  const screen = getElement('day-screen');
  screen.classList.remove('is-dawning');
  getElement('day-title').textContent = DAY_TITLE(day);
  getElement('day-marks').replaceChildren(...createMarkGroups(day));
  if (!screen.open) screen.showModal();
}

/** 잠시 날짜를 보여 준 뒤 주인공 둘레부터 어둠을 걷고, 다 걷힐 때까지 기다린다. */
export async function liftDarkness() {
  const screen = getElement('day-screen');
  // 그림을 기다리는 동안 뒤로 가기로 이미 닫았으면 닫힘을 기다리다 멈춘다.
  if (!screen.open) return;

  aimAtPlayer(screen);
  screen.classList.add('is-dawning');

  const closing = new Promise((resolve) => screen.addEventListener('close', resolve, { once: true }));
  const timer = setTimeout(() => screen.close(), DAY_HOLD_MILLISECONDS + DAWN_MILLISECONDS);
  await closing;
  // Esc로 먼저 닫았을 때 남은 타이머가 다음 날의 어둠까지 걷지 않게 한다.
  clearTimeout(timer);
}

/** 어둠이 걷히기 시작할 자리를 주인공이 서 있는 곳으로 정한다. */
function aimAtPlayer(screen) {
  const player = getElement('actor-player').getBoundingClientRect();
  screen.style.setProperty('--dawn-x', `${player.x + player.width / 2}px`);
  screen.style.setProperty('--dawn-y', `${player.y + player.height / 2}px`);
}

/** 버틴 날을 다섯씩 묶어 벽에 새긴 금으로 만든다. */
function createMarkGroups(day) {
  const groupCount = Math.ceil(day / MARKS_PER_GROUP);
  return Array.from({ length: groupCount }, (_, index) => {
    const markCount = Math.min(day - index * MARKS_PER_GROUP, MARKS_PER_GROUP);
    return createMarkGroup(markCount);
  });
}

/** 금 한 묶음을 만든다. 다섯 번째 금은 앞의 넷을 가로지르며, 모양은 day.css가 정한다. */
function createMarkGroup(markCount) {
  const group = createElement('div', 'mark-group');
  const marks = Array.from({ length: markCount }, () => createElement('i'));
  group.append(...marks);
  return group;
}
