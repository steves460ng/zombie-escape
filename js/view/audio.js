// 역할: 배경음악과 효과음이 함께 쓰는 소리 장치를 준비하고, 막힌 소리를 풀고, 소리 파일을 받는다.
//
// 아이폰에서는 audio 요소의 소리 크기를 바꿀 수 없고 반복할 때 틈이 생기므로 Web Audio로 재생한다.

/** 소리 장치다. connectAudio를 부르기 전이거나 Web Audio가 없는 브라우저에서는 null이다. */
export let audioContext = null;

const loadings = new Map();

/** 소리 장치를 준비한다. 소리를 낼 수 있는지가 바뀔 때마다 알린다. */
export function connectAudio(reportChange) {
  // Web Audio가 없는 브라우저에서는 소리 없이 게임만 한다.
  if (!window.AudioContext) return;

  audioContext = new AudioContext();
  audioContext.addEventListener('statechange', reportChange);
  // 다른 앱으로 나가면 멈추고, 돌아오면 다시 튼다.
  document.addEventListener('visibilitychange', reportChange);
  // 브라우저는 화면을 누르거나 키를 누른 순간에만 소리를 허락한다. 전화를 받고 와도 다시 풀어야 한다.
  document.addEventListener('click', unlockAudio);
  document.addEventListener('keydown', unlockAudio);
}

/** 막힌 소리를 푼다. */
export function unlockAudio() {
  if (audioContext.state === 'running') return;

  // 아직 허락되지 않았으면 다음에 누를 때 다시 하므로 실패해도 넘어간다.
  audioContext.resume().catch(() => {});
}

/** 지금 소리를 낼 수 있는지 알려 준다. */
export function canPlayAudio() {
  return !document.hidden && audioContext?.state === 'running';
}

/** 소리 파일을 받아 재생할 수 있게 푼다. 한 번 받은 파일은 다시 받지 않는다. */
export function loadAudio(source) {
  if (!loadings.has(source)) {
    const loading = fetchAudio(source);
    loadings.set(source, loading);
    // 통신이 끊겨 실패한 파일은 다음에 다시 받게 한다.
    loading.catch(() => loadings.delete(source));
  }
  return loadings.get(source);
}

/** 소리 파일 하나를 받아 푼다. */
async function fetchAudio(source) {
  const response = await fetch(source);
  if (!response.ok) throw new Error(`소리를 받지 못함: ${source} (${response.status})`);

  return audioContext.decodeAudioData(await response.arrayBuffer());
}
