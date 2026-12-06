"""Sample data so the platform runs end-to-end without touching real sites."""
from core.models import Listing
from .base import Scraper

DATA = [
 ("yad2","1","תל אביב","לב העיר","דיזנגוף",4,3,100,3_900_000,"דירה מרווחת, מעלית, חניה ומרפסת שמש"),
 ("madlan","77","תל אביב","לב העיר","דיזנגוף",4,3,101,3_890_000,"דירת 4 חדרים משופצת עם מעלית, מרפסת וחניה"),   # duplicate of the above
 ("yad2","2","תל אביב","פלורנטין","וולפסון",3,1,70,2_400_000,"דירה קטנה וחמודה, מזגן"),
 ("komo","3","חיפה","הדר","הרצל",4,2,95,1_700_000,"ממ\"ד ומעלית, קרוב לתחבורה ציבורית"),
 ("yad2","4","ירושלים","רחביה","אבן עזרא",5,4,130,5_200_000,"פנטהאוז עם מרפסת גדולה, חניה ומחסן"),
 ("madlan","5","רמת גן","הבורסה","ז'בוטינסקי",3.5,6,85,2_650_000,"קומה גבוהה, מעלית, ממד"),
 ("yad2","6","באר שבע","רמות","רגר",4,0,105,1_350_000,"קומת קרקע עם גינה ומחסן"),
]


class DemoScraper(Scraper):
    name = "demo"

    def fetch(self):
        for src, sid, city, hood, street, rooms, floor, size, price, desc in DATA:
            yield Listing(source=src, source_id=sid, url=f"https://example.com/{src}/{sid}",
                          city=city, neighborhood=hood, street=street, rooms=rooms,
                          floor=floor, size_sqm=size, price=price,
                          title=f"{rooms} חדרים ב{street}", description=desc)
