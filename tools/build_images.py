"""art 폴더의 SVG 원본을 게임이 쓰는 WebP 그림과 PNG 아이콘으로 바꾼다."""

import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import Browser, Page, sync_playwright

PROJECT_FOLDER = Path(__file__).resolve().parent.parent
ART_FOLDER = PROJECT_FOLDER / "art"
IMAGE_FOLDER = PROJECT_FOLDER / "img"
WEBP_QUALITY = 86
# 인트로는 그림을 화면 가득 보여 주므로 흐려지지 않게 따로 크게 뽑는다.
INTRO_FOLDER = PROJECT_FOLDER / "intro" / "images"
INTRO_IMAGE_NAMES = ["player", "normal", "jumper", "runner", "siren"]
INTRO_IMAGE_SCALE = 3
# 감염 장면도 화면 가득 보여 준다. 장면에 나오는 좀비는 게임 그림의 원본을 함께 쓴다.
INFECTION_FOLDER = IMAGE_FOLDER / "infection"
INFECTION_ZOMBIE_NAMES = ["normal", "runner"]
INFECTION_IMAGE_SCALE = 3
# 엔딩은 주인공의 앞모습만 게임 그림의 원본을 함께 쓴다.
ENDING_FOLDER = IMAGE_FOLDER / "ending"
ENDING_SHARED_NAMES = ["player"]
ENDING_IMAGE_SCALE = 3
# 아이콘은 WebP를 못 읽는 기기가 있어 PNG로 뽑는다. (원본 이름, 저장할 이름, 한 변의 픽셀 수)
ICON_FOLDER = IMAGE_FOLDER / "icon"
ICONS = [
    ("icon", "icon-512", 512),
    ("icon", "icon-192", 192),
    ("icon", "apple-touch-icon", 180),
    ("favicon", "favicon", 96),
]
# 가장 큰 SVG도 잘리지 않고 한 화면에 들어가는 크기다.
PAGE_SIZE = {"width": 1100, "height": 1100}
PAGE_STYLE = "<style>body { margin: 0 } svg { display: block }</style>"


def render_svg(page: Page, svg_path: Path) -> Image.Image:
    """SVG 하나를 투명한 배경의 그림으로 그린다."""
    # 질감 필터를 제대로 그리는 것은 브라우저뿐이라 변환에도 브라우저를 쓴다.
    page.set_content(PAGE_STYLE + svg_path.read_text(encoding="utf-8"))
    screenshot = page.locator("svg").first.screenshot(omit_background=True)
    return Image.open(io.BytesIO(screenshot))


def save_images(
    browser: Browser, svg_paths: list[Path], folder: Path, scale: int
) -> None:
    """SVG 여러 개를 정한 배율의 WebP로 폴더에 저장한다."""
    folder.mkdir(exist_ok=True)
    page = browser.new_page(viewport=PAGE_SIZE, device_scale_factor=scale)

    for svg_path in svg_paths:
        image_path = folder / f"{svg_path.stem}.webp"
        render_svg(page, svg_path).save(image_path, quality=WEBP_QUALITY)
        print(f"{svg_path.name} -> {image_path.relative_to(PROJECT_FOLDER)}")

    page.close()


def save_icons(browser: Browser) -> None:
    """홈 화면과 브라우저 탭의 아이콘을 크기별 PNG로 저장한다."""
    ICON_FOLDER.mkdir(exist_ok=True)
    page = browser.new_page(viewport=PAGE_SIZE)

    for source_name, icon_name, size in ICONS:
        icon_path = ICON_FOLDER / f"{icon_name}.png"
        icon = render_svg(page, ART_FOLDER / "icon" / f"{source_name}.svg")
        icon.resize((size, size), Image.Resampling.LANCZOS).save(
            icon_path, optimize=True
        )
        print(f"{source_name}.svg -> {icon_path.relative_to(PROJECT_FOLDER)}")

    page.close()


def build_images() -> None:
    """게임용 그림, 인트로, 감염 장면, 엔딩의 큰 그림, 아이콘을 모두 저장한다."""
    shared_paths = [ART_FOLDER / f"{name}.svg" for name in INTRO_IMAGE_NAMES]
    # 인트로에만 쓰는 그림은 게임용 폴더에 섞이지 않게 따로 둔다.
    intro_paths = shared_paths + sorted((ART_FOLDER / "intro").glob("*.svg"))

    zombie_paths = [ART_FOLDER / f"{name}.svg" for name in INFECTION_ZOMBIE_NAMES]
    infection_paths = zombie_paths + sorted((ART_FOLDER / "infection").glob("*.svg"))

    shared_ending_paths = [ART_FOLDER / f"{name}.svg" for name in ENDING_SHARED_NAMES]
    ending_paths = shared_ending_paths + sorted((ART_FOLDER / "ending").glob("*.svg"))

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        save_images(browser, sorted(ART_FOLDER.glob("*.svg")), IMAGE_FOLDER, scale=1)
        save_images(browser, intro_paths, INTRO_FOLDER, INTRO_IMAGE_SCALE)
        save_images(
            browser, infection_paths, INFECTION_FOLDER, INFECTION_IMAGE_SCALE
        )
        save_images(browser, ending_paths, ENDING_FOLDER, ENDING_IMAGE_SCALE)
        save_icons(browser)
        browser.close()


if __name__ == "__main__":
    build_images()
