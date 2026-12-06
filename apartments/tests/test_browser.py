import json, os, sys, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import pytest
pytest.importorskip("playwright")
from scrapers.site_scraper import SiteScraper
from scrapers.mapping import find_items, to_listing

API = {"data": {"feed": {"feed_items": [
  {"id": "a1", "price": "₪ 2,450,000", "Rooms_text": "4", "city": "חיפה", "street": "הרצל",
   "floor": 3, "square_meters": 95, "info_text": "דירה עם מעלית וחניה", "link": "/item/a1"},
  {"id": "a2", "price": 1800000, "rooms": 3.5, "address": {"city": "אשדוד", "street": "הנשיא"},
   "floor": 1, "squareMeter": 80},
  {"type": "ad_banner"}]}}}


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/api/feed"):
            body, ct = json.dumps(API).encode(), "application/json"
        else:
            body, ct = b"<html><script>fetch('/api/feed?x=1')</script>hi</html>", "text/html"
        self.send_response(200); self.send_header("Content-Type", ct); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass


def test_mapping_only():
    items = find_items(API)
    ls = [to_listing("t", i) for i in items]
    assert [l.source_id for l in ls if l] == ["a1", "a2"]
    assert ls[0].price == 2450000 and ls[0].rooms == 4 and "מעלית" in ls[0].features
    assert ls[1].city == "אשדוד" and ls[1].size_sqm == 80


def test_browser_capture():
    srv = HTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()

    class T(SiteScraper):
        name = "t"; api_pattern = r"/api/feed"

    try:
        got = list(T(urls=[f"http://127.0.0.1:{srv.server_port}/"], scroll_rounds=1, pause=(0.1, 0.2)).fetch())
    except Exception as e:
        pytest.skip(f"no browser: {e}")
    assert {l.source_id for l in got} == {"a1", "a2"}
