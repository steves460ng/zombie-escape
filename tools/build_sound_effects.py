"""역할: Kenney의 소리를 겹치고 이어 붙여 효과음을 만들고, 싸이렌을 직접 만들어 audio/effects 폴더에 저장한다.

실행: python3 tools/build_sound_effects.py (ffmpeg가 있어야 한다)
"""

import math
import subprocess
import tempfile
import wave
from array import array
from pathlib import Path

PROJECT_FOLDER = Path(__file__).resolve().parent.parent
SOURCE_FOLDER = PROJECT_FOLDER / "art" / "kenney-rpg-audio"
OUTPUT_FOLDER = PROJECT_FOLDER / "audio" / "effects"
SAMPLE_RATE = 44100
BIT_RATE = "96k"
FADE_OUT_SECONDS = 0.08
# 원본마다 앞에 든 무음의 길이가 다르다. 잘라 내야 적은 시각에 정확히 소리가 난다.
TRIM_FILTER = "silenceremove=start_periods=1:start_threshold=-35dB"

# 몽둥이와 쇠지렛대는 휘두르기 시작한 지 0.27초에 맞는다. css/effects.css의 움직임과 맞춘 값이다.
HIT_SECONDS = 0.27
# 칼 소리에서 날카로운 높은 음을 걷어 내 둔한 바람 소리로 바꾼다.
SWING = {"file": "knifeSlice", "pitch": 0.9, "volume": 8, "lowpass": 1600}

# length는 전체 길이(초), peak는 가장 큰 순간의 크기(dB)다.
# 겹칠 소리는 layers에 적는다. at은 시작하는 때(초), pitch는 높낮이의 배수, volume은 더할 크기(dB)이고,
# lowpass를 적으면 그보다 높은 음(Hz)을 줄인다.
SOUND_EFFECTS = {
    "card-walk": {
        "length": 0.65,
        "peak": -14,
        "layers": [
            {"file": "footstep02", "lowpass": 1500},
            {"file": "footstep06", "at": 0.34, "lowpass": 1500},
        ],
    },
    "card-run": {
        "length": 0.75,
        "peak": -9,
        "layers": [
            {"file": "footstep00"},
            {"file": "footstep08", "at": 0.21},
            {"file": "footstep01", "at": 0.42},
            {"file": "cloth2", "at": 0.05, "volume": -4},
        ],
    },
    "card-sprint": {
        "length": 0.95,
        "peak": -7,
        "layers": [
            {"file": "footstep08", "pitch": 1.05},
            {"file": "footstep00", "at": 0.15, "pitch": 1.05},
            {"file": "footstep08", "at": 0.3, "pitch": 1.1},
            {"file": "footstep01", "at": 0.45, "pitch": 1.1},
            {"file": "footstep08", "at": 0.6, "pitch": 1.15},
            {"file": "cloth1", "at": 0.05, "volume": -4},
        ],
    },
    "card-search": {
        "length": 1.15,
        "peak": -9,
        "layers": [
            {"file": "creak2", "pitch": 0.9},
            {"file": "beltHandle2", "at": 0.55, "volume": -3, "lowpass": 6000},
            {"file": "bookPlace3", "at": 0.7, "volume": -10},
            {"file": "handleSmallLeather2", "at": 0.8, "volume": 6},
        ],
    },
    "card-hide": {
        "length": 0.8,
        "peak": -15,
        "layers": [
            {"file": "cloth3"},
            {"file": "cloth4", "at": 0.35, "lowpass": 2500},
        ],
    },
    "card-fight": {
        "length": 0.6,
        "peak": -5,
        "layers": [
            SWING,
            {"file": "chop", "at": HIT_SECONDS, "pitch": 0.7},
            {"file": "bookPlace1", "at": HIT_SECONDS, "pitch": 0.7},
        ],
    },
    "card-crowbar": {
        "length": 0.75,
        "peak": -5,
        "layers": [
            SWING,
            {"file": "metalPot3", "at": HIT_SECONDS, "pitch": 1.25, "volume": -6},
            {"file": "chop", "at": HIT_SECONDS, "pitch": 0.8},
        ],
    },
    "card-stone": {
        "length": 0.75,
        "peak": -8,
        "layers": [
            {"file": "cloth4", "volume": 4, "lowpass": 2500},
            {"file": "metalPot3", "at": 0.35, "pitch": 1.7, "volume": -4},
        ],
    },
    "card-bandage": {
        "length": 0.95,
        "peak": -12,
        "layers": [
            {"file": "clothBelt2", "lowpass": 7000},
            {"file": "cloth2", "at": 0.55},
        ],
    },
    "card-flashlight": {
        "length": 0.3,
        "peak": -12,
        "layers": [{"file": "metalLatch", "pitch": 0.85}],
    },
    "step-quiet": {
        "length": 0.25,
        "peak": -18,
        "layers": [{"file": "footstep02", "lowpass": 1200}],
    },
    "step-loud": {
        "length": 0.4,
        "peak": -7,
        "layers": [
            {"file": "footstep08", "pitch": 0.9},
            {"file": "bookPlace2", "pitch": 0.9, "volume": -6},
        ],
    },
    # "덜그덕!": 발을 끌다가 고철을 건드린다.
    "step-normal": {
        "length": 0.8,
        "peak": -10,
        "layers": [
            {"file": "footstep04", "pitch": 0.75},
            {
                "file": "metalPot2",
                "at": 0.12,
                "pitch": 0.85,
                "volume": -6,
                "lowpass": 3500,
            },
        ],
    },
    # "쿵!": 휴대폰 스피커는 낮은 소리를 잘 못 내므로 중간 높이의 부딪히는 소리를 섞는다.
    "step-jumper": {
        "length": 0.7,
        "peak": -6,
        "layers": [
            {"file": "doorClose_4", "pitch": 0.75},
            {"file": "bookPlace1", "at": 0.05, "pitch": 0.6},
            {"file": "dropLeather", "at": 0.05, "pitch": 0.7},
        ],
    },
    # "타다닥!": 내 달리기와 헷갈리지 않게 높고 훨씬 빠르게 한다.
    "step-runner": {
        "length": 0.5,
        "peak": -10,
        "layers": [
            {"file": "footstep07", "pitch": 1.5},
            {"file": "footstep07", "at": 0.09, "pitch": 1.6},
            {"file": "footstep07", "at": 0.18, "pitch": 1.45},
            {"file": "footstep07", "at": 0.27, "pitch": 1.6},
        ],
    },
}

