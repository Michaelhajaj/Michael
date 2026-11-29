# -*- coding: utf-8 -*-
"""בונה את אתר הקורס. הרצה:  python3 course/_src/build.py"""
import html, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from part1 import LESSONS as P1
from part2 import LESSONS as P2
from part3 import LESSONS as P3
from part4 import LESSONS as P4
from part5 import LESSONS as P5

LESSONS = P1 + P2 + P3 + P4 + P5
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PARTS = {
    "א": ("חלק א׳: יסודות", "מבינים, מתקינים ומתחילים", "שיעורים 1-6"),
    "ב": ("חלק ב׳: עבודה יומיומית", "הכלים שתשתמשו בהם בכל יום", "שיעורים 7-12"),
    "ג": ("חלק ג׳: בניית אתרים", "מרעיון לאתר שבאוויר", "שיעורים 13-19"),
    "ד": ("חלק ד׳: סרטונים ותוכן", "וידאו, קול וגרפיקה", "שיעורים 20-23"),
    "ה": ("חלק ה׳: מתקדם ועולם ה-AI", "MCP, סוכנים, אוטומציה ופרויקט גמר", "שיעורים 24-30"),
}
E = html.escape

def render_body(items):
    out = []
    for it in items:
        k = it[0]
        if k == "h": out.append(f"<h2>{it[1]}</h2>")
        elif k == "p": out.append(f"<p>{it[1]}</p>")
        elif k == "ul": out.append("<ul>" + "".join(f"<li>{x}</li>" for x in it[1]) + "</ul>")
        elif k == "ol": out.append("<ol>" + "".join(f"<li>{x}</li>" for x in it[1]) + "</ol>")
        elif k == "code":
            out.append(f'<div class="codebox"><button class="copy" type="button" aria-label="העתקה">העתק</button><pre dir="ltr"><code>{E(it[1])}</code></pre></div>')
        elif k == "tip": out.append(f'<div class="callout tip"><b>💡 טיפ</b><p>{it[1]}</p></div>')
        elif k == "warn": out.append(f'<div class="callout warn"><b>⚠️ שימו לב</b><p>{it[1]}</p></div>')
        elif k == "note": out.append(f'<div class="callout note"><b>ℹ️ הערה</b><p>{it[1]}</p></div>')
        elif k == "table":
            head = "".join(f"<th>{h}</th>" for h in it[1])
            rows = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in it[2])
            out.append(f'<div class="tablewrap"><table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>')
        else: raise ValueError(k)
    return "\n".join(out)

def flow(f):
    nodes = ""
    for i, n in enumerate(f["nodes"]):
        nodes += f'<div class="node"><span class="num">{i+1}</span>{E(n)}</div>'
        if i < len(f["nodes"]) - 1: nodes += '<div class="arrow" aria-hidden="true">←</div>'
    return f'<figure class="flow"><figcaption>{E(f["title"])}</figcaption><div class="flowrow">{nodes}</div></figure>'

def quiz(qs):
    out = ['<section class="quiz"><h2>🧠 בדקו את עצמכם</h2>']
    for qi, q in enumerate(qs):
        opts = "".join(f'<button type="button" class="opt" data-i="{i}">{E(a)}</button>' for i, a in enumerate(q["a"]))
        out.append(f'<div class="q" data-correct="{q["c"]}"><p class="qt">{qi+1}. {E(q["q"])}</p><div class="opts">{opts}</div><p class="why" hidden>{E(q["why"])}</p></div>')
    out.append("</section>")
    return "".join(out)

def player(demo):
    data = json.dumps({"title": demo["title"], "steps": demo["steps"]}, ensure_ascii=False)
    return f'''<section class="player" data-demo="{E(data, quote=True)}" aria-label="סרטון הסברה: {E(demo["title"])}">
<div class="ptitle"><span class="rec">● סרטון הסברה</span> {E(demo["title"])}</div>
<div class="screen"><div class="bar"><i></i><i></i><i></i><span>Claude Code</span></div><div class="term" dir="ltr" aria-live="polite"><div class="start">לחצו על ▶ כדי להתחיל</div></div></div>
<div class="caption" aria-live="polite">&nbsp;</div>
<div class="dots"></div>
<div class="controls">
<button type="button" class="b-play">▶ נגן</button>
<button type="button" class="b-prev" aria-label="צעד אחורה">⏮</button>
<button type="button" class="b-next" aria-label="צעד קדימה">⏭</button>
<button type="button" class="b-restart" aria-label="התחל מחדש">↺</button>
<label>מהירות <select class="b-speed"><option value="1.5">איטי</option><option value="1" selected>רגיל</option><option value="0.6">מהיר</option></select></label>
<label class="narr"><input type="checkbox" class="b-voice"> 🔊 קריינות</label>
</div></section>'''

