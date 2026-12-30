"""역할: art 폴더의 음악 원본을 장면 길이에 맞게 다듬어 게임용 파일로 audio 폴더에 저장한다.

실행: python3 tools/build_music.py (ffmpeg가 있어야 한다)
음악을 새로 만들면 타격음의 위치가 달라지므로 아래의 시각도 다시 맞춘다.
"""

import subprocess
from pathlib import Path

PROJECT_FOLDER = Path(__file__).resolve().parent.parent
SOURCE_FOLDER = PROJECT_FOLDER / "art"
OUTPUT_FOLDER = PROJECT_FOLDER / "audio"
BIT_RATE = "128k"
SAMPLE_RATE = 44100

# 곡마다 크기가 달라 귀에 들리는 크기를 맞춘다. 게임 중의 곡은 오래 듣고 효과음을 가리면 안 되어 작게 한다.
SCENE_LOUDNESS = -16
GAME_LOUDNESS = -22

# pieces는 원본에서 쓸 구간의 시작과 끝(초)이고, 이어 붙이는 곳은 crossfade초 동안 겹친다.
# 겹치는 만큼 전체가 짧아진다.
TRACKS = {
    # 원본 8.05초의 타격음이 좀비가 드러나는 5.6초에 온다.
    "intro": {
        "pieces": [(2.45, 33.45)],
        "crossfade": 0,
        "fade_in": 0.1,
        "fade_out": 1.4,
        "loudness": SCENE_LOUDNESS,
    },
    # 6.59초의 타격음이 물리는 5.84초에, 12.55초의 타격음이 좀비로 드러나는 10.95초에 온다.
    "infection": {
        "pieces": [(0.75, 10.0), (10.45, 17.25)],
        "crossfade": 0.4,
        "fade_in": 0.3,
        "fade_out": 1,
        "loudness": SCENE_LOUDNESS,
    },
    # 45.1초에 조용해지는 곳이 물속 장면이 시작되는 때에 온다.
    "ending": {
        "pieces": [(0, 27.85), (44.02, 64)],
        "crossfade": 0.3,
        "fade_in": 0.05,
        "fade_out": 1.5,
        "loudness": SCENE_LOUDNESS,
    },
    # 98.065초는 15.1초와 같은 박자다. 그 뒤에 15.1초부터를 이어 붙여 되돌아가는 곳이 들리지 않게 한다.
    # 되돌아가는 시각은 js/data/audio.js에 있다.
    "game": {
        "source": "music",
        "pieces": [(0, 98.065), (15.0, 16.1)],
        "crossfade": 0.1,
        "fade_in": 0,
        "fade_out": 0,
        "loudness": GAME_LOUDNESS,
    },
}


def main():
    """모든 곡을 다듬어 저장한다."""
    OUTPUT_FOLDER.mkdir(exist_ok=True)
    for name, track in TRACKS.items():
        build_track(name, track)


def build_track(name, track):
    """곡 하나를 자르고 이어 붙인 뒤 크기를 맞춰 저장한다."""
    source_path = SOURCE_FOLDER / f"{track.get('source', name)}.mp3"
    # 뒤로 되돌아가 이어 붙이는 곡은 파일 하나를 나눠 읽으면 중간에 끊기므로 구간마다 따로 연다.
    source_paths = [source_path] * len(track["pieces"])
    output_path = OUTPUT_FOLDER / f"{name}.mp3"
    edit_filter = create_edit_filter(track)

    gain = track["loudness"] - measure_loudness(source_paths, edit_filter)
    # 크기를 키운 곡의 가장 큰 소리가 찢어지지 않게 막는다.
    final_filter = f"{edit_filter},volume={gain:.2f}dB,alimiter=limit=0.8:level=false"
    encoding = ["-map_metadata", "-1", "-ar", str(SAMPLE_RATE), "-b:a", BIT_RATE]
    run_ffmpeg(source_paths, final_filter, [*encoding, str(output_path)])

    print(f"{output_path.name}: {output_path.stat().st_size // 1024}KB, {gain:+.1f}dB")


def create_edit_filter(track):
    """구간을 잘라 이어 붙이고 처음과 끝을 서서히 바꾸는 ffmpeg 필터를 만든다."""
    pieces = track["pieces"]
    crossfade = track["crossfade"]
    cuts = [
        f"[{index}:a]atrim={start}:{end},asetpts=PTS-STARTPTS[piece{index}]"
        for index, (start, end) in enumerate(pieces)
    ]
    joined = "[piece0]anull"
    if len(pieces) == 2:
        joined = f"[piece0][piece1]acrossfade=d={crossfade}:c1=qsin:c2=qsin"

    seconds = sum(end - start for start, end in pieces) - crossfade * (len(pieces) - 1)
    fades = ""
    if track["fade_in"]:
        fades += f",afade=t=in:d={track['fade_in']}"
    if track["fade_out"]:
        fades += f",afade=t=out:st={seconds - track['fade_out']}:d={track['fade_out']}"
    return ";".join([*cuts, joined + fades])


def measure_loudness(source_paths, edit_filter):
    """다듬은 곡이 귀에 들리는 크기(LUFS)를 잰다."""
    result = run_ffmpeg(source_paths, f"{edit_filter},ebur128", ["-f", "null", "-"])
    # 맨 끝의 요약에 곡 전체의 값이 있다.
    summary = result.stderr.rsplit("I:", 1)[1]
    return float(summary.split("LUFS")[0])


def run_ffmpeg(source_paths, audio_filter, output_options):
    """ffmpeg로 필터를 적용한다."""
    command = ["ffmpeg", "-y", "-hide_banner"]
    for source_path in source_paths:
        command += ["-i", str(source_path)]
    command += ["-filter_complex", audio_filter, *output_options]
    return subprocess.run(command, check=True, capture_output=True, text=True)


if __name__ == "__main__":
    main()
