from typing import Iterable
from core.models import Listing


class Scraper:
    """Each site = one subclass. fetch() yields normalized Listing objects."""
    name = "base"

    def fetch(self) -> Iterable[Listing]:
        raise NotImplementedError
