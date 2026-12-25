// יוצר את הפוסט: תמונה וסרטון אנימציה לכל שקף. הרצה: node posts/make.js (דורש ffmpeg)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const FPS = 30;
const SECONDS = 5;

const ROOT = path.join(__dirname, '..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const OUT = path.join(__dirname, 'block-vs-gypsum');

const fonts = [300, 400, 500, 700, 900].map((w) => ['hebrew', 'latin'].map((s) =>
  `@font-face{font-family:Heebo;font-weight:${w};src:url(${url(`posts/fonts/heebo-${s}-${w}-normal.woff2`)});unicode-range:${s === 'hebrew' ? 'U+0590-05FF,U+200C-2010,U+20AA,U+FB1D-FB4F' : 'U+0000-00FF,U+2013-2026'}}`
).join('')).join('');

const css = `${fonts}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;font-family:Heebo;background:#121211;color:#f4f0e8;display:flex;flex-direction:column}
header{height:250px;flex:none;display:flex;justify-content:center;align-items:center;position:relative}
header img{height:214px}
.num{position:absolute;left:44px;top:40px;font-size:24px;color:#a9a397;direction:ltr}
main{flex:1;min-height:0;display:flex;flex-direction:column}
.photo{flex:1;min-height:0;margin:0 56px;border:2px solid #c9a55c;border-radius:18px;background-size:cover;background-position:center}
.text{padding:30px 64px 34px;text-align:center}
.kicker{color:#c9a55c;font-weight:700;font-size:30px;margin-bottom:4px}
h1{font-weight:900;font-size:124px;line-height:1.1}
h2{font-weight:900;font-size:66px;line-height:1.15}
p{font-weight:300;font-size:36px;line-height:1.45;margin-top:14px}
b{font-weight:700;color:#e2c88f}
.swipe{font-size:28px;color:#a9a397;margin-top:18px}
footer{flex:none;height:76px;border-top:2px solid #c9a55c;background:#0b0b0a;display:flex;justify-content:center;align-items:center;gap:14px;font-size:22px;white-space:nowrap}
footer strong{color:#e2c88f}
footer i{color:#c9a55c;font-style:normal}
.art{flex:1;min-height:0;display:flex;justify-content:center;align-items:center}
svg text{font-family:Heebo;fill:#f4f0e8;direction:rtl}
.cta{margin:26px auto 0;display:inline-block;background:#c9a55c;color:#121211;font-weight:700;font-size:36px;padding:16px 46px;border-radius:60px}
@keyframes drop{from{opacity:0;transform:translateY(-60px)}}
@keyframes slide{from{opacity:0;transform:translateX(-90px)}}
@keyframes pop{0%{opacity:0;transform:scale(.3)}70%{transform:scale(1.12)}100%{opacity:1;transform:scale(1)}}
@keyframes rise{from{opacity:0;transform:translateY(70px)}}
@keyframes grow{from{transform:scaleX(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes wave{0%{opacity:0}40%{opacity:1}100%{opacity:.25;transform:translateX(-25px)}}
@keyframes settle{0%{transform:rotate(-9deg)}30%{transform:rotate(6deg)}55%{transform:rotate(-3deg)}78%{transform:rotate(1.2deg)}100%{transform:rotate(0)}}
@keyframes bubble{0%{transform:translateX(52px)}30%{transform:translateX(-40px)}55%{transform:translateX(22px)}78%{transform:translateX(-8px)}100%{transform:translateX(0)}}
@keyframes bob{50%{transform:translateY(-22px)}}
.text{animation:rise .7s .1s both}
`;

const text = (kicker, title, body) =>
  `<div class="text"><div class="kicker">${kicker}</div><h2>${title}</h2><p>${body}</p></div>`;

// ---------- איורים מונפשים ----------
const svg = (inner, w = 960, h = 600) => `<div class="art"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg></div>`;
const an = (name, delay, dur = 0.5) => `style="animation:${name} ${dur}s ${delay}s both cubic-bezier(.2,.8,.3,1);transform-box:fill-box;transform-origin:center"`;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const label = (x, y, t, size = 40, color = '#f4f0e8') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" style="fill:${color}">${t}</text>`;

// שקף 1: קיר בלוק נבנה מול קיר גבס
const cover = () => svg(`
  <g>${range(7).map((r) => range(r % 2 ? 4 : 3).map((c) => {
    const x = r % 2 ? [520, 570, 700, 830][c] : 520 + c * 130;
    const w = r % 2 ? [46, 126, 126, 80][c] : 126;
    return `<rect x="${x}" y="${440 - r * 62}" width="${w}" height="58" rx="4" fill="#8a847a" ${an('drop', 0.2 + (r * 4 + c) * 0.07)}/>`;
  }).join('')).join('')}</g>
  <g>${range(3).map((i) => `<rect x="${50 + i * 130}" y="68" width="126" height="430" rx="4" fill="#e9e4d8" ${an('slide', 0.4 + i * 0.35, 0.6)}/>`).join('')}
  ${[113, 243, 373].map((x) => range(5).map((j) => `<circle cx="${x + 0}" cy="${100 + j * 90}" r="6" fill="#a87b1d" ${an('pop', 1.7 + j * 0.1)}/>`).join('')).join('')}</g>
  <g ${an('pop', 2.3)}><circle cx="480" cy="284" r="56" fill="#c9a55c"/>${label(480, 300, 'או', 48, '#121211')}</g>
  ${label(245, 565, 'גבס', 48, '#e2c88f')}${label(715, 565, 'בלוק', 48, '#a9a397')}`);

// שקף 2: מרוץ זמנים
const speed = () => svg(`
  <g transform="translate(480 150)"><circle r="120" fill="none" stroke="#c9a55c" stroke-width="14"/>
    <path d="M0 0V-85" stroke="#f4f0e8" stroke-width="12" stroke-linecap="round" style="animation:spin 1s linear 4 both"/>
    <path d="M0 0H55" stroke="#e2c88f" stroke-width="12" stroke-linecap="round"/><circle r="14" fill="#e2c88f"/></g>
  ${label(850, 390, 'גבס', 44, '#e2c88f')}<rect x="60" y="355" width="660" height="50" rx="25" fill="#2b2a27"/>
  <rect x="60" y="355" width="660" height="50" rx="25" fill="#c9a55c" style="animation:grow 1.6s .4s both ease-out;transform-box:fill-box;transform-origin:right"/>
  ${label(850, 500, 'בלוק + טיח', 44, '#a9a397')}<rect x="60" y="465" width="660" height="50" rx="25" fill="#2b2a27"/>
  <rect x="440" y="465" width="280" height="50" rx="25" fill="#8a847a" style="animation:grow 3.4s .4s both linear;transform-box:fill-box;transform-origin:right"/>
  <g ${an('pop', 2.1)}>${label(410, 575, '✓ הגבס כבר מוכן', 44, '#e2c88f')}</g>`);

// איור: משקל למ"ר של מחיצה
const weight = () => `<div class="art"><svg width="900" height="640" viewBox="0 0 900 640">
  <g transform="translate(500 0)">
    <g ${an('rise', 0.3, 1.2)}><rect x="40" y="90" width="280" height="450" rx="8" fill="#6f6a61"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M40 ${140 + i * 50}h280" stroke="#cfc8ba" stroke-width="5"/>` +
      [0, 1].map((j) => `<path d="M${(i % 2 ? 90 : 140) + j * 130} ${90 + i * 50}v50" stroke="#cfc8ba" stroke-width="5"/>`).join('')).join('')}</g>
    <text x="180" y="60" text-anchor="middle" font-size="44" font-weight="700">בלוק + טיח</text>
    <text x="180" y="610" text-anchor="middle" font-size="46" font-weight="900">150 ק״ג ומעלה</text>
  </g>
  <g transform="translate(40 0)">
    <rect x="40" y="420" width="280" height="120" rx="8" fill="#c9a55c" ${an('rise', 1.4, 0.6)}/>
    <text x="180" y="390" text-anchor="middle" font-size="44" font-weight="700" style="fill:#e2c88f">גבס</text>
    <text x="180" y="610" text-anchor="middle" font-size="46" font-weight="900" style="fill:#e2c88f">כ־25–50 ק״ג</text>
  </g>
