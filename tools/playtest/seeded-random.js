// 역할: 같은 번호로 시작하면 같은 결과가 나오게 무작위를 고정한다. 규칙을 바꾼 앞뒤를 견줄 때 쓴다.

/** Math.random을 시작 번호로 정해지는 난수(mulberry32)로 바꾼다. */
export function useRandomSeed(seed) {
  let state = seed >>> 0;

  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
