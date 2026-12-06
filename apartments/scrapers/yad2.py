"""Yad2 via Playwright. The api_pattern and start URL are best guesses - verify them with
`python tools/record.py <yad2 search url>` and adjust (see README)."""
from .site_scraper import SiteScraper


class Yad2Scraper(SiteScraper):
    name = "yad2"
    base_url = "https://www.yad2.co.il"
    start_urls = ["https://www.yad2.co.il/realestate/forsale"]
    api_pattern = r"realestate|feed"
