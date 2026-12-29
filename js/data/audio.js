// 역할: 효과음이 어떤 소리로 이루어지는지 모아 둔다. 소리 교체와 조절은 이 파일에서만 한다.
//
// 효과음 하나는 겹쳐 울리는 소리 몇 개의 목록이다.
// - wave: 소리의 모양. noise는 바람이나 긁는 소리, 나머지는 음이 있는 소리다.
// - start, length: 시작할 때와 이어지는 시간(초)
// - pitches: 높낮이(Hz). 여러 개를 적으면 차례로 미끄러지듯 바뀐다.
// - volume: 크기(0~1)
// - isSteady: true면 끝날 무렵까지 고르게 이어지고, 없으면 바로 잦아든다.

/** 모든 효과음에 똑같이 곱하는 크기다. */
export const MASTER_VOLUME = 0.6;

/** 카드를 썼을 때 나는 소리다. */
export const CARD_SOUNDS = {
  walk: [
    { wave: 'noise', start: 0, length: 0.09, pitches: [900, 500], volume: 0.5 },
    { wave: 'triangle', start: 0, length: 0.08, pitches: [150, 90], volume: 0.4 },
  ],
  run: [
    { wave: 'noise', start: 0, length: 0.08, pitches: [900, 500], volume: 0.7 },
    { wave: 'noise', start: 0.16, length: 0.08, pitches: [1000, 550], volume: 0.7 },
  ],
  sprint: [
    { wave: 'noise', start: 0, length: 0.07, pitches: [900, 500], volume: 0.8 },
    { wave: 'noise', start: 0.11, length: 0.07, pitches: [1000, 550], volume: 0.8 },
    { wave: 'noise', start: 0.22, length: 0.07, pitches: [1100, 600], volume: 0.8 },
    { wave: 'noise', start: 0, length: 0.4, pitches: [500, 1600], volume: 0.3 },
  ],
  // 뚜껑이 삐걱거리며 열리고 안을 뒤적인다.
  search: [
    { wave: 'sawtooth', start: 0, length: 0.24, pitches: [130, 210, 160], volume: 0.14, isSteady: true },
    { wave: 'noise', start: 0.22, length: 0.1, pitches: [1800, 1200], volume: 0.4 },
    { wave: 'noise', start: 0.36, length: 0.12, pitches: [1300, 2000], volume: 0.4 },
  ],
  // 숨을 들이쉬고 멈춘다.
  hide: [{ wave: 'noise', start: 0, length: 0.45, pitches: [500, 1500, 700], volume: 0.2, isSteady: true }],
  // 휘두른 뒤 맞는 순간은 graphics.js의 공격 움직임과 맞춰 둔다.
  fight: [
    { wave: 'noise', start: 0.08, length: 0.2, pitches: [400, 1700], volume: 0.45 },
    { wave: 'triangle', start: 0.27, length: 0.2, pitches: [170, 50], volume: 1 },
    { wave: 'noise', start: 0.27, length: 0.12, pitches: [700, 300], volume: 0.9 },
  ],
  stone: [
    { wave: 'noise', start: 0, length: 0.2, pitches: [600, 1500], volume: 0.35 },
    { wave: 'square', start: 0.24, length: 0.06, pitches: [1500, 900], volume: 0.16 },
  ],
  crowbar: [
    { wave: 'noise', start: 0.08, length: 0.2, pitches: [500, 2000], volume: 0.4 },
    { wave: 'triangle', start: 0.27, length: 0.15, pitches: [190, 60], volume: 0.9 },
    { wave: 'triangle', start: 0.27, length: 0.4, pitches: [1240, 1200], volume: 0.25 },
  ],
  // 붕대를 찢어 감는다.
  bandage: [
    { wave: 'noise', start: 0, length: 0.22, pitches: [2200, 3600], volume: 0.4 },
    { wave: 'noise', start: 0.28, length: 0.14, pitches: [1200, 800], volume: 0.3 },
  ],
  flashlight: [
    { wave: 'square', start: 0, length: 0.02, pitches: [2100, 1500], volume: 0.25 },
    { wave: 'square', start: 0.07, length: 0.02, pitches: [1300, 900], volume: 0.25 },
  ],
};

/** 한 칸 걸을 때 나는 소리다. loud는 소음을 낸 턴의 걸음이다. */
export const PLAYER_STEP_SOUNDS = {
  quiet: [{ wave: 'noise', start: 0, length: 0.07, pitches: [500, 300], volume: 0.35 }],
  loud: [
    { wave: 'noise', start: 0, length: 0.1, pitches: [900, 400], volume: 0.8 },
    { wave: 'triangle', start: 0, length: 0.12, pitches: [140, 60], volume: 0.7 },
  ],
};

/** 좀비가 움직이는 소리다. 말풍선(덜그덕, 쿵, 타다닥)과 어울리게 만든다. */
export const ZOMBIE_STEP_SOUNDS = {
  normal: [
    { wave: 'noise', start: 0, length: 0.26, pitches: [350, 600, 300], volume: 0.5 },
    { wave: 'triangle', start: 0.28, length: 0.1, pitches: [120, 70], volume: 0.6 },
  ],
  jumper: [
    { wave: 'triangle', start: 0.1, length: 0.3, pitches: [120, 40], volume: 1 },
    { wave: 'noise', start: 0.1, length: 0.16, pitches: [300, 160], volume: 0.9 },
  ],
  runner: [
    { wave: 'noise', start: 0, length: 0.05, pitches: [800, 500], volume: 0.6 },
    { wave: 'noise', start: 0.09, length: 0.05, pitches: [900, 550], volume: 0.6 },
    { wave: 'noise', start: 0.18, length: 0.05, pitches: [1000, 600], volume: 0.6 },
    { wave: 'noise', start: 0.27, length: 0.05, pitches: [900, 500], volume: 0.6 },
  ],
};

export const SIREN_SOUND = [
  {
    wave: 'sawtooth',
    start: 0,
    length: 2.4,
    pitches: [420, 880, 420, 880, 420],
    volume: 0.12,
    isSteady: true,
  },
  { wave: 'sine', start: 0, length: 2.4, pitches: [424, 888, 424, 888, 424], volume: 0.16, isSteady: true },
];
/** 돌이 싸이렌에 닿은 뒤 울리기 시작하는 시간(초)이다. */
export const SIREN_DELAY_AFTER_STONE = 0.35;
