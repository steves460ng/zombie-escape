// 역할: 카카오톡 같은 앱 안의 브라우저로 열렸으면, 안드로이드는 크롬으로, 아이폰은 기본 브라우저로 다시 연다.

const ANDROID_IN_APP_BROWSER =
  /KAKAOTALK|NAVER\(inapp|DaumApps|\bLine\/|\bBAND\/|Instagram|FBAN|FBAV|FB_IAB/i;
const CHROME_PACKAGE = 'com.android.chrome';
const MOVE_TRIED_KEY = 'external-browser-tried';

/** 앱 안의 브라우저이면 바깥 브라우저로 옮겨 간다. */
function openExternalBrowser() {
  const externalAddress = findExternalAddress();
  if (!externalAddress) return;

  // 크롬이 없으면 이 화면으로 되돌아온다. 한 번만 시도해야 계속 되돌아오지 않고 여기서라도 할 수 있다.
  if (sessionStorage.getItem(MOVE_TRIED_KEY)) return;
  sessionStorage.setItem(MOVE_TRIED_KEY, 'true');

  location.href = externalAddress;
}

/** 바깥 브라우저를 여는 주소를 찾는다. 옮길 필요가 없거나 방법이 없으면 null이다. */
function findExternalAddress() {
  const { userAgent } = navigator;

  if (/Android/i.test(userAgent)) {
    return ANDROID_IN_APP_BROWSER.test(userAgent) ? createChromeAddress() : null;
  }

  // 아이폰은 크롬이 없는 사람이 많아, 카카오톡이 제공하는 기본 브라우저 열기를 쓴다.
  if (/KAKAOTALK/i.test(userAgent)) {
    return `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`;
  }

  return null;
}

/** 안드로이드에서 지금 화면을 크롬으로 여는 주소를 만든다. */
function createChromeAddress() {
  const { protocol, host, pathname, search, href } = location;
  const options = [
    `scheme=${protocol.replace(':', '')}`,
    `package=${CHROME_PACKAGE}`,
    `S.browser_fallback_url=${encodeURIComponent(href)}`,
  ];

  return `intent://${host}${pathname}${search}#Intent;${options.join(';')};end`;
}

// 화면을 읽는 도중에 옮기면, 옮기지 못했을 때 읽기가 끊겨 빈 화면이 남는다.
addEventListener('DOMContentLoaded', openExternalBrowser);
