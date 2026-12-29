"""art 폴더의 SVG 원본을 게임이 쓰는 img 폴더의 WebP 그림으로 바꾼다."""

import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import Page, sync_playwright

PROJECT_FOLDER = Path(__file__).resolve().parent.parent
ART_FOLDER = PROJECT_FOLDER / "art"
IMAGE_FOLDER = PROJECT_FOLDER / "img"
WEBP_QUALITY = 86
# 가장 큰 SVG도 잘리지 않고 한 화면에 들어가는 크기다.
PAGE_SIZE = {"width": 1100, "height": 1100}
PAGE_STYLE = "<style>body { margin: 0 } svg { display: block }</style>"


def render_svg(page: Page, svg_path: Path) -> Image.Image:
    """SVG 하나를 투명한 배경의 그림으로 그린다."""
    # 질감 필터를 제대로 그리는 것은 브라우저뿐이라 변환에도 브라우저를 쓴다.
    page.set_content(PAGE_STYLE + svg_path.read_text(encoding="utf-8"))
    screenshot = page.locator("svg").first.screenshot(omit_background=True)
    return Image.open(io.BytesIO(screenshot))


def build_images() -> None:
    """모든 SVG 원본을 WebP로 저장한다."""
    IMAGE_FOLDER.mkdir(exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport=PAGE_SIZE)

        for svg_path in sorted(ART_FOLDER.glob("*.svg")):
            image_path = IMAGE_FOLDER / f"{svg_path.stem}.webp"
            render_svg(page, svg_path).save(image_path, quality=WEBP_QUALITY)
            print(f"{svg_path.name} -> {image_path.name}")

        browser.close()


if __name__ == "__main__":
    build_images()
