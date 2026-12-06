"""One generic Playwright scraper; each site is just configuration."""
from core.models import Listing
from .base import Scraper
from .browser import capture_json
from .mapping import find_items, to_listing


class SiteScraper(Scraper):
    name = "site"
    base_url = ""
    start_urls: list[str] = []
    api_pattern = ""          # regex of the JSON endpoint the site's front-end calls

    def __init__(self, urls=None, headless=None, **browser_kw):
        import os
        if headless is None:
            headless = not os.environ.get("HEADED")
        self.urls = urls or self.start_urls
        self.headless, self.kw = headless, browser_kw

    def fetch(self):
        seen = set()
        for _, payload in capture_json(self.urls, self.api_pattern, self.headless, **self.kw):
            for item in find_items(payload):
                l = to_listing(self.name, item, self.base_url)
                if l and l.source_id not in seen:
                    seen.add(l.source_id); yield l
