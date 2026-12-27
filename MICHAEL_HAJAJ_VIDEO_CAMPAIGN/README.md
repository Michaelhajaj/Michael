# מיכאל חגאג, עבודות גבס: קמפיין של חמישה סרטונים

סגנון: Cinematic Engineering Documentary. 1080x1920, 30 פריימים בשנייה, MP4 (H.264 + AAC).

## התוצרים
| תיקייה | נושא |
|---|---|
| `01_HIDDEN_WALL` | מה באמת מסתתר בתוך קיר גבס? |
| `02_ACOUSTIC_WALL` | למה שומעים הכול דרך הקיר? |
| `03_GYPSUM_CEILING` | הסוד שמעל הראש שלכם |
| `04_GYPSUM_VS_BLOCK` | גבס או בלוק? |
| `05_DRYWALL_MISTAKES` | שלוש טעויות בגבס |

בכל תיקייה: `final_video.mp4`, `thumbnail.jpg`, `voiceover.wav`, `subtitles.srt`, `scene_images/`, `scene_videos/`, `production_notes.txt`.
בתיקייה הראשית: `all_videos_preview.mp4` (540x960), `captions.txt`, `production_report.txt`.

## הפקה מחדש
```
pip install -r requirements.txt
python -m playwright install chromium   # רק אם אין כבר Chromium
python main.py                          # הכול
python main.py --only 2                 # סרטון אחד
python main.py --skip-render            # עריכה מחדש בלי לרנדר תלת-ממד
python main.py --stills                 # תמונות סצנה בלבד, לבדיקה מהירה
```
נדרשים FFmpeg ו-Pillow עם libraqm (לעברית מימין לשמאל), וחיבור לרשת לשירות הקריינות.

## הקוד
| קובץ | תפקיד |
|---|---|
| `main.py` | ניהול ההפקה |
| `config.py` | הגדרות, מיתוג וטלפון |
| `scenes.py` | קריינות, כותרות, זמנים ומצלמה |
| `video_editor.py` | `generate_voiceover`, `generate_scene_image`, `generate_scene_video`, `add_camera_motion`, `generate_subtitles`, `add_branding`, `add_background_music`, `render_video` |
| `renderer/` | מנוע התלת-ממד (three.js) ו-30 הסצנות |
| `qa.py` | בדיקות איכות, preview, כיתובים ודוח |

הייצוא נעצר אם חסרה קריינות או סצנה.

## תקנים ישראליים
פרטי הביצוע שמוצגים בסרטונים, והמקורות לכל אחד, נמצאים ב-`STANDARDS.md`. **לפני פרסום יש לאמת אותם עם איש מקצוע.**

## רכיבים של צד שלישי
three.js (רישיון MIT, ראו `renderer/vendor/THREE_LICENSE`), הפונט Heebo (רישיון SIL OFL).
