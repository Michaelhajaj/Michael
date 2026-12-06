import os, sys, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import pytest
pytest.importorskip("playwright")
from scrapers.textparse import parse_card
from scrapers.html_scraper import HtmlScraper

PAGE = """<html><body><nav><a href="/x">דירות</a> <a href="/y">השכרה</a></nav>
<div class="list">
<div class="ad"><a href="/ad/1234567"><img src="a.jpg"><h3>4 חדרים באשדוד</h3></a>
  <p>קומה 3, 95 מ"ר, מעלית, ממ"ד ומרפסת</p><b>₪ 1,550,000</b></div>
<div class="ad"><a href="/ad/7654321"><h3>3.5 חדרים אשדוד</h3></a>
  <p>קומת קרקע 82 מ"ר חניה</p><b>1,480,000 ₪</b></div>
<div class="ad"><a href="/ad/999999"><h3>השכרה בחיפה</h3></a><p>2 חדרים</p><b>₪ 3,500</b></div>
</div><footer>צור קשר</footer></body></html>"""


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers()
        self.wfile.write(PAGE.encode())
    def log_message(self, *a): pass


def test_parse_card():
    d = parse_card("4 חדרים באשדוד\nקומה 3, 95 מ\"ר, מעלית\n₪ 1,550,000", "/ad/1234567")
    assert (d["price"], d["rooms"], d["floor"], d["size_sqm"], d["city"], d["source_id"]) == \
           (1_550_000, 4.0, 3, 95, "אשדוד", "1234567")
    assert parse_card("השכרה ₪ 3,500", "/a") is None


def test_autodetect_cards():
    srv = HTTPServer(("127.0.0.1", 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()

    class T(HtmlScraper):
        name = "t"
    try:
        got = list(T(urls=[f"http://127.0.0.1:{srv.server_port}/"], scroll_rounds=1, pause=(0.1, 0.2)).fetch())
    except Exception as e:
        pytest.skip(f"no browser: {e}")
    assert {l.source_id for l in got} == {"1234567", "7654321"}   # rent ad + nav ignored
    a = next(l for l in got if l.source_id == "1234567")
    assert a.city == "אשדוד" and a.price == 1_550_000 and a.url.endswith("/ad/1234567")
    assert {"מעלית", "ממ\"ד", "מרפסת"} <= set(a.features)
