// 역할: 효과음 구성표를 실제 소리로 만들어 들려준다. 소리 파일을 내려받지 않는다.
import { MASTER_VOLUME } from '../data/audio.js';

// 갑자기 켜고 끊을 때 나는 '틱' 소리를 막는다. 단위는 초다.
const FADE_IN_SECONDS = 0.008;
const SILENCE = 0.001;
// 고르게 이어지는 소리가 작아지기 시작하는 지점이다. 1이 끝이다.
const STEADY_PORTION = 0.85;
// 잡음은 정한 높이만 남기면 작아지므로 그만큼 키운다.
const NOISE_BOOST = 3.5;
const NOISE_SECONDS = 1;

let audioContext = null;
let noiseBuffer = null;
let isSoundOn = true;
// 효과음마다 언제 끝나는지 적어 둔다.
const endTimes = new Map();

/** 효과음을 켜거나 끈다. 끄면 울리던 소리도 멈춘다. */
export function setSoundOn(isOn) {
  isSoundOn = isOn;
  if (isOn || !audioContext) return;

  audioContext.close();
  audioContext = null;
  endTimes.clear();
}

/** 효과음을 들려준다. */
export async function playSound(layers, delaySeconds = 0) {
  // 화면을 한 번도 누르지 않았으면 브라우저가 막는다. 쌓아 두면 나중에 한꺼번에 울리므로 건너뛴다.
  if (!isSoundOn || navigator.userActivation?.hasBeenActive === false) return;

  audioContext ??= createAudioContext();
  const context = audioContext;
  // 다른 앱에 다녀오면 멈춰 있으므로 매번 깨운다.
  if (context.state !== 'running') await context.resume();
  if (context !== audioContext) return;

  // 같은 소리가 겹치면 시끄러워지므로 앞 소리가 끝날 때까지 다시 내지 않는다.
  const startTime = context.currentTime + delaySeconds;
  if (startTime < (endTimes.get(layers) ?? 0)) return;

  endTimes.set(layers, startTime + findSoundLength(layers));
  scheduleSound(context, layers, startTime);
}

/** 소리 장치와 모든 효과음이 함께 쓰는 잡음을 준비한다. */
function createAudioContext() {
  const context = new AudioContext();
  noiseBuffer = createNoiseBuffer(context);
  return context;
}

/** 효과음이 몇 초짜리인지 구한다. */
export function findSoundLength(layers) {
  return Math.max(...layers.map(({ start, length }) => start + length));
}

/** 효과음의 모든 소리를 정한 시각에 울리게 한다. */
export function scheduleSound(context, layers, startTime) {
  noiseBuffer ??= createNoiseBuffer(context);
  for (const layer of layers) scheduleLayer(context, layer, startTime + layer.start);
}

/** 소리 하나를 만들어 예약한다. */
function scheduleLayer(context, layer, startTime) {
  const endTime = startTime + layer.length;
  const { source, output } =
    layer.wave === 'noise' ? createNoise(context, layer, startTime) : createTone(context, layer, startTime);

  output.connect(createVolume(context, layer, startTime)).connect(context.destination);
  source.start(startTime);
  source.stop(endTime);
}

/** 음이 있는 소리를 만든다. */
function createTone(context, { wave, pitches, length }, startTime) {
  const oscillator = context.createOscillator();
  oscillator.type = wave;
  slideThrough(oscillator.frequency, pitches, startTime, length);
  return { source: oscillator, output: oscillator };
}

/** 잡음에서 정한 높이만 남겨 바람이나 긁는 소리를 만든다. */
function createNoise(context, { pitches, length }, startTime) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  source.buffer = noiseBuffer;
  source.loop = true;
  filter.type = 'bandpass';
  slideThrough(filter.frequency, pitches, startTime, length);
  source.connect(filter);
  return { source, output: filter };
}

/** 값이 목록을 차례로 지나가게 한다. */
function slideThrough(parameter, values, startTime, length) {
  parameter.setValueAtTime(values[0], startTime);
  const stepLength = length / Math.max(values.length - 1, 1);
  values.slice(1).forEach((value, index) => {
    parameter.linearRampToValueAtTime(value, startTime + stepLength * (index + 1));
  });
}

/** 빠르게 커졌다가 작아지게 한다. 고른 소리는 끝날 무렵까지 크기를 지킨다. */
function createVolume(context, { wave, volume, length, isSteady }, startTime) {
  const loudness = volume * MASTER_VOLUME * (wave === 'noise' ? NOISE_BOOST : 1);
  const gain = context.createGain();
  gain.gain.setValueAtTime(SILENCE, startTime);
  gain.gain.linearRampToValueAtTime(loudness, startTime + FADE_IN_SECONDS);
  if (isSteady) gain.gain.setValueAtTime(loudness, startTime + length * STEADY_PORTION);
  gain.gain.exponentialRampToValueAtTime(SILENCE, startTime + length);
  return gain;
}

/** 되풀이해 쓸 잡음을 만든다. */
function createNoiseBuffer(context) {
  const buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  return buffer;
}
