"""Turns a free-text Hebrew search ("4 חדרים בתל אביב עד 2.5 מיליון עם מעלית וחניה")
into structured filters."""
import re
from dataclasses import dataclass, field
from .models import FEATURES


@dataclass
class Query:
    city: str | None = None
    rooms_min: float | None = None
    rooms_max: float | None = None
    price_min: int | None = None
    price_max: int | None = None
    size_min: int | None = None
    floor_min: int | None = None
    floor_max: int | None = None
    features: list[str] = field(default_factory=list)
    text: list[str] = field(default_factory=list)   # leftover words


def _num(s: str) -> float:
    return float(s.replace(",", ""))


def _money(num: str, unit: str | None) -> int:
    v = _num(num)
    if unit and "מיליון" in unit:
        v *= 1_000_000
    elif unit and unit.startswith("אלף"):
        v *= 1_000
    elif v < 1000:            # "2.5" alone -> assume millions
        v *= 1_000_000
    return int(v)


NUM = r"(\d[\d,]*(?:\.\d+)?)"
UNIT = r"(\s*(?:מיליון|מליון|אלף|₪|ש\"ח|שקל))?"


def parse(text: str, known_cities: list[str]) -> Query:
    q = Query()
    t = " " + text.strip() + " "

    def cut(m):  # remove matched span so it doesn't remain as free text
        nonlocal t
        t = t[:m.start()] + " " + t[m.end():]

    # spoken forms: "פחות ממיליון 600", "עד מיליון וחצי", "מתחת ל-2 מיליון ו-300"
    LESS = r"(?:בפחות מ|פחות מ|מתחת ל|עד|מקסימום|לא יותר מ)-?\s*"
    if m := re.search(LESS + r"(\d+(?:\.\d+)?)?\s*מיליון\s*(?:ו-?\s*)?(חצי|רבע|\d{2,3})?", t):
        mil = float(m[1] or 1) * 1_000_000
        extra = {"חצי": 500_000, "רבע": 250_000}.get(m[2]) if m[2] and not m[2].isdigit() else (
            int(m[2]) * 1000 if m[2] else 0)
        q.price_max = int(mil + extra); cut(m)

    # price range / max / min
    if q.price_max is None and (m := re.search(rf"(?:בין|מ-?)\s*{NUM}{UNIT}\s*(?:ל-?|עד|-)\s*{NUM}{UNIT}", t)):
        q.price_min = _money(m[1], m[2] or m[4]); q.price_max = _money(m[3], m[4])
        cut(m)
    elif q.price_max is None and (m := re.search(rf"(?:בפחות מ|פחות מ|מתחת ל|עד|מקסימום|לא יותר מ)-?\s*{NUM}{UNIT}", t)):
        q.price_max = _money(m[1], m[2]); cut(m)
    if q.price_max is None and (m := re.search(rf"(?:החל מ|מעל)\s*{NUM}\s*(מיליון|אלף)", t)):
        q.price_min = _money(m[1], m[2]); cut(m)

    # size
    if m := re.search(rf"(?:לפחות|מעל|מ-?)?\s*{NUM}\s*(?:מ\"ר|מטר|מ'ר|מר)", t):
        q.size_min = int(_num(m[1])); cut(m)

    # rooms: "4 חדרים", "3-4 חדרים", "3.5 חד'"
    if m := re.search(rf"{NUM}\s*(?:-|עד|ל)\s*{NUM}\s*(?:חדרים|חד'|חד)", t):
        q.rooms_min, q.rooms_max = _num(m[1]), _num(m[2]); cut(m)
    elif m := re.search(rf"(?:החל מ|מ|לפחות|מעל)-?\s*{NUM}\s*(?:חדרים|חד'|חד)", t):
        q.rooms_min = _num(m[1]); cut(m)
    elif m := re.search(rf"{NUM}\s*(?:חדרים|חד'|חד)\b", t):
        q.rooms_min = q.rooms_max = _num(m[1]); cut(m)

    # floor
    if m := re.search(r"קומה\s*(\d+)\s*(?:ומעלה|\+)", t):
        q.floor_min = int(m[1]); cut(m)
    elif m := re.search(r"קומה\s*(\d+)", t):
        q.floor_min = q.floor_max = int(m[1]); cut(m)
    elif "קומת קרקע" in t:
        q.floor_min = q.floor_max = 0; t = t.replace("קומת קרקע", " ")
    elif "קומה גבוהה" in t:
        q.floor_min = 5; t = t.replace("קומה גבוהה", " ")

    # city (longest match first; allow ב/ל prefix)
    for c in sorted(known_cities, key=len, reverse=True):
        if m := re.search(rf"(?<![\w\"])[בלמ]?{re.escape(c)}(?![\w\"])", t):
            q.city = c; cut(m); break

    # features
    for f, kws in FEATURES.items():
        for k in kws:
            if m := re.search(rf"(?<![\w\"])ו?{re.escape(k)}(?![\w\"])", t):
                q.features.append(f); cut(m); break

    stop = {"דירה", "דירת", "למכירה", "עם", "ו", "עד", "של", "את", "ב", "ל", "מחפש", "מחפשת", "רוצה", "החל", "כולל", "בפחות", "פחות", "מתחת", "מעל", "לפחות"}
    q.text = [w for w in re.split(r"\s+", t) if w and w not in stop]
    return q
