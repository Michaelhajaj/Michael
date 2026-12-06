"""Madlan via Playwright. Verify api_pattern with tools/record.py."""
from .site_scraper import SiteScraper


class MadlanScraper(SiteScraper):
    name = "madlan"
    base_url = "https://www.madlan.co.il"
    start_urls = ["https://www.madlan.co.il/for-sale/israel"]
    api_pattern = r"api|graphql|search"
