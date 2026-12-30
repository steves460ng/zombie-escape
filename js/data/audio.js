// 역할: 배경음악과 효과음 파일의 경로와 시간을 모아 둔다. 파일은 tools의 build_music.py와 build_sound_effects.py가 만든다.

const AUDIO_FOLDER = 'audio';

/**
 * 장면마다 나오는 곡이다. loopStart와 loopEnd(초)를 적은 곡은 끝없이 반복하고, 나머지는 한 번만 나온다.
 * 한 번만 나오는 곡은 장면의 시간에 맞춰 다듬은 것이라, 장면의 길이를 바꾸면 곡도 다시 다듬어야 한다.
 */
export const MUSIC_TRACKS = {
  intro: { source: `${AUDIO_FOLDER}/intro.mp3` },
  game: { source: `${AUDIO_FOLDER}/game.mp3`, loopStart: 15.1, loopEnd: 98.065 },
  infection: { source: `${AUDIO_FOLDER}/infection.mp3` },
  ending: { source: `${AUDIO_FOLDER}/ending.mp3` },
};

/** 곡이 갑자기 끊기거나 튀어나오지 않게 소리를 줄이고 키우는 시간이다. */
export const MUSIC_FADE_OUT_SECONDS = 0.8;
export const MUSIC_FADE_IN_SECONDS = 0.05;

const EFFECT_FOLDER = `${AUDIO_FOLDER}/effects`;

/** 효과음이다. card- 뒤는 카드, step- 뒤는 좀비의 종류와 이름이 같아야 한다. */
export const SOUND_EFFECTS = {
  'card-walk': `${EFFECT_FOLDER}/card-walk.mp3`,
  'card-run': `${EFFECT_FOLDER}/card-run.mp3`,
  'card-sprint': `${EFFECT_FOLDER}/card-sprint.mp3`,
  'card-search': `${EFFECT_FOLDER}/card-search.mp3`,
  'card-hide': `${EFFECT_FOLDER}/card-hide.mp3`,
  'card-fight': `${EFFECT_FOLDER}/card-fight.mp3`,
  'card-crowbar': `${EFFECT_FOLDER}/card-crowbar.mp3`,
  'card-stone': `${EFFECT_FOLDER}/card-stone.mp3`,
  'card-bandage': `${EFFECT_FOLDER}/card-bandage.mp3`,
  'card-flashlight': `${EFFECT_FOLDER}/card-flashlight.mp3`,
  'step-quiet': `${EFFECT_FOLDER}/step-quiet.mp3`,
  'step-loud': `${EFFECT_FOLDER}/step-loud.mp3`,
  'step-normal': `${EFFECT_FOLDER}/step-normal.mp3`,
  'step-jumper': `${EFFECT_FOLDER}/step-jumper.mp3`,
  'step-runner': `${EFFECT_FOLDER}/step-runner.mp3`,
  siren: `${EFFECT_FOLDER}/siren.mp3`,
};

/** 던진 돌이 싸이렌에 맞는 때다. card-stone에서 부딪히는 소리가 나는 때와 맞춘다. */
export const SIREN_AFTER_STONE_SECONDS = 0.4;
/** 설정에서 고르는 소리 크기(%)의 범위다. 가장 큰 값이 파일의 원래 크기다. 아예 끄는 것은 체크 칸이 맡는다. */
export const LOWEST_VOLUME = 10;
export const HIGHEST_VOLUME = 100;
/** 종류가 다른 좀비의 발소리 사이에 두는 시간이다. */
export const STEP_GAP_SECONDS = 0.3;
