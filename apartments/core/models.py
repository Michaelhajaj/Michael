from dataclasses import dataclass, field, asdict
import hashlib

FEATURES = {
    "מעלית": ["מעלית"],
    "חניה": ["חניה", "חנייה", "חניית"],
    "מרפסת": ["מרפסת", "גינה", "מרפסות"],
    "ממ\"ד": ["ממ\"ד", "ממד", "מרחב מוגן"],
    "מחסן": ["מחסן"],
    "מזגן": ["מזגן", "מיזוג"],
    "משופצת": ["משופצת", "שיפוץ", "משופץ"],
    "מרוהטת": ["מרוהטת", "ריהוט"],
}


def detect_features(text: str) -> list[str]:
    return [f for f, kws in FEATURES.items() if any(k in text for k in kws)]


@dataclass
class Listing:
    source: str                 # yad2 / madlan / komo / demo ...
    source_id: str              # id on the source site
    url: str
    city: str = ""
    neighborhood: str = ""
    street: str = ""
    rooms: float | None = None
    floor: int | None = None
    size_sqm: int | None = None
    price: int | None = None
    title: str = ""
    description: str = ""
    features: list[str] = field(default_factory=list)
    image: str = ""

    def __post_init__(self):
        if not self.features:
            self.features = detect_features(f"{self.title} {self.description}")

    @property
    def fingerprint(self) -> str:
        """Same apartment posted on several sites gets the same fingerprint."""
        price_bucket = round(self.price / 25000) if self.price else 0
        size_bucket = round(self.size_sqm / 5) if self.size_sqm else 0
        key = "|".join(map(str, [
            self.city.strip(), self.street.strip(), self.rooms, self.floor,
            size_bucket, price_bucket]))
        return hashlib.sha1(key.encode()).hexdigest()[:16]

    def to_dict(self):
        d = asdict(self)
        d["fingerprint"] = self.fingerprint
        return d
