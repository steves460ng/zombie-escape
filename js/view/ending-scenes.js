// 역할: 엔딩의 장면마다 어떤 그림을 어디에 놓는지 정한다. 색과 움직임은 css/ending.css에 있다.
// 자리와 크기는 412 x 751 화면을 기준으로 적는다. 뒤에 적은 그림이 앞에 보인다.
import { ENDING_IMAGES } from '../data/graphics.js';
import { createElement } from './element.js';
import { createImage } from './images.js';
import { createBox, createStyleUrl } from './story.js';

const FRAME_CENTER = 206;
const CROWD_ZOMBIES = ['normal', 'runner', 'normal', 'jumper'];
// 황금비만큼 건너뛰며 놓으면 무작위처럼 흩어지면서도 볼 때마다 같은 그림이 된다.
const SCATTER_STEP = 0.618;
// 넓은 화면에서도 옆이 비지 않을 만큼 좀비를 세우는 폭이다.
const CROWD_WIDTH = 1500;
// 헬기 창밖으로 보이는 좁은 자리에 좀비를 빽빽하게 세우는 폭이다.
const WINDOW_CROWD_WIDTH = 460;
const BUBBLE_COUNT = 16;
const SMOKE_PUFFS = 6;
// difficulty.css의 연기 움직임(city-smoke)과 같은 길이여야 연기가 고르게 이어진다.
const SMOKE_SECONDS = 9;

/** 엔딩의 장면을 보여 줄 순서대로 적는다. */
export const ENDING_SCENES = [
  { name: 'rescue', seconds: 5.5, createLayers: createRescueLayers },
  { name: 'flight', seconds: 5, createLayers: createFlightLayers },
  { name: 'hope', seconds: 4.5, createLayers: createHopeLayers },
  { name: 'ruin', seconds: 5.5, createLayers: createRuinLayers },
  { name: 'attack', seconds: 5, createLayers: createAttackLayers },
  { name: 'leap', seconds: 3.4, createLayers: createLeapLayers },
  { name: 'underwater', seconds: 3.6, createLayers: createUnderwaterLayers },
  { name: 'climb', seconds: 3.8, createLayers: createClimbLayers },
  { name: 'despair', seconds: 6, createLayers: createDespairLayers },
  { name: 'leaving', seconds: 5, createLayers: createLeavingLayers },
];

/** 1. 노을 진 옥상에서 헬기 불빛이 주인공을 비춘다. */
function createRescueLayers() {
  return [
    createFullLayer('dusk-sky'),
    createCity('far-skyline', ENDING_IMAGES.farCity),
    createFlame({ x: 40, y: 395, width: 60 }),
    createFlame({ x: 330, y: 380, width: 74 }),
    createCity('near-skyline', ENDING_IMAGES.nearCity),
    createFullLayer('rooftop'),
    createElement('div', 'spotlight'),
    createPicture('hero', ENDING_IMAGES.heroBack, { x: 141, y: 540, width: 130 }),
    createHelicopter({ x: 46, y: 110, width: 320 }),
    createFullLayer('vignette'),
  ];
}

/** 2. 헬기 창밖으로 불타는 도시가 멀어진다. */
function createFlightLayers() {
  const city = createBox('leaving-city', [
    createCity('far-skyline', ENDING_IMAGES.farCity),
    createFlame({ x: 70, y: 322, width: 70 }),
    createFlame({ x: 190, y: 312, width: 90 }),
    createFlame({ x: 320, y: 318, width: 64 }),
    createCity('near-skyline', ENDING_IMAGES.nearCity),
    createElement('div', 'city-ground'),
  ]);
  return createCabinLayers([createFullLayer('dusk-sky'), city], ENDING_IMAGES.heroBack);
}

/** 3. 어둠 속 멀리 마지막 쉘터의 따뜻한 불빛이 보인다. */
function createHopeLayers() {
  const shelter = createBox('shelter', [
    createElement('div', 'warm-glow'),
    createPicture('building', ENDING_IMAGES.shelter),
    createPicture('building', ENDING_IMAGES.shelterLights),
  ]);
  return createCabinLayers(
    [createFullLayer('night-sky'), createFullLayer('dark-ground'), shelter],
    ENDING_IMAGES.heroReach,
  );
}

