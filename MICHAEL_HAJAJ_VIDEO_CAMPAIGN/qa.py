"""Automatic quality checks, preview reel, captions and the production report."""
import json
import re
import subprocess

import numpy as np

import config as C
import video_editor as E
from scenes import VIDEOS

HASHTAGS = "#עבודותגבס #גבס #שיפוצים #תקרותגבס #מחיצותגבס #מיכאלחגאג"
CAPTIONS = [
    "קיר גבס נראה פשוט, אבל בפנים יש שלד מתכת, בידוד, לוחות וגימור. ככה זה נראה מבפנים.",
    "שומעים הכול דרך הקיר? לפני שבונים מחיצה כדאי להחליט מה היא צריכה לעשות, ולתכנן את השכבות בהתאם.",
    "תקרה צפה, תאורה נסתרת, סינרים והנמכות: כך עבודות גבס משנות חדר שלם.",
    "גבס או בלוק? אין תשובה אחת. מתחילים מהצורך שלכם.",
    "שלוש טעויות בגבס שעדיף להכיר לפני שמתחילים: שלד, חיבורים ואזורים רטובים.",
]
STANDARDS_NOTE = "פירוט פרטי הביצוע לפי התקנים והמקורות: STANDARDS.md\n"
LIMITATIONS = """מגבלות ידועות
- ההדמיות הן תלת-ממד אמיתי (three.js) שרונדר פריים אחר פריים, בסגנון הדמיה הנדסית ולא צילום פוטוריאליסטי.
- לא היה כלי ליצירת תמונות או וידאו ב-AI, ולכן כל התמונות נוצרו בקוד. אין בהן טקסט מוטמע.
- הדמויות בסרטון 02 סכמטיות. גלי הקול הם המחשה בלבד ואינם מדידה אקוסטית.
- הקריינות היא קול סינתטי (Microsoft he-IL-AvriNeural). לא בוצעה האזנה אנושית ולא תמלול אוטומטי חוזר,
  לכן יש להאזין לכל סרטון לפני פרסום ולוודא את ההגייה.
- המוזיקה והאפקטים סונתזו בקוד. אין שימוש בחומר מוגן.
- העובי של פרופילים וברגים הוגדל מעט כדי שייראו במסך של טלפון.
- התאמה לתקנים: לפי תחקיר ממקורות משניים (ראו STANDARDS.md). לא נבדק מול נוסח התקנים ולא אושר על ידי מהנדס או חשמלאי.
"""


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def loudness(path):
    err = subprocess.run(["ffmpeg", "-i", str(path), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True, check=True).stderr
    tail = err[err.rindex("Summary:"):]
    return float(re.search(r"I:\s+(-?[\d.]+)", tail).group(1)), float(re.search(r"Peak:\s+(-?[\d.]+)", tail).group(1))


def motion(path):
    """Share of sampled scene moments where consecutive frames differ (guards against still slideshows)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vf", "fps=6,scale=135:240,format=gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, 240, 135).astype(np.int16)
    diff = np.abs(np.diff(a, axis=0)).mean((1, 2))
    return float((diff > .15).mean())


def build_preview():
    files = [C.ROOT / v["id"] / "final_video.mp4" for v in VIDEOS]
    E.require(*files)
    lst = C.ROOT / "preview.txt"
    lst.write_text("".join(f"file '{f}'\n" for f in files))
    E.ffmpeg("-f", "concat", "-safe", "0", "-i", lst, "-vf", "scale=540:960", "-c:v", C.VIDEO_CODEC, "-crf", "25",
             "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", C.AUDIO_CODEC, "-b:a", "128k",
             "-movflags", "+faststart", C.ROOT / "all_videos_preview.mp4")
    lst.unlink()


def write_captions():
    text = "".join(f"סרטון {i:02d}: {v['title']}\n{c}\nייעוץ והצעת מחיר ללא עלות: {C.PHONE}\n{HASHTAGS}\n\n"
                   for i, (v, c) in enumerate(zip(VIDEOS, CAPTIONS), 1))
    (C.ROOT / "captions.txt").write_text(text, encoding="utf-8")


def notes(video, info):
    d = C.ROOT / video["id"]
    lines = [f"{video['title']}", f"אורך: {info['duration']:.2f} שניות", f"קול: {C.VOICE}", "", "סצנות:"]
    start = 0.0
    for i, sc in enumerate(video["scenes"], 1):
        rate = json.loads((d / "work" / f"voice_{i}.json").read_text())["rate"]
        lines += [f"{i}. {start:.1f}-{start + sc['duration']:.1f}  {sc['heading'].replace('*', '')}",
                  f"   קריינות ({rate:+d}%): {sc['narration']}",
                  f"   אפקטים: {', '.join(sc['sfx']) or 'מעבר בלבד'}"]
        start += sc["duration"]
    lines += ["", f"כרטיס סיום: {start:.1f}-{start + C.END_CARD_DURATION:.1f}",
              "מוזיקה: הלחנה מקורית שנוצרה בקוד, מונמכת בזמן דיבור.", "", STANDARDS_NOTE, LIMITATIONS]
    (d / "production_notes.txt").write_text("\n".join(lines), encoding="utf-8")


def report():
    rows, ok_all = [], True
    assert C.PHONE == "0585766956"
    for video in VIDEOS:
        d = C.ROOT / video["id"]
        out = d / "final_video.mp4"
        rows.append(f"\n{video['id']}  |  {video['title']}")
        if not out.exists():
            rows.append("  חסר: final_video.mp4")
            ok_all = False
            continue
        p = probe(out)
        v = next(s for s in p["streams"] if s["codec_type"] == "video")
        a = next(s for s in p["streams"] if s["codec_type"] == "audio")
        dur = float(p["format"]["duration"])
        lufs, peak = loudness(out)
        moving = motion(out)
        srt = (d / "subtitles.srt").read_text(encoding="utf-8")
        cues = [b.split("\n") for b in srt.strip().split("\n\n")]
        script = " ".join(s["narration"] for s in video["scenes"])
        widest = max(E.subtitle_layer(c[2]).getbbox()[2] - E.subtitle_layer(c[2]).getbbox()[0] for c in cues)
        checks = [
            ("רזולוציה 1080x1920", (v["width"], v["height"]) == (1080, 1920), f"{v['width']}x{v['height']}"),
            ("30 פריימים בשנייה", v["r_frame_rate"] == "30/1", v["r_frame_rate"]),
            ("קידוד H.264 ו-AAC", v["codec_name"] == "h264" and a["codec_name"] == "aac", f"{v['codec_name']}/{a['codec_name']}"),
            ("אורך 35-45 שניות", C.MIN_DURATION <= dur <= C.MAX_DURATION, f"{dur:.2f}"),
            ("סנכרון אורך וידאו ואודיו", abs(float(v["duration"]) - float(a["duration"])) < .1,
             f"{float(v['duration']):.2f} / {float(a['duration']):.2f}"),
            ("עוצמת קול סביב -14 LUFS", abs(lufs - C.TARGET_LUFS) <= 1.5 and peak <= 0, f"{lufs} LUFS, peak {peak} dB"),
            ("תנועה בתמונה (לא מצגת)", moving > .85, f"{moving:.0%}"),
            ("6 קטעי וידאו ו-6 תמונות", len(list((d / "scene_videos").glob("*.mp4"))) == 6
             and len(list((d / "scene_images").glob("*.jpg"))) == 6, "6/6"),
            ("כתוביות זהות לתסריט", " ".join(c[2] for c in cues) == script, f"{len(cues)} כתוביות"),
            ("כתוביות בתוך השוליים", widest <= C.VIDEO_WIDTH - 80, f"רוחב מרבי {widest}px"),
            ("thumbnail ו-voiceover", (d / "thumbnail.jpg").stat().st_size > 0 and (d / "voiceover.wav").stat().st_size > 0, "קיימים"),
        ]
        for name, ok, val in checks:
            rows.append(f"  [{'עבר' if ok else 'נכשל'}] {name}: {val}")
            ok_all &= ok
        rows.append(f"  גודל הקובץ: {out.stat().st_size / 1e6:.1f}MB")
        notes(video, {"duration": dur})
    head = ["דוח הפקה: מיכאל חגאג, עבודות גבס", f"טלפון בכרטיס הסיום ובכיתובים: {C.PHONE}",
            "תוצאה כללית: " + ("כל הבדיקות האוטומטיות עברו" if ok_all else "יש בדיקות שנכשלו")]
    tail = ["", "בדיקות שנעשו בעין (לא אוטומטיות): פריימים מכל הסצנות נבדקו לפריסה, כיוון עברית וחפיפות.", "", STANDARDS_NOTE, LIMITATIONS]
    (C.ROOT / "production_report.txt").write_text("\n".join(head + rows + tail), encoding="utf-8")
    print("\n".join(head + rows))
    return ok_all
