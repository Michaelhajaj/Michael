"""Tolerant JSON -> Listing mapping. Real sites rename fields; instead of hard-coding
one structure we flatten each item and look for well-known key names."""
import re
from core.models import Listing

HINTS = {"price", "rooms", "city", "floor", "street", "square_meters", "squaremeter", "area"}

CANDIDATES = {
    "id": ["id", "token", "link_token", "orderid", "adnumber", "listingid", "bulletinid"],
    "price": ["price", "askingprice", "priceils", "amount"],
    "rooms": ["rooms", "rooms_text", "roomscount", "numberofrooms", "beds"],
    "floor": ["floor", "floornumber", "row_1_floor"],
    "size_sqm": ["square_meters", "squaremeter", "squaremeters", "area", "size", "buildingarea", "sqm"],
    "city": ["city", "cityname", "city_text"],
    "neighborhood": ["neighborhood", "neighborhoodname", "hood", "area_text"],
    "street": ["street", "streetname", "address", "title_2"],
    "title": ["title", "title_1", "headline", "name"],
    "description": ["description", "info_text", "text", "remarks", "details"],
    "url": ["url", "link", "permalink", "href"],
    "image": ["image", "img_url", "imageurl", "cover", "mainimage", "thumbnail"],
}


def flatten(d, prefix=""):
    out = {}
    if isinstance(d, dict):
        for k, v in d.items():
            out.update(flatten(v, f"{prefix}{k}."))
    elif isinstance(d, list):
        if d and not isinstance(d[0], (dict, list)):
            out[prefix.rstrip(".")] = d[0]          # first element of scalar lists (e.g. images)
        elif d:
            out.update(flatten(d[0], prefix))
    else:
        out[prefix.rstrip(".")] = d
    return out


def pick(flat, names):
    best = None
    for path, v in flat.items():
        if v in (None, "", [], {}):
            continue
        if path.split(".")[-1].lower() in names:
            rank = (names.index(path.split(".")[-1].lower()), path.count("."))
            if best is None or rank < best[0]:
                best = (rank, v)
    return best[1] if best else None


def num(v):
    if v is None:
        return None
    if isinstance(v, (int, float)):
        return float(v)
    m = re.search(r"\d[\d,]*(?:\.\d+)?", str(v))
    return float(m[0].replace(",", "")) if m else None


def text(v):
    return str(v).strip() if v is not None and not isinstance(v, (dict, list)) else ""


def find_items(payload):
    """Locate the list of listing dicts anywhere in a JSON payload."""
    best = []

    def walk(x):
        nonlocal best
        if isinstance(x, list):
            dicts = [i for i in x if isinstance(i, dict)]
            if dicts and sum(len(HINTS & {k.lower() for k in flatten(i)} ) >= 2 for i in dicts) >= len(dicts) / 2:
                if len(dicts) > len(best):
                    best = dicts
            for i in x:
                walk(i)
        elif isinstance(x, dict):
            for v in x.values():
                walk(v)
    walk(payload)
    return best


def to_listing(source, item, base_url="") -> Listing | None:
    f = flatten(item)
    g = {k: pick(f, c) for k, c in CANDIDATES.items()}
    sid, price = text(g["id"]), num(g["price"])
    if not sid or price is None:
        return None
    url = text(g["url"])
    if url and url.startswith("/"):
        url = base_url.rstrip("/") + url
    fl, sz, rooms = num(g["floor"]), num(g["size_sqm"]), num(g["rooms"])
    return Listing(source=source, source_id=sid, url=url or base_url, city=text(g["city"]),
                   neighborhood=text(g["neighborhood"]), street=text(g["street"]),
                   rooms=rooms, floor=int(fl) if fl is not None else None,
                   size_sqm=int(sz) if sz is not None else None, price=int(price),
                   title=text(g["title"]), description=text(g["description"]),
                   image=text(g["image"]))