/** 4. 같은 자리에서 가까이 보니 불빛은 불길이고 마당은 좀비로 가득하다. */
function createRuinLayers() {
  const shelter = createBox('shelter', [
    createElement('div', 'fire-glow'),
    createFlame({ x: 150, y: -22, width: 130 }),
    createFlame({ x: 252, y: -88, width: 160 }),
    createFlame({ x: 372, y: 14, width: 120 }),
    createPicture('building', ENDING_IMAGES.shelter),
    createFlame({ x: 20, y: 60, width: 80 }),
    createFlame({ x: 225, y: 70, width: 100 }),
    createFlame({ x: 380, y: 90, width: 90 }),
  ]);
  const crowds = [
    createCrowd({ count: 24, y: 396, depth: 14, width: 34, spread: WINDOW_CROWD_WIDTH }),
    createCrowd({ count: 18, y: 418, depth: 24, width: 50, spread: WINDOW_CROWD_WIDTH }),
    createCrowd({ count: 13, y: 448, depth: 30, width: 72, spread: WINDOW_CROWD_WIDTH }),
  ];
  return createCabinLayers(
    [createFullLayer('burning-sky'), createFullLayer('burning-ground'), shelter, ...crowds],
    ENDING_IMAGES.heroReach,
  );
}

/** 5. 좀비들이 매달려 헬기가 기울고 흔들린다. */
function createAttackLayers() {
  const helicopter = createBox('struggling', [
    createHangingZombie({ x: 172, y: 418, width: 92, swing: 0.7 }),
    createHangingZombie({ x: 248, y: 420, width: 84, swing: 0.9 }),
    createHangingZombie({ x: 312, y: 417, width: 94, swing: 0.6 }),
    createHelicopter({ x: -46, y: 240, width: 480 }),
    // 앞쪽 발판에 매달린 좀비는 헬기를 가려야 가까이 붙은 것처럼 보인다.
    createHangingZombie({ x: 210, y: 336, width: 98, swing: 0.8 }),
  ]);
  return [
    createFullLayer('burning-sky'),
    createElement('div', 'fire-glow'),
    helicopter,
    createCrowd({ count: 20, y: 610, depth: 30, width: 120 }),
    createCrowd({ count: 14, y: 660, depth: 40, width: 170 }),
    createFullLayer('vignette'),
  ];
}

/** 6. 주인공이 헬기에서 뛰어 호수에 풍덩 빠진다. */
function createLeapLayers() {
  const hero = createPicture('hero leaping-hero', ENDING_IMAGES.heroJump, { x: 170, y: 380, width: 100 });
  return [
    createFullLayer('burning-sky'),
    createHelicopter({ x: 20, y: 90, width: 280 }),
    createFullLayer('burning-lake'),
    // 물에 닿은 아래쪽은 보이지 않아야 하므로 물 위까지만 보이는 상자에 담는다.
    createBox('above-water', [hero]),
    createPicture('splash', ENDING_IMAGES.splash, { x: 146, y: 486, width: 210 }),
    createFullLayer('vignette'),
  ];
}

/** 7. 물속으로 가라앉다가 불빛이 비치는 수면으로 헤엄쳐 오른다. */
function createUnderwaterLayers() {
  const bubbles = Array.from({ length: BUBBLE_COUNT }, (_, index) => createBubble(index));
  return [
    createFullLayer('deep-water'),
    createPicture('hero swimmer', ENDING_IMAGES.heroJump, { x: 131, y: 330, width: 150 }),
    ...bubbles,
    createFullLayer('vignette'),
  ];
}

/** 8. 물가의 땅을 붙잡고 기어 올라온다. */
function createClimbLayers() {
  const place = { x: 121, y: 452, width: 170 };
  return [
    ...createFarShoreLayers(),
    // 몸은 땅 뒤에서 솟고 두 팔은 땅 위를 짚어야 기어오르는 것처럼 보인다.
    createPicture('hero climber', ENDING_IMAGES.heroClimb, place),
    createElement('div', 'hill'),
    createPicture('hero climber-arms', ENDING_IMAGES.heroClimbArms, { ...place, y: 536 }),
    createFullLayer('vignette'),
  ];
}

/** 9. 물가에 선 주인공이 호수 건너 무너진 쉘터와 추락한 헬기를 바라본다. */
function createDespairLayers() {
  const hero = createPicture('hero', ENDING_IMAGES.heroBack, { x: 151, y: 492, width: 110 });
  return [...createFarShoreLayers(), createElement('div', 'hill'), hero, createFullLayer('vignette')];
}

/** 10. 주인공이 돌아서서 어둠 속으로 걸어온다. */
function createLeavingLayers() {
  const picture = createPicture('hero', ENDING_IMAGES.heroFront);
  const walker = createBox('walker', [createElement('div', 'torch-glow'), picture]);
  placeLayer(walker, { x: 151, y: 492, width: 110 });
  const scenery = [...createFarShoreLayers(), createElement('div', 'hill')];
  return [
    createBox('full-frame', scenery),
    createFullLayer('vignette'),
    walker,
    createFullLayer('nightfall'),
  ];
}

