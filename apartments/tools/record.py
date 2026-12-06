"""Open a site in a visible browser, let YOU search/browse, and save every JSON response
it loads to ./captures/. Send me captures/_index.txt + the biggest listing file and I'll
fit the field mapping exactly.

    python tools/record.py "https://www.yad2.co.il/realestate/forsale"
"""
import json, os, re, sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
os.makedirs("captures", exist_ok=True)
index, n = open("captures/_index.txt", "w", encoding="utf-8"), 0

with sync_playwright() as p:
    b = p.chromium.launch(headless=False, executable_path=os.environ.get("CHROMIUM_PATH") or None)
    ctx = b.new_context(locale="he-IL", timezone_id="Asia/Jerusalem")
    page = ctx.new_page()

    def on_resp(r):
        global n
        try:
            if r.request.resource_type in ("xhr", "fetch") and "json" in (r.headers.get("content-type") or ""):
                data = r.json(); n += 1
                fn = f"captures/{n:03d}.json"
                json.dump(data, open(fn, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
                index.write(f"{fn}\t{len(json.dumps(data))}\t{r.url}\n"); index.flush()
                print("saved", fn, r.url[:100])
        except Exception:
            pass

    page.on("response", on_resp)
    page.goto(url)
    input("Search / scroll in the browser window, then press Enter here to finish... ")
    b.close()
