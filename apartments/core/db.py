import json, sqlite3, time
from .models import Listing

SCHEMA = """
CREATE TABLE IF NOT EXISTS listings(
  source TEXT, source_id TEXT, fingerprint TEXT, url TEXT,
  city TEXT, neighborhood TEXT, street TEXT, rooms REAL, floor INTEGER,
  size_sqm INTEGER, price INTEGER, title TEXT, description TEXT,
  features TEXT, image TEXT, first_seen REAL, last_seen REAL,
  PRIMARY KEY(source, source_id));
CREATE INDEX IF NOT EXISTS ix_fp ON listings(fingerprint);
CREATE INDEX IF NOT EXISTS ix_city ON listings(city);
"""


class DB:
    def __init__(self, path="apartments.db"):
        self.conn = sqlite3.connect(path, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)

    def upsert(self, l: Listing) -> bool:
        """Returns True if new."""
        now = time.time()
        exists = self.conn.execute(
            "SELECT 1 FROM listings WHERE source=? AND source_id=?",
            (l.source, l.source_id)).fetchone()
        vals = (l.fingerprint, l.url, l.city, l.neighborhood, l.street, l.rooms,
                l.floor, l.size_sqm, l.price, l.title, l.description,
                json.dumps(l.features, ensure_ascii=False), l.image)
        if exists:
            self.conn.execute(
                """UPDATE listings SET fingerprint=?,url=?,city=?,neighborhood=?,street=?,
                rooms=?,floor=?,size_sqm=?,price=?,title=?,description=?,features=?,image=?,
                last_seen=? WHERE source=? AND source_id=?""",
                vals + (now, l.source, l.source_id))
        else:
            self.conn.execute(
                "INSERT INTO listings VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (l.source, l.source_id) + vals + (now, now))
        self.conn.commit()
        return not exists

    def cities(self) -> list[str]:
        return [r[0] for r in self.conn.execute(
            "SELECT DISTINCT city FROM listings WHERE city!=''")]

    def rows(self, sql, params=()):
        return self.conn.execute(sql, params).fetchall()
