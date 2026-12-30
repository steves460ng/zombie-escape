# 핸드오프

다음에 이어서 작업할 때 볼 내용을 적는다.

## 보관한 시안: 하늘을 가로로 길게 ("나"안)

시간을 해와 달로 보여 주는 화면은 하늘을 왼쪽 칸에 두는 "가"안으로 만들었다. "나"안은 버리지 않고 여기에 남긴다.

![나안: 하늘을 가로로 길게](ideas/sky-wide.png)

- **좋은 점:** 해의 움직임과 다가오는 좀비가 더 크게 보인다.
- **나쁜 점:** 휴대폰에서 지도가 세로로 약 40픽셀 줄어든다. 그래서 지도를 넓게 보는 "가"안을 골랐다.

### 바꾸는 방법

자바스크립트는 그대로 두고, `css/status.css` 맨 아래에 다음을 붙이면 된다.

```css
@media (orientation: portrait) {
  #status {
    --sky-height: 58px;
    grid-template-columns: 1fr auto;
    grid-template-rows: auto auto;
    gap: 6px;
  }
  #sky {
    grid-column: 1 / -1;
    grid-row: 1;
  }
  #supplies {
    justify-content: flex-start;
  }
  #supplies img {
    width: 24px;
    max-width: 24px;
  }
}
```

가로로 긴 화면은 높이가 모자라 "가"안을 그대로 쓴다.

## 아직 하지 않은 일

- **문구 다듬기:** `docs/texts.md`의 "수정" 칸에 적힌 내용을 `js/data/texts.js`에 옮긴다.
- **규칙 묶음 제목:** `docs/texts.md` 6번의 규칙은 상황별 묶음이다. 지금 `RULES`는 제목 없는 목록이라, 묶음 제목을 보여 주도록 `js/data/texts.js`와 `js/view/element.js`의 `fillStaticTexts`를 함께 고친다.

## 배경음악

인트로, 게임, 감염 장면, 엔딩에 한 곡씩 나온다. 설정에서 끄거나 크기를 바꿀 수 있다.

- 원본: `art`의 MP3 / 게임이 쓰는 파일: `audio`
- 자르고 이어 붙이는 시각과 소리 크기: `tools/build_music.py` (고친 뒤 `python3 tools/build_music.py` 실행, ffmpeg 필요)
- 파일 경로와 반복 구간: `js/data/audio.js`
- 틀고 끄는 코드: `js/view/music.js`
- 인트로, 감염 장면, 엔딩의 길이나 순서를 바꾸면 타격음이 어긋나므로 `tools/build_music.py`의 시각도 다시 맞춘다.
- 브라우저는 화면을 누르기 전에는 소리를 막는다. 그때만 인트로 앞에 "눌러서 시작" 화면이 나온다.

## 효과음

카드, 발소리, 싸이렌에 나온다. 설정에서 끄거나 크기를 바꿀 수 있다.

- 원본: `art/kenney-rpg-audio` (Kenney의 RPG Audio, CC0. 쓰는 파일만 넣었다) / 게임이 쓰는 파일: `audio/effects`
- 겹치는 소리, 높낮이, 크기: `tools/build_sound_effects.py` (고친 뒤 `python3 tools/build_sound_effects.py` 실행). 싸이렌은 이 도구가 직접 만든다.
- 소리를 내는 코드: `js/view/sound-effects.js`
- 안 보이는 좀비가 움직였다고 소리를 내면 위치가 새어 나가므로, 보인 좀비와 말풍선이 뜬 좀비만 소리를 낸다.

## 엔딩

30일째에 탈출하면 결과 창의 "옥상으로" 버튼 뒤에 글 없는 엔딩이 나오고, 같은 난이도의 DAY 1로 이어진다.

- 장면의 순서, 길이, 그림의 자리: `js/view/ending-scenes.js`
- 색과 움직임: `css/ending.css`
- 그림 원본: `art/ending` (건물은 `img/ending`의 SVG를 바로 쓴다)
- 엔딩만 바로 보기: 설정의 시네마틱에서 엔딩을 누른다.
- 엔딩 뒤 첫날로 이어지는 것까지 보기: 브라우저 개발자 도구에서 `localStorage.setItem('zombie-escape-ending', 'true')`를 실행하고 새로고침한다. 단, 하던 판이 며칠째든 엔딩 뒤에 그 판으로 이어진다.
