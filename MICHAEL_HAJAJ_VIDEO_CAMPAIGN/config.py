"""Central settings for the video campaign."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
RENDERER_DIR = ROOT / "renderer"
FONT_DIR = ROOT / "assets" / "fonts"
LOGO_PATH = ROOT / "assets" / "logo.png"

VIDEO_WIDTH = 1080
VIDEO_HEIGHT = 1920
FPS = 30
VIDEO_CODEC = "libx264"
AUDIO_CODEC = "aac"
OUTPUT_FORMAT = "mp4"
MIN_DURATION, MAX_DURATION = 35.0, 45.0
END_CARD_DURATION = 4.0

BG = (17, 24, 32)          # #111820
WHITE = (255, 255, 255)
GOLD = (198, 164, 92)      # #C6A45C
GRAY = (170, 178, 186)     # #AAB2BA
RED = (255, 99, 86)

VOICE = "he-IL-AvriNeural"
VOICE_RATE = 4             # percent; raised per scene only if the line does not fit
MAX_VOICE_RATE = 18
VOICE_LEAD = 0.3           # seconds of silence before the narration in each scene
AUDIO_SR = 48000
TARGET_LUFS = -14.0

SUBTITLE_BOTTOM = 1560     # subtitles end here: above the social-app interface
SIDE_MARGIN = 80

CHROMIUM = "/opt/pw-browsers/chromium"   # used when present, else Playwright's own
CA_BUNDLE = "/root/.ccr/ca-bundle.crt"   # used when present (proxy environments)

BUSINESS = "מיכאל חגאג"
TRADE = "עבודות גבס"
SERVICES = "תקרות | מחיצות | חיפויים"
OFFER = "ייעוץ והצעת מחיר ללא עלות"
PHONE = "0585766956"