/** 호수 건너 불타는 쉘터와 물에 처박힌 헬기를 만든다. */
function createFarShoreLayers() {
  const shelter = createBox('shelter', [
    createElement('div', 'fire-glow'),
    createFlame({ x: 160, y: -4, width: 110 }),
    createFlame({ x: 267, y: -62, width: 130 }),
    createPicture('building', ENDING_IMAGES.shelter),
    createFlame({ x: 390, y: 80, width: 80 }),
  ]);
  return [
    createFullLayer('cold-sky'),
    createSmoke({ x: 190, y: 290, width: 70 }),
    shelter,
    createFullLayer('cold-lake'),
    createElement('div', 'reflection'),
    createCrowd({ count: 90, y: 404, depth: 26, width: 17 }),
    createFlame({ x: 296, y: 408, width: 62 }),
    createPicture('wreck', ENDING_IMAGES.helicopter, { x: 236, y: 438, width: 160 }),
    createFlame({ x: 322, y: 446, width: 34 }),
  ];
}

/** 헬기 안에서 창밖을 보는 구도를 만든다. 창밖 풍경은 창틀 안에서만 보인다. */
function createCabinLayers(outsideLayers, heroSource) {
  return [
    createBox('outside full-frame', outsideLayers),
    createElement('div', 'cabin-window'),
    createPicture('hero passenger', heroSource, { x: 76, y: 420, width: 260 }),
    createFullLayer('cabin-shade'),
  ];
}

/** 화면 전체를 덮는 층을 만든다. */
function createFullLayer(className) {
  return createElement('div', `${className} full-view`);
}

/** 그림 한 장을 놓는다. 자리를 적지 않으면 담는 상자를 채운다. */
function createPicture(className, source, place) {
  const picture = createImage(source);
  picture.className = className;
  if (place) placeLayer(picture, place);
  return picture;
}

/** 요소의 자리와 폭을 CSS에 넘긴다. */
function placeLayer(element, { x, y, width }) {
  element.classList.add('placed');
  element.style.setProperty('--x', x);
  element.style.setProperty('--y', y);
  element.style.setProperty('--width', width);
}

/** 옆으로 이어 붙인 도시 한 겹을 만든다. */
function createCity(className, source) {
  const city = createElement('div', `skyline ${className}`);
  city.style.backgroundImage = createStyleUrl(source);
  return city;
}

/** 일렁이는 불꽃을 만든다. */
function createFlame(place) {
  const flame = createPicture('flame', ENDING_IMAGES.flame, place);
  // 자리마다 시작점을 달리해 모두 한 박자로 일렁이지 않게 한다.
  flame.style.animationDelay = `${-(place.x % 10) / 10}s`;
  return flame;
}

/** 불에서 차례로 피어오르는 연기를 만든다. */
function createSmoke(place) {
  const puffs = Array.from({ length: SMOKE_PUFFS }, (_, index) => {
    const puff = createElement('i');
    // 시작 시각을 과거로 잡아야 장면이 열리자마자 연기가 이어져 보인다.
    puff.style.animationDelay = `${(-index * SMOKE_SECONDS) / SMOKE_PUFFS}s`;
    return puff;
  });
  const smoke = createBox('city-smoke', puffs);
  placeLayer(smoke, place);
  return smoke;
}

/** 물속에서 올라가는 공기 방울을 만든다. */
function createBubble(index) {
  const scatter = (index * SCATTER_STEP) % 1;
  const bubble = createElement('i', 'bubble');
  placeLayer(bubble, { x: 140 + scatter * 130, y: 360 + (index % 5) * 30, width: 4 + (index % 4) * 3 });
  bubble.style.animationDelay = `${scatter * 1.4}s`;
  return bubble;
}

/** 날개가 도는 헬기를 만든다. */
function createHelicopter(place) {
  const helicopter = createBox('helicopter', [
    createElement('div', 'rotor'),
    createElement('div', 'tail-rotor'),
    createPicture('', ENDING_IMAGES.helicopter),
  ]);
  placeLayer(helicopter, place);
  return helicopter;
}

/** 발판에 매달려 흔들리는 좀비를 만든다. swing은 한 번 흔들리는 데 걸리는 초다. */
function createHangingZombie({ swing, ...place }) {
  const zombie = createPicture('hanging-zombie', ENDING_IMAGES.hangingZombie, place);
  zombie.style.animationDuration = `${swing}s`;
  return zombie;
}

/** 옆으로 길게 늘어선 좀비 떼를 만든다. depth는 앞뒤로 흩어지는 정도, spread는 떼 전체의 폭이다. */
function createCrowd({ count, y, depth, width, spread = CROWD_WIDTH }) {
  const zombies = Array.from({ length: count }, (_, index) => {
    const type = CROWD_ZOMBIES[index % CROWD_ZOMBIES.length];
    const scatter = (index * SCATTER_STEP) % 1;
    const x = FRAME_CENTER + ((index + scatter) / count - 0.5) * spread;

    const zombie = createPicture('crowd-member', ENDING_IMAGES[type], { x, y: y + scatter * depth, width });
    zombie.style.animationDelay = `${-scatter * 2}s`;
    return zombie;
  });
  return createBox('crowd full-frame', zombies);
}
