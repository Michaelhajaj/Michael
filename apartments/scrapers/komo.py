"""Komo (לוח קומו) - server-rendered, so we read the page's ad cards.
start_urls is a best guess: open Komo's "דירות למכירה" page in your browser, apply filters
(e.g. city = אשדוד), and paste that URL here or pass it: HtmlScraper(urls=[...])."""
from .html_scraper import HtmlScraper


class KomoScraper(HtmlScraper):
    name = "komo"
    base_url = "https://www.komo.co.il"
    start_urls = ["https://www.komo.co.il/code/nadlan/apartments-for-sale.asp"]
    # card_selector = ""   # set after inspecting the page if auto-detect picks wrong cards
    # page_param = ""      # e.g. "page" once you see how Komo paginates
