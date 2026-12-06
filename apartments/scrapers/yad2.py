"""Yad2 adapter - EXPERIMENTAL / UNTESTED.

Written without network access to yad2.co.il, so the endpoint and field names below
are best guesses and must be verified against the live site (open DevTools -> Network,
filter by Fetch/XHR while searching for apartments, and copy the real request).
Yad2 uses bot protection, so expect to need a browser-based fetcher (Playwright),
proxies, or an official/commercial data feed. Check the site's terms of use first.
"""
import json, urllib.request
from core.models import Listing
from .base import Scraper

ENDPOINT = "https://gw.yad2.co.il/feed-search-legacy/realestate/forsale?{params}"


class Yad2Scraper(Scraper):
    name = "yad2"

    def __init__(self, params="", fetcher=None):
        self.params, self.fetcher = params, fetcher or self._http

    def _http(self, url):
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        return json.load(urllib.request.urlopen(req, timeout=20))

    def fetch(self):
        data = self.fetcher(ENDPOINT.format(params=self.params))
        for it in data.get("data", {}).get("feed", {}).get("feed_items", []):
            if "id" not in it:
                continue
            yield Listing(
                source="yad2", source_id=str(it["id"]),
                url=f"https://www.yad2.co.il/item/{it.get('link_token') or it['id']}",
                city=it.get("city", ""), neighborhood=it.get("neighborhood", ""),
                street=it.get("street", ""), rooms=_f(it.get("Rooms_text") or it.get("rooms")),
                floor=_i(it.get("floor")), size_sqm=_i(it.get("square_meters")),
                price=_i(it.get("price")), title=it.get("title_1", ""),
                description=it.get("info_text", ""))


def _f(v):
    try: return float(v)
    except (TypeError, ValueError): return None

def _i(v):
    f = _f(v); return int(f) if f is not None else None
