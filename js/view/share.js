// 역할: 게임 주소를 친구에게 보내는 공유 창을 열거나 주소를 복사한다.
import { LABELS, SHARE_TEXTS } from '../data/texts.js';
import { getElement } from './element.js';

/** 휴대폰에서는 공유 창을 열고, PC이거나 공유 창을 쓸 수 없으면 주소를 복사한다. */
export async function shareGame() {
  renderShareNote('');
  const address = findGameAddress();

  const isHandled = await openShareSheet(address);
  if (isHandled) return;

  const isCopied = await copyAddress(address);
  renderShareNote(isCopied ? SHARE_TEXTS.copied : SHARE_TEXTS.copyFailed(address));
}

/** 공유 버튼 아래의 안내를 바꾼다. */
export function renderShareNote(text) {
  getElement('share-note').textContent = text;
}

/** 친구가 게임의 첫 화면으로 들어오는 주소를 만든다. */
function findGameAddress() {
  // 들어올 때 붙은 광고 추적 값 같은 꼬리는 친구에게 보내지 않는다.
  return new URL('./', location.href).href;
}

/** 휴대폰의 공유 창을 연다. 주소를 따로 복사할 필요가 없으면 참을 돌려준다. */
async function openShareSheet(address) {
  // PC의 공유 창에는 메신저가 거의 없어 주소를 복사하는 편이 빠르다.
  const isTouchDevice = matchMedia('(pointer: coarse)').matches;
  if (!isTouchDevice || !navigator.share) return false;

  try {
    await navigator.share({ title: LABELS.title, url: address });
    return true;
  } catch (error) {
    // 스스로 공유 창을 닫은 것은 실패가 아니므로 주소를 복사하지 않는다.
    return error.name === 'AbortError';
  }
}

/** 주소를 복사하고 성공했는지 알려 준다. */
async function copyAddress(address) {
  try {
    await navigator.clipboard.writeText(address);
    return true;
  } catch {
    // 메신저 안의 브라우저처럼 복사를 막는 곳이 있다.
    return false;
  }
}
