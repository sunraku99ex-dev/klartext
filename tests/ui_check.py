"""Manual end-to-end check: python tests/ui_check.py http://localhost:4173 (needs patchright + Chrome)."""
import asyncio, sys, pathlib
from patchright.async_api import async_playwright

DOCS = pathlib.Path(__file__).resolve().parent.parent / "docs"

async def main(url):
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True, channel="chrome")
        pg = await b.new_page(viewport={"width": 1280, "height": 900}, color_scheme="dark")
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(url)
        await pg.click("text=Letter from an office")
        await pg.click("text=Simplify & translate")
        await pg.wait_for_selector(".output .text", timeout=240000)
        await pg.wait_for_function("!document.querySelector('button.primary').disabled")
        for sel in [".card:first-of-type .stats", ".output"]:
            for el in await pg.query_selector_all(sel):
                print((await el.inner_text())[:900], "\n---")
        await pg.screenshot(path=str(DOCS / "screenshot.png"), full_page=True)
        await pg.set_viewport_size({"width": 390, "height": 844})
        await pg.screenshot(path=str(DOCS / "mobile.png"), full_page=True)
        print("PAGE ERRORS:", errors)
        await b.close()

asyncio.run(main(sys.argv[1]))
