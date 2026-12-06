import json, os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs
from core.db import DB
from core.search import search
from crawl import crawl

db = DB(os.environ.get("APT_DB", "apartments.db"))
WEB = os.path.join(os.path.dirname(__file__), "web")


class H(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype):
        self.send_response(code); self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body))); self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/search":
            q = parse_qs(u.query).get("q", [""])[0]
            self._send(200, json.dumps(search(db, q), ensure_ascii=False).encode(),
                       "application/json; charset=utf-8")
        else:
            self._send(200, open(os.path.join(WEB, "index.html"), "rb").read(),
                       "text/html; charset=utf-8")

    def log_message(self, *a): pass


if __name__ == "__main__":
    if not db.cities():
        crawl(db, ["demo"])
    port = int(os.environ.get("PORT", 8000))
    print(f"http://localhost:{port}")
    ThreadingHTTPServer(("0.0.0.0", port), H).serve_forever()
