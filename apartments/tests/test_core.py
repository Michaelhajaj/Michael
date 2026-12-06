import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from core.db import DB
from core.search import search
from crawl import crawl

db = DB(":memory:"); crawl(db, ["demo"])


def s(t): return search(db, t)


def test_parse_and_filter():
    r = s("4 חדרים בתל אביב עד 4 מיליון עם מעלית וחניה")
    q = r["query"]
    assert q["city"] == "תל אביב" and q["rooms_min"] == 4 and q["price_max"] == 4_000_000
    assert set(q["features"]) == {"מעלית", "חניה"}
    assert r["count"] == 1                      # yad2 + madlan duplicates merged
    assert len(r["results"][0]["links"]) == 2


def test_price_formats():
    assert s("עד 1.5 מיליון")["count"] == 1


def test_misc():
    assert s("קומת קרקע עם גינה")["count"] == 1
    assert s("3-4 חדרים")["count"] >= 3
    assert s("חיפה")["results"][0]["city"] == "חיפה"
    assert s("עד 2,500,000 ₪")["count"] == 3
    assert s("לפחות 100 מ\"ר")["count"] == 3   # merged: dizengoff, jerusalem, beer sheva
    assert s("בירושלים עם מחסן")["count"] == 1


def test_spoken_hebrew():
    from core.query import parse
    q = parse('דירה באשדוד החל מ3 חדרים כולל ממד ומרפסת מעל 80 מ"ר בפחות ממיליון 600', ["אשדוד"])
    assert (q.city, q.rooms_min, q.rooms_max, q.size_min, q.price_max) == ("אשדוד", 3, None, 80, 1_600_000)
    assert set(q.features) == {"ממ\"ד", "מרפסת"} and q.text == []
    assert parse("עד מיליון וחצי", []).price_max == 1_500_000