</svg></div>`;

// איור: חתך של מחיצת גבס מבודדת
const section = () => `<div class="art"><svg width="960" height="600" viewBox="0 0 960 600">
  <rect x="330" y="30" width="44" height="540" fill="#e9e4d8"/><rect x="376" y="30" width="44" height="540" fill="#d8d2c4"/>
  <rect x="420" y="30" width="120" height="540" fill="#d9a93f"/>
  ${Array.from({ length: 26 }, (_, i) => `<path d="M420 ${40 + i * 20}q30 -16 60 0t60 0" fill="none" stroke="#a87b1d" stroke-width="4"/>`).join('')}
  <rect x="540" y="30" width="44" height="540" fill="#d8d2c4"/><rect x="586" y="30" width="44" height="540" fill="#e9e4d8"/>
  <path d="M630 170H660" stroke="#c9a55c" stroke-width="3"/><text x="940" y="182" text-anchor="start" font-size="36">לוחות גבס כפולים</text>
  <path d="M480 420H660" stroke="#c9a55c" stroke-width="3"/><circle cx="480" cy="420" r="9" fill="#121211"/><text x="940" y="432" text-anchor="start" font-size="36">צמר סלעים</text>
  ${[50, 95, 140].map((r) => `<path d="M${250 - r} ${300 - r}q${r * 0.7} ${r} 0 ${2 * r}" fill="none" stroke="#e2c88f" stroke-width="10" stroke-linecap="round" style="animation:wave 1.2s ${r / 250}s 3 both"/>`).join('')}
  <text x="190" y="520" text-anchor="middle" font-size="36">רעש וחום</text>