def shell(title, desc, body, depth, extra_class=""):
    root = "../" * depth
    return f'''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:type" content="website">
<link rel="icon" href="{root}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}assets/course.css">
</head>
<body class="{extra_class}">
<a class="skip" href="#main">דלג לתוכן</a>
<header class="top"><div class="wrap topin">
<a class="brand" href="{root}index.html"><span class="logo">🛠️</span> בונים עם Claude</a>
<nav><a href="{root}index.html#lessons">כל השיעורים</a><button id="theme" type="button" aria-label="מצב כהה/בהיר">🌓</button></nav>
</div><div class="progress"><div id="pbar"></div></div></header>
<main id="main">{body}</main>
<footer class="foot"><div class="wrap"><p>קורס עצמאי בעברית על Claude Code והאינטרנט של ה-AI. התוכנות משתנות במהירות, ולכן בדקו תמיד גם בתיעוד הרשמי.</p><p class="small">הקורס אינו קשור לחברת Anthropic ואינו מטעמה.</p></div></footer>
<script>window.TOTAL={len(LESSONS)};</script>
<script src="{root}assets/course.js"></script>
</body></html>'''

def lesson_page(i):
    L = LESSONS[i]
    prev_l = LESSONS[i-1] if i > 0 else None
    next_l = LESSONS[i+1] if i < len(LESSONS)-1 else None
    pn = PARTS[L["part"]][0]
    goals = "".join(f"<li>{g}</li>" for g in L["goals"])
    nav = '<nav class="pager">'
    nav += f'<a class="pg prev" href="{prev_l["n"]:02d}.html">→ {E(prev_l["title"])}</a>' if prev_l else '<span></span>'
    nav += f'<a class="pg next" href="{next_l["n"]:02d}.html">{E(next_l["title"])} ←</a>' if next_l else '<a class="pg next" href="../index.html#lessons">סיום הקורס 🎓</a>'
    nav += "</nav>"
    body = f'''<article class="wrap lesson" data-n="{L["n"]}">
<div class="crumbs"><a href="../index.html">ראשי</a> / {E(pn)}</div>
<header class="lhead"><div class="lnum">שיעור {L["n"]} מתוך {len(LESSONS)}</div><h1>{E(L["title"])}</h1><p class="lsub">{E(L["sub"])} · ⏱ כ-{L["minutes"]} דקות</p></header>
<section class="goals"><h2>🎯 מה נלמד בשיעור</h2><ul>{goals}</ul></section>
{player(L["demo"])}
{flow(L["flow"])}
<div class="prose">{render_body(L["body"])}</div>
{quiz(L["quiz"])}
<section class="task"><h2>✅ משימה לשיעור</h2><p>{L["task"]}</p></section>
<div class="donebox"><button type="button" id="done" class="btn big">סימון השיעור כהושלם ✔</button></div>
{nav}
</article>'''
    return shell(f'שיעור {L["n"]}: {L["title"]} | בונים עם Claude', L["sub"], body, 1, "lessonpage")

