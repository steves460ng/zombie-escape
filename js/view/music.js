// 역할: 배경음악을 장면에 맞춰 틀고 끈다. 곡의 경로와 반복 구간은 js/data/audio.js에 있다.
//
// 아이폰에서는 audio 요소의 소리 크기를 바꿀 수 없고 반복할 때 틈이 생기므로 Web Audio로 재생한다.
import { MUSIC_FADE_IN_SECONDS, MUSIC_FADE_OUT_SECONDS, MUSIC_TRACKS } from '../data/audio.js';
import { loadMusicOn, saveMusicOn } from '../storage.js';

// 소리가 허락된 브라우저도 켜지는 데 잠깐 걸리므로 이만큼은 기다려 본 뒤에 막혔다고 본다.
const UNLOCK_WAIT_MILLISECONDS = 300;

const loadedTracks = new Map();
let audioContext = null;
let isMusicOn = loadMusicOn();
// 지금 나와야 하는 곡과 그 곡이 시작된 시각이다. 소리가 막혀 있어도 남겨 두었다가 풀리면 이어 튼다.
let currentTrack = null;
// 실제로 소리가 나고 있는 곡이다.
let playing = null;

/** 소리가 다시 켜지거나 앱을 오갈 때 음악을 맞추도록 연결한다. */
export function connectMusic() {
  // Web Audio가 없는 브라우저에서는 음악 없이 게임만 한다.
  if (!window.AudioContext) return;

  audioContext = new AudioContext();
  audioContext.addEventListener('statechange', refreshMusic);
  // 다른 앱으로 나가면 멈추고, 돌아오면 다시 튼다.
  document.addEventListener('visibilitychange', refreshMusic);
  // 브라우저는 화면을 누르거나 키를 누른 순간에만 소리를 허락한다. 전화를 받고 와도 다시 풀어야 한다.
  document.addEventListener('click', unlockMusic);
  document.addEventListener('keydown', unlockMusic);
}

/** 화면을 한 번 눌러야만 음악이 나오는 상태인지 알려 준다. */
export async function isMusicBlocked() {
  if (!audioContext || !isMusicOn) return false;

  unlockMusic();
  await new Promise((resolve) => setTimeout(resolve, UNLOCK_WAIT_MILLISECONDS));
  return audioContext.state !== 'running';
}

/** 곡을 미리 받아 둔다. 꺼 두었으면 데이터를 아끼려고 받지 않는다. */
export function loadMusic(name) {
  if (!audioContext || !isMusicOn) return;

  loadTrack(name).catch((problem) => console.warn(problem));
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

/** 막힌 소리를 푼다. */
function unlockMusic() {
  if (audioContext.state === 'running') return;

  // 아직 허락되지 않았으면 다음에 누를 때 다시 하므로 실패해도 넘어간다.
  audioContext.resume().catch(() => {});
}

/** 지금 나와야 하는 곡과 실제 소리를 맞춘다. */
async function refreshMusic() {
  if (!canHearMusic()) {
    silenceMusic();
    return;
  }

  const track = currentTrack;
  if (!track || playing?.track === track) return;

  try {
    const buffer = await loadTrack(track.name);
    // 받는 동안 장면이 바뀌었거나 꺼졌을 수 있다.
    if (track === currentTrack && playing?.track !== track && canHearMusic()) startTrack(track, buffer);
  } catch (problem) {
    // 음악을 받지 못해도 게임은 할 수 있으므로 넘어간다.
    console.warn(problem);
  }
}

/** 지금 소리를 내도 되는지 알려 준다. */
function canHearMusic() {
  return isMusicOn && !document.hidden && audioContext?.state === 'running';
}

/** 곡을 받아 재생할 수 있게 푼다. 한 번 받은 곡은 다시 받지 않는다. */
function loadTrack(name) {
  if (!loadedTracks.has(name)) {
    const loading = fetchTrack(MUSIC_TRACKS[name].source);
    loadedTracks.set(name, loading);
    // 통신이 끊겨 실패한 곡은 다음에 다시 받게 한다.
    loading.catch(() => loadedTracks.delete(name));
  }
  return loadedTracks.get(name);
}

/** 음악 파일 하나를 받아 푼다. */
async function fetchTrack(source) {
  const response = await fetch(source);
  if (!response.ok) throw new Error(`음악을 받지 못함: ${source} (${response.status})`);

  return audioContext.decodeAudioData(await response.arrayBuffer());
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
  source.connect(volume).connect(audioContext.destination);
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
