// 역할: 설정의 치트모드에서 고르는, 게임을 빨리 확인하기 위한 규칙을 모아 둔다.
import { REWARD_CARDS, SUPPLY_GOAL } from '../data/config.js';
import { MESSAGES } from '../data/texts.js';

/** 어디에 있든 오늘을 바로 버틴 것으로 한다. */
export function escapeNow(game) {
  // 등급은 목표보다 더 챙긴 물자 수로 정하므로, 모자라면 목표만큼 채워야 한다.
  game.supplies = Math.max(game.supplies, SUPPLY_GOAL);
  game.result = 'escaped';
}

/** 상자에서 나오는 아이템을 종류마다 한 장씩 덱에 넣는다. */
export function gainAllItems(game) {
  game.discardPile.push(...REWARD_CARDS);
  game.message = MESSAGES.allItemsGained;
}