SIREN_SECONDS = 2.8
SIREN_PEAK = -10
# 손으로 돌리는 싸이렌은 구멍 수가 다른 두 회전판이 함께 울려 두 음이 난다. 배수는 음의 높이 비율이다.
SIREN_ROTORS = [1, 1.2]
SIREN_LOWEST_PITCH = 170
SIREN_HIGHEST_PITCH = 460
SIREN_RISE_SECONDS = 0.9
SIREN_FALL_START = 1.7
SIREN_HARMONICS = 9
# 폐허에 울려 퍼지는 메아리를 더하고, 귀를 찌르는 높은 음을 줄인다.
SIREN_FILTER = "highpass=f=180,lowpass=f=3200,aecho=0.8:0.7:90|210|370:0.35|0.25|0.15"


def main():
    """모든 효과음을 만들어 저장한다."""
    OUTPUT_FOLDER.mkdir(parents=True, exist_ok=True)
    for name, effect in SOUND_EFFECTS.items():
        source_paths = [
            SOURCE_FOLDER / f"{layer['file']}.ogg" for layer in effect["layers"]
        ]
        mix_filter = create_mix_filter(effect["layers"])
        save_effect(name, source_paths, mix_filter, effect["length"], effect["peak"])

    with tempfile.TemporaryDirectory() as folder:
        siren_path = Path(folder) / "siren.wav"
        write_siren(siren_path)
        siren_filter = f"[0:a]{SIREN_FILTER}"
        save_effect("siren", [siren_path], siren_filter, SIREN_SECONDS, SIREN_PEAK)


def create_mix_filter(layers):
    """소리마다 높낮이, 크기, 시작하는 때를 바꿔 겹치는 ffmpeg 필터를 만든다."""
    parts = [create_layer_filter(index, layer) for index, layer in enumerate(layers)]
    inputs = "".join(f"[layer{index}]" for index in range(len(layers)))
    return ";".join([*parts, f"{inputs}amix=inputs={len(layers)}:normalize=0"])


