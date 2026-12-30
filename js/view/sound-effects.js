// 역할: 카드, 발소리, 싸이렌의 효과음을 들려준다. 파일의 경로는 js/data/audio.js에 있다.
import { SIREN_AFTER_STONE_SECONDS, SOUND_EFFECTS, STEP_GAP_SECONDS } from '../data/audio.js';
import { loadEffectsOn, loadEffectsVolume, saveEffectsOn, saveEffectsVolume } from '../storage.js';
import { audioContext, canPlayAudio, changeOutputVolume, createOutput, loadAudio } from './audio.js';

const readyEffects = new Map();
// 효과음마다 언제 끝나는지 적어 둔다.
const endTimes = new Map();
let areEffectsOn = loadEffectsOn();
let effectsVolume = loadEffectsVolume();
let effectsOutput = null;

/** 모든 효과음을 미리 받는다. 누른 뒤에 받으면 소리가 늦는다. */
export function loadSoundEffects() {
  if (!audioContext || !areEffectsOn) return;

  for (const [name, source] of Object.entries(SOUND_EFFECTS)) {
    // 받지 못한 효과음이 있어도 게임은 할 수 있으므로 넘어간다.
    loadAudio(source)
      .then((buffer) => readyEffects.set(name, buffer))
      .catch((problem) => console.warn(problem));
  }
}

/** 효과음을 켜 두었는지 알려 준다. */
export function hasEffectsOn() {
  return areEffectsOn;
}

/** 효과음을 켜거나 끄고, 다음에 열 때도 그대로이도록 저장한다. */
export function toggleEffects() {
  areEffectsOn = !areEffectsOn;
  saveEffectsOn(areEffectsOn);
  loadSoundEffects();
}

/** 효과음의 크기(%)를 알려 준다. */
export function getEffectsVolume() {
  return effectsVolume;
}

/** 효과음의 크기(%)를 바꾸고 저장한다. */
export function changeEffectsVolume(volume) {
  effectsVolume = volume;
  saveEffectsVolume(volume);
  if (effectsOutput) changeOutputVolume(effectsOutput, volume);
}

/** 바꾼 크기를 가늠할 수 있게 효과음 하나를 들려준다. */
export function playSampleEffect() {
  playEffect('step-loud');
}

/** 쓴 카드의 소리를 낸다. 돌은 날아가 맞은 뒤에 싸이렌이 울린다. */
export function playCardSound(cardId) {
  playEffect(`card-${cardId}`);
  if (cardId === 'stone') playSiren(SIREN_AFTER_STONE_SECONDS);
}

/** 한 칸 걷는 소리를 낸다. 소음이 난 걸음은 크게 들린다. */
export function playPlayerStep(isLoud) {
  playEffect(isLoud ? 'step-loud' : 'step-quiet');
}

/** 좀비의 발소리를 종류마다 한 번씩 낸다. 한꺼번에 내면 뭉개지므로 사이를 둔다. */
export function playZombieSteps(zombies) {
  const types = new Set(zombies.map((zombie) => zombie.type));
  [...types].forEach((type, index) => playEffect(`step-${type}`, index * STEP_GAP_SECONDS));
}

/** 싸이렌을 울린다. */
export function playSiren(delaySeconds = 0) {
  playEffect('siren', delaySeconds);
}

/** 효과음 하나를 낸다. 지금 낼 수 없으면 쌓아 두지 않고 건너뛴다. */
function playEffect(name, delaySeconds = 0) {
  const buffer = readyEffects.get(name);
  if (!areEffectsOn || !buffer || !canPlayAudio()) return;

  // 같은 소리가 겹치면 시끄러우므로 앞 소리가 끝날 때까지 다시 내지 않는다.
  const startTime = audioContext.currentTime + delaySeconds;
  if (startTime < (endTimes.get(name) ?? 0)) return;

  endTimes.set(name, startTime + buffer.duration);
  const source = new AudioBufferSourceNode(audioContext, { buffer });
  effectsOutput ??= createOutput(effectsVolume);
  source.connect(effectsOutput);
  source.start(startTime);
}
