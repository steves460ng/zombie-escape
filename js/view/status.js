// 역할: 하늘로 보여 주는 시간, 모은 물자, 남은 하트를 그린다.
import { BITE_LIMIT, DAYLIGHT_TURNS, SUPPLY_GOAL } from '../data/config.js';
import {
  DAYTIME_COLORS,
  NIGHT_COLORS,
  NIGHT_SHADOWS,
  SKY_MILLISECONDS,
  SKY_NOTE_MILLISECONDS,
  SPRITES,
  STATUS_IMAGES,
  SUN_PATH,
} from '../data/graphics.js';
import { STATUS_TEXTS } from '../data/texts.js';
import { countTurnsToNightSpawn, measureNightThreat } from '../rules/game.js';
import { createElement, getElement } from './element.js';
import { createImage } from './images.js';

let noteTimer = null;

/** 하늘과 상자 자리를 처음 한 번 만든다. 다시 만들지 않아야 움직임이 부드럽게 이어진다. */
export function buildStatus() {
  document.documentElement.style.setProperty('--sky-duration', `${SKY_MILLISECONDS}ms`);

  const shadows = NIGHT_SHADOWS.map(({ spriteName, left }) => {
    const shadow = createLayer('shadow', SPRITES[spriteName].source);
    shadow.style.left = `${left}%`;
    return shadow;
  });
  getElement('sky').replaceChildren(
    createLayer('stars', STATUS_IMAGES.stars),
    createLayer('sun-path', STATUS_IMAGES.sunPath),
    createElement('span', 'sun'),
    createElement('span', 'moon'),
    createLayer('skyline', STATUS_IMAGES.skyline),
    ...shadows,
    createElement('span', 'note'),
  );

  const crates = Array.from({ length: SUPPLY_GOAL }, () => createImage(SPRITES.supply.source));
  getElement('supplies').replaceChildren(...crates);
}

/** 하늘에 놓을 그림 한 장을 만든다. */
function createLayer(className, source) {
  const image = createImage(source);
  image.className = className;
  return image;
}

/** 시간, 물자, 하트를 현재 상태로 맞춘다. */
export function renderStatus(game) {
  renderSky(game);
  renderSupplies(game);
  renderHearts(game);

  const supplyText = `${STATUS_TEXTS.supplies} ${STATUS_TEXTS.progress(game.supplies, SUPPLY_GOAL)}`;
  const biteText = `${STATUS_TEXTS.bites} ${STATUS_TEXTS.progress(game.bites, BITE_LIMIT)}`;
  getElement('status-text').textContent = `${describeTime(game)}, ${supplyText}, ${biteText}`;
}

/** 해나 달의 위치와 하늘, 지도의 빛깔을 정한다. */
function renderSky(game) {
  const isNight = game.turnsLeft === 0;
  const dayProgress = 1 - game.turnsLeft / DAYLIGHT_TURNS;
  const colors = isNight ? NIGHT_COLORS : mixDaytimeColors(dayProgress);

  const sky = getElement('sky');
  sky.classList.toggle('night', isNight);
  sky.ariaLabel = describeTime(game);
  sky.querySelector('.note').textContent = describeTime(game);
  sky.style.setProperty('--sky-top', colors.top);
  sky.style.setProperty('--sky-bottom', colors.bottom);
  sky.style.setProperty('--sun-color', colors.sun);
  sky.style.setProperty('--threat', isNight ? measureNightThreat(game) : 0);
  placeSun(sky, dayProgress);
  getElement('daylight').style.setProperty('--map-tint', colors.map);
}

/** 남은 턴을 글로 바꾼다. */
function describeTime(game) {
  if (game.turnsLeft > 0) return `${STATUS_TEXTS.turns} ${STATUS_TEXTS.turnCount(game.turnsLeft)}`;
  return `${STATUS_TEXTS.nightSpawn} ${STATUS_TEXTS.turnCount(countTurnsToNightSpawn(game))}`;
}

/** 지금 시간의 앞뒤 빛깔을 섞는다. */
function mixDaytimeColors(dayProgress) {
  const nextIndex = Math.max(
    1,
    DAYTIME_COLORS.findIndex((colors) => colors.progress >= dayProgress),
  );
  const previous = DAYTIME_COLORS[nextIndex - 1];
  const next = DAYTIME_COLORS[nextIndex];
  const nextShare = (dayProgress - previous.progress) / (next.progress - previous.progress);

  const mixColor = (name) => `color-mix(in srgb, ${next[name]} ${nextShare * 100}%, ${previous[name]})`;
  return { top: mixColor('top'), bottom: mixColor('bottom'), sun: mixColor('sun'), map: mixColor('map') };
}

/** 해를 점선 위에서 지난 시간만큼 옮긴다. */
function placeSun(sky, dayProgress) {
  const { left, right, bottom, height } = SUN_PATH;
  // 아침과 저녁에 0, 한낮에 1이 되는 포물선이라 점선과 정확히 겹친다.
  const heightShare = 4 * dayProgress * (1 - dayProgress);
  sky.style.setProperty('--sun-left', `${left + (right - left) * dayProgress}%`);
  sky.style.setProperty('--sun-top', `${bottom - height * heightShare}%`);
}

/** 모은 만큼 상자를 채운다. */
function renderSupplies(game) {
  [...getElement('supplies').children].forEach((crate, index) => {
    crate.classList.toggle('missing', index >= game.supplies);
  });
}

/** 물린 만큼 오른쪽부터 하트를 깨뜨린다. */
function renderHearts(game) {
  const remainingCount = BITE_LIMIT - game.bites;
  const hearts = Array.from({ length: BITE_LIMIT }, (_, index) => {
    const isWhole = index < remainingCount;
    const heart = createImage(isWhole ? STATUS_IMAGES.heart : STATUS_IMAGES.bittenHeart);
    heart.classList.toggle('last', isWhole && remainingCount === 1);
    return heart;
  });
  getElement('hearts').replaceChildren(...hearts);
}

/** 하늘을 누르면 정확한 남은 턴을 잠깐 보여 준다. */
export function showTimeNote() {
  const sky = getElement('sky');
  sky.classList.add('showing-note');
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => sky.classList.remove('showing-note'), SKY_NOTE_MILLISECONDS);
}