def index_page():
    parts_html = ""
    for key, (name, sub, rng) in PARTS.items():
        cards = ""
        for L in [x for x in LESSONS if x["part"] == key]:
            cards += f'''<a class="card" data-n="{L["n"]}" href="lessons/{L["n"]:02d}.html"><span class="cn">{L["n"]}</span><span class="ct"><b>{E(L["title"])}</b><small>{E(L["sub"])} · {L["minutes"]} דק׳</small></span><span class="chk" aria-hidden="true">✔</span></a>'''
        parts_html += f'<section class="part"><div class="phead"><h3>{E(name)}</h3><p>{E(sub)} <span>· {rng}</span></p></div><div class="cards">{cards}</div></section>'
    total_min = sum(l["minutes"] for l in LESSONS)
    body = f'''<section class="hero"><div class="wrap heroin">
<div class="herotext"><span class="pill">קורס חינמי · בעברית · 30 שיעורים</span>
<h1>מאפס לבונים עם <em>Claude Code</em></h1>
<p>בלי ידע קודם במחשבים. בשלושים שיעורים קצרים תבינו את עולם ה-AI, תתקינו את Claude Code, תבנו אתרים, תפרסמו אותם ותיצרו סרטוני הסברה. כל שיעור כולל סרטון הסברה מונפש, דיאגרמה, הוראות צעד-צעד, בוחן ומשימה.</p>
<div class="cta"><a class="btn big" href="lessons/01.html" id="startbtn">מתחילים בשיעור 1</a><a class="btn ghost big" href="#lessons">לכל השיעורים</a></div>
<div class="stats"><div><b>30</b><span>שיעורים</span></div><div><b>~{total_min//60}</b><span>שעות לימוד</span></div><div><b>30</b><span>סרטוני הסברה</span></div><div><b>60</b><span>שאלות בוחן</span></div></div>
</div>
<div class="heroviz" aria-hidden="true"><div class="mock"><div class="bar"><i></i><i></i><i></i><span>Claude Code</span></div><pre dir="ltr"><span class="g">$</span> claude
<span class="y">&gt;</span> build me a website for my business
<span class="c">●</span> Creating index.html …
<span class="c">●</span> Creating style.css …
<span class="gr">✓ Done! Open it in your browser</span></pre></div></div>
</div></section>
<section class="wrap how"><h2>🎬 סרטון היכרות: Claude Code מאפס (כ-4 דקות)</h2><video controls preload="metadata" style="width:100%;border-radius:16px;background:#000" src="video/claude-code-from-zero.mp4"></video><p><a href="video/subtitles.srt">כתוביות</a> · <a href="video/narration.txt">תסריט קריינות</a></p></section>
<section class="wrap how"><h2>איך לומדים בקורס?</h2><div class="howgrid">
<div><span>🎬</span><b>צופים</b><p>בכל שיעור יש סרטון הסברה מונפש עם כתוביות, ואפשר להפעיל קריינות בעברית.</p></div>
<div><span>📖</span><b>קוראים</b><p>הסברים בשפה פשוטה, דוגמאות, טבלאות והעתקה בלחיצה של כל פקודה.</p></div>
<div><span>🧠</span><b>נבחנים</b><p>שתי שאלות בכל שיעור, עם הסבר מיידי.</p></div>
<div><span>🛠️</span><b>עושים</b><p>משימה מעשית בסוף כל שיעור. בסוף יש לכם אתר אמיתי שבאוויר.</p></div></div>
<div class="callout note"><b>ℹ️ על הקורס</b><p>Claude Code ועולם ה-AI משתנים מהר. פקודות, מחירים ושמות עשויים להתעדכן. בכל מקום שיש הבדל, התיעוד הרשמי קובע: docs.claude.com.</p></div>
</section>
<section class="wrap" id="lessons"><div class="lhd"><h2>תוכן הקורס</h2><div class="prog"><span id="ptext">0 מתוך 30 הושלמו</span><button id="reset" type="button" class="linkbtn">איפוס התקדמות</button></div></div>{parts_html}</section>'''
    return shell("בונים עם Claude: קורס בעברית, 30 שיעורים", "קורס בעברית ל-Claude Code ולעולם ה-AI: 30 שיעורים עם סרטוני הסברה, בניית אתרים, וידאו ואוטומציה, גם למי שלא מבין במחשבים.", body, 0, "home")

if __name__ == "__main__":
    os.makedirs(os.path.join(OUT, "lessons"), exist_ok=True)
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f: f.write(index_page())
    for i, L in enumerate(LESSONS):
        with open(os.path.join(OUT, "lessons", f'{L["n"]:02d}.html'), "w", encoding="utf-8") as f: f.write(lesson_page(i))
    print("built", len(LESSONS), "lessons ->", OUT)
