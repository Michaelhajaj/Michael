import json
from .db import DB
from .query import Query, parse


def search(db: DB, text: str, limit: int = 50) -> dict:
    q = parse(text, db.cities())
    where, p = ["1=1"], []

    def add(cond, *vals):
        where.append(cond); p.extend(vals)

    if q.city: add("city=?", q.city)
    if q.rooms_min is not None: add("rooms>=?", q.rooms_min)
    if q.rooms_max is not None: add("rooms<=?", q.rooms_max)
    if q.price_min is not None: add("price>=?", q.price_min)
    if q.price_max is not None: add("price<=?", q.price_max)
    if q.size_min is not None: add("size_sqm>=?", q.size_min)
    if q.floor_min is not None: add("floor>=?", q.floor_min)
    if q.floor_max is not None: add("floor<=?", q.floor_max)
    for f in q.features:
        add("features LIKE ?", f'%{json.dumps(f, ensure_ascii=False)[1:-1]}%')
    for w in q.text:
        add("(title||' '||description||' '||street||' '||neighborhood) LIKE ?", f"%{w}%")

    rows = db.rows(f"SELECT * FROM listings WHERE {' AND '.join(where)} "
                   "ORDER BY price ASC", p)
    # merge duplicates: same apartment on several sites -> one result, many links
    merged: dict[str, dict] = {}
    for r in rows:
        d = dict(r); d["features"] = json.loads(d["features"])
        link = {"source": d["source"], "url": d["url"]}
        if d["fingerprint"] in merged:
            merged[d["fingerprint"]]["links"].append(link)
        else:
            d["links"] = [link]; merged[d["fingerprint"]] = d
    results = list(merged.values())[:limit]
    return {"query": q.__dict__, "count": len(merged), "results": results}
