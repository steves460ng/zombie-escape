// 역할: 무작위로 섞고 고르는 기능을 둔다.

/** 원본을 바꾸지 않고 섞은 배열을 돌려준다. */
export function shuffleItems(items) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index--) {
    const otherIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
  }

  return shuffled;
}

/** {이름: 개수} 표를 이름이 반복되는 목록으로 펼친다. */
export function expandCounts(counts) {
  return Object.entries(counts).flatMap(([name, count]) => Array(count).fill(name));
}
