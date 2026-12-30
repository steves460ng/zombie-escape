// 역할: 배경음악 파일의 경로와 반복하는 구간을 모아 둔다. 음악 교체는 이 파일과 tools/build_music.py에서 한다.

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
