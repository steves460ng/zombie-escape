// 역할: 난이도를 고르는 화면의 배경에 노을 진 폐허 도시와 불, 연기를 그린다.
import { CITY_FIRES, DUSK_IMAGES } from '../data/graphics.js';
import { createElement, getElement } from './element.js';
import { createImage } from './images.js';

const SMOKE_PUFFS = 7;
const SMOKE_SECONDS = 9;
const FLICKER_SECONDS = { shortest: 0.7, longest: 1.2 };

/** 먼 건물, 연기, 불, 가까운 건물 순서로 겹쳐 그린다. */
export function fillCity() {
  const farCity = createCityLayer('far-city', DUSK_IMAGES.farCity);
  const nearCity = createCityLayer('near-city', DUSK_IMAGES.nearCity);
  const smokes = CITY_FIRES.map(createSmoke);
  const flames = CITY_FIRES.map(createFlame);
  // 불과 연기는 건물 뒤에서 솟아야 지붕 위에 얹은 것처럼 보이지 않는다.
  getElement('difficulty-city').replaceChildren(farCity, ...smokes, ...flames, nearCity);
}

/** 화면 폭만큼 이어 붙인 건물 한 겹을 만든다. */
function createCityLayer(className, source) {
  const layer = createElement('div', `city-layer ${className}`);
  layer.style.backgroundImage = `url("${source}")`;
  return layer;
}

/** 불타는 건물 하나의 불꽃과 둘레의 불빛을 만든다. */
function createFlame(fire) {
  const flame = createElement('div', 'city-flame');
  placeFire(flame, fire);

  const image = createImage(DUSK_IMAGES.flame);
  const { shortest, longest } = FLICKER_SECONDS;
  image.style.animationDuration = `${shortest + Math.random() * (longest - shortest)}s`;
  flame.append(image);
  return flame;
}

/** 불에서 차례로 피어오르는 연기를 만든다. */
function createSmoke(fire) {
  const smoke = createElement('div', 'city-smoke');
  placeFire(smoke, fire);

  const firstDelay = Math.random() * SMOKE_SECONDS;
  const puffs = Array.from({ length: SMOKE_PUFFS }, (_, index) => {
    const puff = createElement('i');
    puff.style.animationDuration = `${SMOKE_SECONDS}s`;
    // 시작 시각을 과거로 잡아야 화면이 열리자마자 연기가 이어져 보인다.
    puff.style.animationDelay = `${-firstDelay - (index * SMOKE_SECONDS) / SMOKE_PUFFS}s`;
    return puff;
  });
  smoke.append(...puffs);
  return smoke;
}

/** 요소를 불이 난 자리에 불의 크기로 놓는다. */
function placeFire(element, { left, bottom, size }) {
  element.style.left = `calc(50% + ${left}vh)`;
  element.style.bottom = `${bottom}vh`;
  element.style.width = `${size}vh`;
  element.style.height = `${size}vh`;
}
