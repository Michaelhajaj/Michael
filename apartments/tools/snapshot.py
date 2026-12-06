"""Save the rendered HTML + a screenshot of a page, to fit a scraper to it.

    python tools/snapshot.py "https://www.komo.co.il/code/nadlan/apartments-for-sale.asp"
Then send me snapshot.html (or just the first 2-3 ad cards from DevTools) - no personal data needed.
"""
import os, sys
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(headless=False, executable_path=os.environ.get("CHROMIUM_PATH") or None)
    page = b.new_context(locale="he-IL", timezone_id="Asia/Jerusalem").new_page()
    page.goto(sys.argv[1])
    input("Set the filters you want (city, rooms...), scroll, then press Enter... ")
    open("snapshot.html", "w", encoding="utf-8").write(page.content())
    page.screenshot(path="snapshot.png", full_page=True)
    print("saved snapshot.html, snapshot.png, current URL:", page.url)
    b.close()