</svg></div>`;

// שקף 5: שלושה סוגי לוחות
const boards = () => svg([
  [660, '#e8a3a0', 'אש', '<path d="M0 -70C40 -25 62 0 50 35C40 75 -40 75 -50 35C-58 5 -35 -10 -22 -32C-16 -8 -4 -4 4 -2C16 -25 12 -45 0 -70Z" fill="#c8402f"/>'],
  [350, '#8fbfa6', 'לחות', '<path d="M0 -68C25 -28 48 0 48 25a48 48 0 1 1-96 0C-48 0-25-28 0-68Z" fill="#2f78a8"/>'],
  [40, '#cfc8ba', 'מכות', '<path d="M0 -66L58 -44V8C58 44 30 62 0 74C-30 62-58 44-58 8V-44Z" fill="#4a4740"/><path d="M-26 2L-7 22L28 -18" stroke="#f4f0e8" stroke-width="12" fill="none"/>'],
].map(([x, color, name, icon], i) => `<g ${an('rise', 0.3 + i * 0.6, 0.7)}><rect x="${x}" y="70" width="260" height="420" rx="14" fill="${color}"/>
  <g transform="translate(${x + 130} 280)"><g ${an('pop', 1 + i * 0.6)}>${icon}</g></g></g>${label(x + 130, 560, name, 48, color)}`).join(''));

// שקף 6: פלס על קיר ישר
const level = () => svg(`
  <rect x="140" y="40" width="680" height="520" rx="10" fill="#e9e4d8"/>
  <g style="animation:settle 2.4s .2s both ease-out;transform-box:fill-box;transform-origin:center">
    <rect x="190" y="250" width="580" height="100" rx="14" fill="#c9a55c"/>
    <rect x="400" y="272" width="160" height="56" rx="28" fill="#d9efb0"/>
    <path d="M450 272v56M510 272v56" stroke="#121211" stroke-width="4"/>
    <circle cx="480" cy="300" r="22" fill="#fff" style="animation:bubble 2.4s .2s both ease-out"/></g>
  <g ${an('pop', 2.6)}><circle cx="480" cy="455" r="60" fill="#121211"/><path d="M450 455l22 24l42-46" stroke="#e2c88f" stroke-width="14" fill="none" stroke-linecap="round"/></g>`);

// שקף 7: מה אתם מעדיפים?
const vote = () => svg([
  [600, '#8a847a', 'בלוק', `<path d="M-90 -40h180M-90 10h180M-30 -90v50M30 -40v50M-30 10v50" stroke="#121211" stroke-width="8"/>`],
  [360 - 260, '#c9a55c', 'גבס', `<path d="M0 -90V60" stroke="#121211" stroke-width="8"/><g fill="#121211"><circle cx="-60" cy="-55" r="7"/><circle cx="-60" cy="25" r="7"/><circle cx="60" cy="-55" r="7"/><circle cx="60" cy="25" r="7"/></g>`],
].map(([x, color, name, lines], i) => `<g ${an('pop', 0.3 + i * 0.3)}><g style="animation:bob 1.6s ${1 + i * 0.8}s 2 ease-in-out">
  <rect x="${x}" y="40" width="260" height="240" rx="18" fill="${color}"/><g transform="translate(${x + 130} 175)">${lines}</g></g>${label(x + 130, 350, name, 52, color)}</g>`).join('') +
  `<g ${an('pop', 1.2)}>${label(480, 215, '?', 150, '#f4f0e8')}</g>`, 960, 380);

const slides = [
  cover() +
    `<div class="text"><div class="kicker">לפני שאתם בונים קיר בבית</div><h1>בלוק או גבס?</h1><p>הבנייה מתקדמת. הגיע הזמן להכיר את ההבדלים.</p><div class="swipe">החליקו להמשך ←</div></div>`,
  speed() +
    text('מהירות וניקיון', 'גומרים מהר, מלכלכים פחות', 'בנייה <b>יבשה</b>: בלי ערבובי מלט, בלי שבועות של ייבוש טיח, ועם הרבה פחות פסולת ולכלוך בבית.'),
  weight() + text('משקל למטר רבוע של קיר', 'קל בהרבה', 'פחות עומס על המבנה. לכן גם <b>בבנייה לגובה</b> מרבים להשתמש במחיצות גבס.'),
  section() + text('בידוד אקוסטי ותרמי', 'שקט ונעים יותר', 'מחיצת גבס עם <b>צמר סלעים ולוחות כפולים</b> יכולה לבודד טוב יותר מקיר בלוק פנימי רגיל.'),
  boards() +
    text('יש לוח לכל צורך', 'אש, לחות ומכות', '<b>לוח ורוד</b> מעכב בעירה, <b>לוח ירוק</b> עמיד לחות לחדרים רטובים, ו<b>לוחות מחוזקים</b> נגד שחיקה ומכות.'),
  level() +
    text('הגימור', 'ישר. חלק. מדויק.', 'קירות ותקרות <b>ישרים יותר</b>, ואפשר להסתיר בתוכם חשמל ותאורה בלי לחצוב.'),
  vote() +
    `<div class="text"><h2 style="font-size:58px">נו, אז מה אתם מעדיפים,</h2><h1>בלוק או גבס?</h1><p>כתבו לנו בתגובות 👇</p><div class="cta">לייעוץ והצעת מחיר חינם: <span dir="ltr">058-5766956</span></div></div>`,
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  const tmp = path.join(OUT, '_slide.html');
  for (const [i, body] of slides.entries()) {
    fs.writeFileSync(tmp, `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
      <header><img src="${url('images/logo.png')}"><span class="num">${i + 1}/${slides.length}</span></header>
      <main>${body}</main>
      <footer><strong>מיכאל חג'אג'</strong><i>|</i><span>עבודות גבס וצבעים דקורטיביים</span><i>|</i><span dir="ltr">058-5766956</span><i>|</i><span dir="ltr">michaelhajaj10@gmail.com</span></footer>`);
    await page.goto(pathToFileURL(tmp).href);
    await page.evaluate(() => document.fonts.ready);
    // מצלמים פריים אחרי פריים כדי שהסרטון יהיה חלק
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', path.join(OUT, `${i + 1}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())));
    for (let f = 0; f < FPS * SECONDS; f++) {
      await page.evaluate((t) => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }), (f / FPS) * 1000);
      const png = await page.screenshot();
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f === FPS * SECONDS - 1) fs.writeFileSync(path.join(OUT, `${i + 1}.png`), png);
    }
    ff.stdin.end();
    await done;
  }
  fs.unlinkSync(tmp);
  await browser.close();
})();
