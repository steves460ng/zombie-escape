// 역할: 인트로 위쪽에, 설치하지 않았으면 설치 안내를, 옛 버전이면 업데이트 안내를 띄운다.
import { NOTICE_TEXTS } from '../data/texts.js';
import { getElement } from './element.js';

// 배포할 때 이 파일의 주소에 붙는 버전이다. 내 컴퓨터에서 열었을 때처럼 배포본이 아니면 null이다.
const CURRENT_VERSION = new URL(import.meta.url).searchParams.get('v');
// 배포할 때 만들어지는, 가장 새 버전이 적힌 파일이다.
const LATEST_VERSION_FILE = 'version.json';
// 게임이 화면을 넓힌 뒤에는 브라우저에서 열어도 참이 되므로, 파일을 읽는 순간에 재어 둔다.
const IS_OPENED_AS_APP =
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  navigator.standalone === true;

// 브라우저가 설치를 허락하면 넘겨주는 신호다. 있으면 버튼 한 번으로 설치할 수 있다.
let installSignal = null;

/** 안내의 버튼을 연결하고, 인트로가 보이는 동안 필요한 안내를 띄운다. */
export async function connectAppNotice() {
  addEventListener('beforeinstallprompt', keepInstallSignal);
  addEventListener('appinstalled', hideNotice);
  getElement('close-notice').addEventListener('click', hideNotice);
  // 설정에서 인트로를 다시 볼 때는 안내가 남아 있지 않게 한다.
  getElement('intro').addEventListener('close', hideNotice);
  // 안내를 누른 것이 화면 넓히기로 이어지면 설치 창이 막히므로 여기서 멈춘다.
  getElement('app-notice').addEventListener('click', (event) => event.stopPropagation());

  const [isOutdated, isInstalled] = await Promise.all([checkOutdated(), checkInstalled()]);
  if (!getElement('intro').open) return;

  // 옛 버전이면 설치보다 업데이트가 먼저다.
  if (isOutdated) showNotice(NOTICE_TEXTS.outdated, NOTICE_TEXTS.update, updateGame);
  else if (!isInstalled) showNotice(NOTICE_TEXTS.notInstalled, NOTICE_TEXTS.install, installGame);
}

/** 브라우저가 스스로 설치 창을 띄우지 않게 하고, 버튼을 누를 때 쓰도록 남긴다. */
function keepInstallSignal(event) {
  event.preventDefault();
  installSignal = event;
}

/** 서버의 버전이 지금 버전과 다른지 확인한다. 통신이 안 되면 그대로 할 수 있게 넘어간다. */
async function checkOutdated() {
  if (!CURRENT_VERSION) return false;

  try {
    const response = await fetch(LATEST_VERSION_FILE, { cache: 'no-store' });
    const { version } = await response.json();
    return version !== CURRENT_VERSION;
  } catch {
    return false;
  }
}

/** 설치할 필요가 없는지 확인한다. PC는 브라우저로도 불편이 없어 설치한 것으로 친다. */
async function checkInstalled() {
  const isTouchDevice = matchMedia('(pointer: coarse)').matches;
  if (IS_OPENED_AS_APP || !isTouchDevice) return true;

  try {
    // 설치해 두고 브라우저로 연 경우다. 안드로이드 크롬만 알려 준다.
    const installedApps = await navigator.getInstalledRelatedApps();
    return installedApps.length > 0;
  } catch {
    return false;
  }
}

/** 안내를 띄운다. */
function showNotice(text, buttonText, action) {
  getElement('notice-text').textContent = text;
  const button = getElement('notice-action');
  button.textContent = buttonText;
  button.onclick = action;
  getElement('close-notice').ariaLabel = NOTICE_TEXTS.close;
  getElement('app-notice').hidden = false;
}

/** 안내를 숨긴다. */
function hideNotice() {
  getElement('app-notice').hidden = true;
}

/** 설치 창을 띄운다. 띄울 수 없는 브라우저에서는 직접 설치하는 방법을 알려 준다. */
async function installGame() {
  if (!installSignal) {
    showInstallGuide();
    return;
  }

  const signal = installSignal;
  // 한 신호로는 창을 한 번만 띄울 수 있다.
  installSignal = null;
  const { outcome } = await signal.prompt();
  if (outcome === 'accepted') hideNotice();
}

/** 브라우저 메뉴로 설치하는 방법을 보여 준다. */
function showInstallGuide() {
  // 화면을 넓힌 동안에는 브라우저 메뉴가 보이지 않는다.
  if (document.fullscreenElement) document.exitFullscreen();

  const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  getElement('notice-text').textContent = isApple ? NOTICE_TEXTS.appleGuide : NOTICE_TEXTS.androidGuide;
  getElement('notice-action').hidden = true;
}

/** 새 버전을 받아 다시 연다. */
async function updateGame() {
  getElement('notice-action').disabled = true;
  try {
    // 브라우저가 남겨 둔 옛 첫 화면을 새것으로 바꿔야 다시 열었을 때 새 버전이 나온다.
    await fetch(location.href, { cache: 'reload' });
  } finally {
    location.reload();
  }
}
