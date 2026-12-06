"""Pull listing fields out of the visible Hebrew text of an ad card."""
import hashlib, re

CITIES = """תל אביב|ירושלים|חיפה|ראשון לציון|פתח תקווה|אשדוד|נתניה|באר שבע|בני ברק|חולון|רמת גן|אשקלון|רחובות|בת ים|בית שמש|כפר סבא|הרצליה|חדרה|מודיעין|נס ציונה|לוד|רעננה|רמלה|רמת השרון|גבעתיים|קריית גת|קריית אתא|קריית מוצקין|קריית ביאליק|קריית ים|נהריה|עכו|אילת|טבריה|צפת|עפולה|נצרת|כרמיאל|יבנה|אור יהודה|אלעד|מבשרת ציון|גן יבנה|קריית מלאכי|שדרות|אופקים|נתיבות|דימונה|ערד|הוד השרון|קריית אונו|יהוד|גדרה|מעלה אדומים|ביתר עילית|מודיעין עילית|זכרון יעקב|קיסריה|טירת כרמל|נשר|יוקנעם|נוף הגליל|קריית שמונה|מגדל העמק|עומר|להבים|ראש העין|אור עקיבא|פרדס חנה|בנימינה""".split("|")

PRICE = re.compile(r"(?:₪|ש\"ח|שח)\s*(\d[\d,]{3,})|(\d[\d,]{3,})\s*(?:₪|ש\"ח|שח)")
ROOMS = re.compile(r"(\d+(?:\.\d)?)\s*חדר")
SIZE = re.compile(r"(\d{2,4})\s*(?:מ\"ר|מ'ר|מ״ר|מטר)")
FLOOR = re.compile(r"קומה\s*(\d+)")


def parse_card(text: str, href: str = "") -> dict | None:
    text = re.sub(r"[ \t]+", " ", text).strip()
    prices = [int((m[1] or m[2]).replace(",", "")) for m in PRICE.finditer(text)]
    prices = [p for p in prices if p >= 100_000]            # drop rents / small numbers
    if not prices:
        return None
    rooms, size, floor = ROOMS.search(text), SIZE.search(text), FLOOR.search(text)
    city = next((c for c in sorted(CITIES, key=len, reverse=True)
                 if re.search(rf"(?<![\w\"])[בלמ]?{c}(?![\w\"])", text)), "")
    m = re.search(r"(\d{5,})", href)
    sid = m[1] if m else hashlib.sha1(href.encode()).hexdigest()[:12]
    return dict(source_id=sid, price=prices[0], city=city,
                rooms=float(rooms[1]) if rooms else None,
                size_sqm=int(size[1]) if size else None,
                floor=0 if "קומת קרקע" in text else (int(floor[1]) if floor else None),
                title=text.split("\n")[0][:120], description=" ".join(text.split())[:600])
