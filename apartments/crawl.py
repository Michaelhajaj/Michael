import sys
from core.db import DB
from scrapers.demo import DemoScraper
from scrapers.yad2 import Yad2Scraper
from scrapers.madlan import MadlanScraper
from scrapers.komo import KomoScraper

SCRAPERS = {"demo": DemoScraper, "yad2": Yad2Scraper, "madlan": MadlanScraper, "komo": KomoScraper}   # add madlan, komo, ... here


def crawl(db: DB, names):
    for n in names:
        new = total = 0
        try:
            for l in SCRAPERS[n]().fetch():
                total += 1; new += db.upsert(l)
        except Exception as e:
            print(f"[{n}] failed: {e}"); continue
        print(f"[{n}] {total} listings, {new} new")


if __name__ == "__main__":
    crawl(DB(), sys.argv[1:] or ["demo"])