def create_layer_filter(index, layer):
    """겹칠 소리 하나를 바꾸는 ffmpeg 필터를 만든다."""
    pitched_rate = round(SAMPLE_RATE * layer.get("pitch", 1))
    steps = [
        "aformat=channel_layouts=mono",
        f"aresample={SAMPLE_RATE}",
        TRIM_FILTER,
        f"asetrate={pitched_rate}",
        f"aresample={SAMPLE_RATE}",
        f"volume={layer.get('volume', 0)}dB",
    ]
    if "lowpass" in layer:
        steps.append(f"lowpass=f={layer['lowpass']}")
    steps.append(f"adelay={round(layer.get('at', 0) * 1000)}")
    return f"[{index}:a]{','.join(steps)}[layer{index}]"


def save_effect(name, source_paths, audio_filter, length, peak):
    """길이와 크기를 맞춰 MP3로 저장한다."""
    fade_start = length - FADE_OUT_SECONDS
    cut_filter = f"{audio_filter},atrim=end={length},afade=t=out:st={fade_start}:d={FADE_OUT_SECONDS}"
    gain = peak - measure_peak(source_paths, cut_filter)

    output_path = OUTPUT_FOLDER / f"{name}.mp3"
    encoding = [
        "-map_metadata",
        "-1",
        "-ac",
        "1",
        "-ar",
        str(SAMPLE_RATE),
        "-b:a",
        BIT_RATE,
    ]
    run_ffmpeg(
        source_paths, f"{cut_filter},volume={gain:.2f}dB", [*encoding, str(output_path)]
    )
    print(f"{output_path.name}: {output_path.stat().st_size / 1024:.0f}KB")


def measure_peak(source_paths, audio_filter):
    """가장 큰 순간의 크기(dB)를 잰다."""
    # 정수로 바꾸면 0dB를 넘는 크기가 잘려 잘못 재므로 소수 그대로 잰다.
    measuring_filter = (
        f"{audio_filter},aformat=sample_fmts=flt,astats=measure_perchannel=none"
    )
    result = run_ffmpeg(source_paths, measuring_filter, ["-f", "null", "-"])
    return float(result.stderr.split("Peak level dB:")[1].split()[0])


def run_ffmpeg(source_paths, audio_filter, output_options):
    """ffmpeg로 필터를 적용한다."""
    command = ["ffmpeg", "-y", "-hide_banner"]
    for source_path in source_paths:
        command += ["-i", str(source_path)]
    command += ["-filter_complex", audio_filter, *output_options]
    return subprocess.run(command, check=True, capture_output=True, text=True)


def write_siren(path):
    """음이 올라갔다 내려오는 싸이렌을 WAV 파일로 저장한다."""
    samples = array("h")
    phase = 0
    for index in range(round(SIREN_SECONDS * SAMPLE_RATE)):
        speed = find_siren_speed(index / SAMPLE_RATE)
        pitch = SIREN_LOWEST_PITCH + (SIREN_HIGHEST_PITCH - SIREN_LOWEST_PITCH) * speed
        phase += 2 * math.pi * pitch / SAMPLE_RATE
        # 빨리 돌수록 바람이 세져 소리도 커진다.
        loudness = 0.15 + 0.85 * speed
        samples.append(round(9000 * loudness * mix_rotors(phase)))

    with wave.open(str(path), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(SAMPLE_RATE)
        file.writeframes(samples.tobytes())


def find_siren_speed(seconds):
    """회전판이 도는 빠르기를 0에서 1 사이로 구한다."""
    if seconds < SIREN_RISE_SECONDS:
        # 처음에 빠르게 오르다가 천천히 가장 높은 음에 닿는다.
        return math.sin(math.pi / 2 * seconds / SIREN_RISE_SECONDS)
    if seconds < SIREN_FALL_START:
        return 1

    progress = (seconds - SIREN_FALL_START) / (SIREN_SECONDS - SIREN_FALL_START)
    return math.cos(math.pi / 2 * min(progress, 1))


def mix_rotors(phase):
    """두 회전판의 소리를 더해 -1에서 1 사이의 값을 만든다."""
    total = 0
    for rotor in SIREN_ROTORS:
        for harmonic in range(1, SIREN_HARMONICS + 1):
            total += math.sin(phase * rotor * harmonic) / harmonic**1.3
    return total / (len(SIREN_ROTORS) * 2)


if __name__ == "__main__":
    main()
