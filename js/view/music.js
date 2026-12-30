// 역할: 배경음악을 장면에 맞춰 틀고 끈다. 곡의 경로와 반복 구간은 js/data/audio.js에 있다.
import { MUSIC_FADE_IN_SECONDS, MUSIC_FADE_OUT_SECONDS, MUSIC_TRACKS } from '../data/audio.js';
import { loadMusicOn, loadMusicVolume, saveMusicOn, saveMusicVolume } from '../storage.js';
import {
  audioContext,
  canPlayAudio,
  changeOutputVolume,
  createOutput,
  loadAudio,
  unlockAudio,
} from './audio.js';

// 소리가 허락된 브라우저도 켜지는 데 잠깐 걸리므로 이만큼은 기다려 본 뒤에 막혔다고 본다.
const UNLOCK_WAIT_MILLISECONDS = 300;

let isMusicOn = loadMusicOn();
let musicVolume = loadMusicVolume();
let musicOutput = null;
// 지금 나와야 하는 곡과 그 곡이 시작된 시각이다. 소리가 막혀 있어도 남겨 두었다가 풀리면 이어 튼다.
let currentTrack = null;
// 실제로 소리가 나고 있는 곡이다.
let playing = null;

/** 화면을 한 번 눌러야만 음악이 나오는 상태인지 알려 준다. */
export async function isMusicBlocked() {
  if (!audioContext || !isMusicOn) return false;

  unlockAudio();
  await new Promise((resolve) => setTimeout(resolve, UNLOCK_WAIT_MILLISECONDS));
  return audioContext.state !== 'running';
}

/** 곡을 미리 받아 둔다. 꺼 두었으면 데이터를 아끼려고 받지 않는다. */
export function loadMusic(name) {
  if (!audioContext || !isMusicOn) return;

  loadAudio(MUSIC_TRACKS[name].source).catch((problem) => console.warn(problem));
}

/** 곡을 튼다. 이미 나오는 곡이면 처음으로 되돌리지 않고 그대로 둔다. */
export function playMusic(name) {
  if (currentTrack?.name === name) return;

  stopMusic();
  currentTrack = { name, startedAt: performance.now() };
  refreshMusic();
}

/** 나오던 곡을 서서히 줄여 끈다. */
export function stopMusic() {
  currentTrack = null;
  silenceMusic();
}

/** 음악을 켜 두었는지 알려 준다. */
export function hasMusicOn() {
  return isMusicOn;
}

/** 음악을 켜거나 끄고, 다음에 열 때도 그대로이도록 저장한다. */
export function toggleMusic() {
  isMusicOn = !isMusicOn;
  saveMusicOn(isMusicOn);
  refreshMusic();
}

/** 음악의 크기(%)를 알려 준다. */
export function getMusicVolume() {
  return musicVolume;
}

/** 음악의 크기(%)를 바꾸고 저장한다. */
export function changeMusicVolume(volume) {
  musicVolume = volume;
  saveMusicVolume(volume);
  if (musicOutput) changeOutputVolume(musicOutput, volume);
}

/** 지금 나와야 하는 곡과 실제 소리를 맞춘다. 소리가 막히거나 풀릴 때, 앱을 오갈 때도 부른다. */
export async function refreshMusic() {
  if (!canHearMusic()) {
    silenceMusic();
    return;
  }

  const track = currentTrack;
  if (!track || playing?.track === track) return;

  try {
    const buffer = await loadAudio(MUSIC_TRACKS[track.name].source);
    // 받는 동안 장면이 바뀌었거나 꺼졌을 수 있다.
    if (track === currentTrack && playing?.track !== track && canHearMusic()) startTrack(track, buffer);
  } catch (problem) {
    // 음악을 받지 못해도 게임은 할 수 있으므로 넘어간다.
    console.warn(problem);
  }
}

/** 지금 음악을 내도 되는지 알려 준다. */
function canHearMusic() {
  return isMusicOn && canPlayAudio();
}

/** 곡의 소리를 낸다. 늦게 시작하면 그만큼 건너뛰어 장면과 맞춘다. */
function startTrack(track, buffer) {
  const { loopStart, loopEnd } = MUSIC_TRACKS[track.name];
  const isLooping = loopEnd !== undefined;
  const elapsedSeconds = (performance.now() - track.startedAt) / 1000;
  if (!isLooping && elapsedSeconds >= buffer.duration) return;

  const source = new AudioBufferSourceNode(audioContext, { buffer, loop: isLooping, loopStart, loopEnd });
  const volume = new GainNode(audioContext, { gain: 0 });
  volume.gain.setTargetAtTime(1, audioContext.currentTime, MUSIC_FADE_IN_SECONDS);
  musicOutput ??= createOutput(musicVolume);
  source.connect(volume).connect(musicOutput);
  // 반복하는 곡은 맞출 장면이 없으므로 처음부터 튼다.
  source.start(0, isLooping ? 0 : elapsedSeconds);
  playing = { track, source, volume };
}

/** 소리를 서서히 줄여 끈다. */
function silenceMusic() {
  if (!playing) return;

  const { source, volume } = playing;
  playing = null;
  const { currentTime } = audioContext;
  volume.gain.cancelScheduledValues(currentTime);
  // 이 함수는 목표에 가까워지는 빠르기를 받으므로, 정한 시간 안에 거의 0이 되게 나눈다.
  volume.gain.setTargetAtTime(0, currentTime, MUSIC_FADE_OUT_SECONDS / 4);
  source.stop(currentTime + MUSIC_FADE_OUT_SECONDS);
}
