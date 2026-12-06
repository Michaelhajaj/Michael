"""Playwright helper: open a page like a real Israeli user and capture the JSON
responses the site's own front-end fetches (much sturdier than scraping HTML)."""
import os, random, re, time
from playwright.sync_api import sync_playwright

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


def capture_json(urls, pattern=r"", headless=True, scroll_rounds=4, pause=(1.5, 3.5),
                 proxy=None, user_data_dir=None):
    """Visit each url, return [(response_url, parsed_json)] for responses whose
    URL matches `pattern` (regex). Set CHROMIUM_PATH to use a specific browser binary.
    user_data_dir keeps cookies between runs (helps after solving a captcha once)."""
    rx = re.compile(pattern)
    found = []
    with sync_playwright() as p:
        kw = dict(headless=headless, executable_path=os.environ.get("CHROMIUM_PATH") or None)
        if proxy:
            kw["proxy"] = {"server": proxy}
        ctx_kw = dict(locale="he-IL", timezone_id="Asia/Jerusalem", user_agent=UA,
                      viewport={"width": 1366, "height": 850})
        if user_data_dir:
            ctx = p.chromium.launch_persistent_context(user_data_dir, **kw, **ctx_kw)
            browser = None
        else:
            browser = p.chromium.launch(**kw)
            ctx = browser.new_context(**ctx_kw)

        def on_response(r):
            try:
                if r.request.resource_type in ("xhr", "fetch") and rx.search(r.url) \
                        and "json" in (r.headers.get("content-type") or ""):
                    found.append((r.url, r.json()))
            except Exception:
                pass

        page = ctx.new_page()
        page.on("response", on_response)
        for url in urls:
            page.goto(url, wait_until="domcontentloaded", timeout=45000)
            for _ in range(scroll_rounds):           # trigger lazy loading / infinite scroll
                page.mouse.wheel(0, 2500)
                time.sleep(random.uniform(*pause))
        ctx.close()
        if browser:
            browser.close()
    return found
