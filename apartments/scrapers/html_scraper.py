"""Playwright scraper for server-rendered sites: auto-detects ad cards in the DOM
(an element with a price + a link + some text), or uses `card_selector` if you set one."""
import os, random, time
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
from core.models import Listing
from .base import Scraper
from .browser import UA
from .textparse import parse_card

JS = """(sel) => {
  const priceRx = /(₪|ש"ח)\\s*\\d[\\d,]{3,}|\\d[\\d,]{3,}\\s*(₪|ש"ח)/;
  let cards = [];
  if (sel) cards = [...document.querySelectorAll(sel)];
  else {
    const seen = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (el.children.length > 3 || !priceRx.test(el.textContent) || el.textContent.length > 60) continue;
      let c = el;
      while (c.parentElement && c.parentElement !== document.body &&
             !(c.querySelector('a[href]') || c.closest('a[href]')) ) c = c.parentElement;
      while (c.parentElement && c.parentElement !== document.body &&
             c.innerText.length < 25) c = c.parentElement;
      if (!seen.has(c)) { seen.add(c); cards.push(c); }
    }
    // keep only the most common card signature (drops banners/menus)
    const sig = c => c.tagName + '.' + c.className;
    const count = {}; cards.forEach(c => count[sig(c)] = (count[sig(c)] || 0) + 1);
    const top = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    cards = cards.filter(c => sig(c) === top);
  }
  return cards.map(c => {
    const a = c.tagName === 'A' ? c : (c.querySelector('a[href]') || c.closest('a[href]'));
    const img = c.querySelector('img');
    return {text: c.innerText, href: a ? a.getAttribute('href') : '', img: img ? img.src : ''};
  });
}"""


class HtmlScraper(Scraper):
    name = "html"
    base_url = ""
    start_urls: list[str] = []
    card_selector = ""
    page_param = ""          # e.g. "page" -> appends ?page=2,3.. when pages > 1

    def __init__(self, urls=None, pages=1, headless=None, scroll_rounds=3, pause=(1.5, 3.5)):
        self.urls, self.pages, self.scroll_rounds, self.pause = urls or self.start_urls, pages, scroll_rounds, pause
        self.headless = (not os.environ.get("HEADED")) if headless is None else headless

    def _urls(self):
        for u in self.urls:
            for n in range(1, self.pages + 1):
                yield u if n == 1 or not self.page_param else f"{u}{'&' if '?' in u else '?'}{self.page_param}={n}"

    def fetch(self):
        seen = set()
        with sync_playwright() as p:
            b = p.chromium.launch(headless=self.headless,
                                  executable_path=os.environ.get("CHROMIUM_PATH") or None)
            page = b.new_context(locale="he-IL", timezone_id="Asia/Jerusalem", user_agent=UA).new_page()
            for url in self._urls():
                page.goto(url, wait_until="domcontentloaded", timeout=45000)
                for _ in range(self.scroll_rounds):
                    page.mouse.wheel(0, 2500); time.sleep(random.uniform(*self.pause))
                for c in page.evaluate(JS, self.card_selector or None):
                    d = parse_card(c["text"], c["href"])
                    if not d or d["source_id"] in seen:
                        continue
                    seen.add(d["source_id"])
                    yield Listing(source=self.name, url=urljoin(url, c["href"] or ""),
                                  image=c["img"], **d)
            b.close()
