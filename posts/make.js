// יוצר פוסט: תמונה וסרטון אנימציה לכל שקף. הרצה: node posts/make.js <שם-הפוסט> (דורש ffmpeg)
// אם יש בתיקייה voice/<מספר>.mp3 – הסרטון מקבל דיבוב, ואורך השקף נקבע לפי הקריינות
// התוכן של כל פוסט נמצא בקובץ posts/<שם-הפוסט>/slides.js
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const FPS = 30;
const SECONDS = 5;

const ROOT = path.join(__dirname, '..');
const url = (p) => pathToFileURL(path.join(ROOT, p)).href;
const NAME = process.argv[2];
if (!NAME) throw new Error('usage: node posts/make.js <post-name>');
const OUT = path.join(__dirname, NAME);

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
@keyframes draw{from{stroke-dashoffset:100}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes wave{0%{opacity:0}40%{opacity:1}100%{opacity:.25;transform:translateX(-25px)}}
@keyframes settle{0%{transform:rotate(-9deg)}30%{transform:rotate(6deg)}55%{transform:rotate(-3deg)}78%{transform:rotate(1.2deg)}100%{transform:rotate(0)}}
@keyframes bubble{0%{transform:translateX(52px)}30%{transform:translateX(-40px)}55%{transform:translateX(22px)}78%{transform:translateX(-8px)}100%{transform:translateX(0)}}
@keyframes bob{50%{transform:translateY(-22px)}}
@keyframes wipe{to{transform:scaleY(0)}}
@keyframes roll{88%{opacity:1}100%{opacity:0;transform:translateY(515px)}}
@keyframes beat{0%,40%,100%{transform:scale(1)}20%{transform:scale(1.18)}}
@keyframes nudge{0%,55%,100%{transform:rotate(0)}30%{transform:rotate(180deg)}55%{transform:rotate(180deg)}}
@keyframes float{0%{opacity:0;transform:translateY(120px)}30%{opacity:.9}100%{opacity:0;transform:translateY(-260px)}}
@keyframes twinkle{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
@keyframes flicker{from{transform:scale(.92,.9) skewX(-4deg)}to{transform:scale(1.04,1.08) skewX(4deg)}}
@keyframes fall{0%{opacity:0;transform:translateY(-35px)}30%{opacity:1}100%{opacity:0;transform:translateY(55px)}}
@keyframes steam{0%{opacity:0;transform:translateY(40px)}50%{opacity:.7}100%{opacity:0;transform:translateY(-60px)}}
.text{animation:rise .7s .1s both}
`;

// ---------- איורים מונפשים ----------
const svg = (inner, w = 960, h = 600) => `<div class="art"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg></div>`;
const an = (name, delay, dur = 0.5) => `style="animation:${name} ${dur}s ${delay}s both cubic-bezier(.2,.8,.3,1);transform-box:fill-box;transform-origin:center"`;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const label = (x, y, t, size = 40, color = '#f4f0e8') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" style="fill:${color}">${t}</text>`;

const text = (kicker, title, body) =>
  `<div class="text"><div class="kicker">${kicker}</div><h2>${title}</h2><p>${body}</p></div>`;

const kit = { svg, an, range, label, text };

(async () => {
  const slides = require(path.join(OUT, 'slides.js'))(kit);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
  const tmp = path.join(OUT, '_slide.html');
  for (const [i, body] of slides.entries()) {
    fs.writeFileSync(tmp, `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><style>${css}</style><body>
      <header><img src="${url('images/logo.png')}">${slides.length > 1 ? `<span class="num">${i + 1}/${slides.length}</span>` : ''}</header>
      <main>${body}</main>
      <footer><strong>מיכאל חג'אג'</strong><i>|</i><span>עבודות גבס וצבעים דקורטיביים</span><i>|</i><span dir="ltr">058-5766956</span><i>|</i><span dir="ltr">michaelhajaj10@gmail.com</span></footer>`);
    await page.goto(pathToFileURL(tmp).href);
    await page.evaluate(() => document.fonts.ready);
    // מצלמים פריים אחרי פריים כדי שהסרטון יהיה חלק
    const voice = path.join(OUT, 'voice', `${i + 1}.mp3`);
    const hasVoice = fs.existsSync(voice);
    const seconds = hasVoice ? Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voice])) + 0.3 : slides.seconds || SECONDS;
    const frames = Math.ceil(FPS * seconds);
    // בסרטון עם קריינות האנימציה נמתחת כדי להסתיים יחד עם ההסבר
    const stretch = !hasVoice ? 1 : await page.evaluate((ms) => {
      const ends = document.getAnimations().filter((a) => !a.effect.target.closest('.text'))
        .map((a) => a.effect.getComputedTiming().endTime).filter(Number.isFinite);
      return Math.max(1, (ms * 0.75) / Math.max(1, ...ends));
    }, seconds * 1000);
    const audio = hasVoice ? ['-i', voice, '-af', 'adelay=300:all=1,apad', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-shortest'] : [];
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', ...audio,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', path.join(OUT, `${i + 1}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())));
    for (let f = 0; f < frames; f++) {
      await page.evaluate(([t, k]) => document.getAnimations().forEach((a) => {
        const stretched = !a.effect.target.closest('.text') && Number.isFinite(a.effect.getComputedTiming().endTime);
        a.pause();
        a.currentTime = stretched ? t / k : t;
      }), [(f / FPS) * 1000, stretch]);
      const png = await page.screenshot();
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f === frames - 1) fs.writeFileSync(path.join(OUT, `${i + 1}.png`), png);
    }
    ff.stdin.end();
    await done;
  }
  fs.unlinkSync(tmp);
  if (fs.existsSync(path.join(OUT, 'voice'))) execFileSync('python3', [path.join(__dirname, 'mix.py'), NAME], { stdio: 'inherit' });
  await browser.close();
})();
