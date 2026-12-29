// 역할: 휴대폰에서 주소창 없이 화면 전체를 쓰게 한다.

/** 화면 전체로 넓힌다. 브라우저는 화면을 누른 순간에만 허락하므로 누름을 처리할 때 불러야 한다. */
export function enterFullscreen() {
  if (!canWiden()) return;

  // 막힌 브라우저에서도 게임은 그대로 할 수 있으므로 실패해도 넘어간다.
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}

/** 넓힐 필요가 있는지 알려 준다. PC에서는 갑자기 화면을 덮으면 놀라므로 손으로 누르는 기기만 넓힌다. */
function canWiden() {
  const isTouchDevice = matchMedia('(pointer: coarse)').matches;
  // 홈 화면 아이콘으로 열면 이미 화면 전체를 쓰고 있다.
  const isInstalledFullscreen = matchMedia('(display-mode: fullscreen)').matches;
  return isTouchDevice && !isInstalledFullscreen && !document.fullscreenElement;
}
