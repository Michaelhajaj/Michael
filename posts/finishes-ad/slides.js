// פרסומת: כל הגמרים הדקורטיביים. הדוגמאות הן הדמיות מצוירות (לא צילומים).
module.exports = ({ svg, an, range, text }) => {
// אקראיות קבועה, כדי שכל צילום יוצא זהה
const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = (id, freq, v, alpha, seed = 7) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="${seed}"/>
  <feColorMatrix values="0 0 0 0 ${v} 0 0 0 0 ${v} 0 0 0 0 ${v} ${alpha} 0 0 0 -${alpha / 2.4}"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
const W = 700, H = 520;
const base = (fill, extra = '') => `<rect width="${W}" height="${H}" fill="${fill}" ${extra}/>`;
const dots = (n, seed, colors, r1, r2, o = 1) => { const r = rnd(seed); return range(n).map(() =>
  `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(r1 + r() * (r2 - r1)).toFixed(1)}" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${o}"/>`).join(''); };
const lines = (n, seed, vertical, color, width, o) => { const r = rnd(seed); return range(n).map((i) => {
  const p = (i + r()) * (vertical ? W : H) / n, a = r() * 120, len = 200 + r() * 600;
  return `<path d="M${vertical ? `${p.toFixed(1)} ${(a - 60).toFixed(0)}v${len.toFixed(0)}` : `${(a - 60).toFixed(0)} ${p.toFixed(1)}h${len.toFixed(0)}`}" stroke="${color}" stroke-width="${width}" opacity="${(o * (0.4 + r())).toFixed(2)}"/>`; }).join(''); };

const T = {
  glitter: (id) => base('#3b2f4f') + dots(1600, 11, ['#e2c88f', '#fff', '#b9a6e8', '#8f7136'], 0.8, 3) +
    range(14).map((i) => { const r = rnd(50 + i * 97); r(); return `<g transform="translate(${40 + r() * 620} ${40 + r() * 440})"><path d="M0 -20L4 -4L20 0L4 4L0 20L-4 4L-20 0L-4 -4Z" fill="#fff" style="animation:twinkle 1s ${(i % 5) * 0.2}s infinite both"/></g>`; }).join(''),
  silk: (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9a993"/><stop offset=".35" stop-color="#efe6d6"/><stop offset=".55" stop-color="#c3b39b"/><stop offset=".8" stop-color="#f4eddf"/><stop offset="1" stop-color="#ad9d86"/></linearGradient></defs>` +
    base(`url(#${id})`) + (() => { const r = rnd(5); return range(260).map(() => { const x = r() * W, y = r() * H; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q${40 + r() * 40} ${-10 - r() * 30} ${100 + r() * 60} ${-30 - r() * 40}" fill="none" stroke="${r() > 0.5 ? '#fff' : '#94836b'}" stroke-width="${(1 + r() * 4).toFixed(1)}" opacity="${(0.15 + r() * 0.3).toFixed(2)}"/>`; }).join(''); })(),
  suede: (id) => `<defs>${noise(id, 0.016, 0.05, 2.2, 3)}${noise(id + 'b', 0.3, 1, 1.1)}</defs>` + base('#8a5a44') + base('#000', `filter="url(#${id})"`) + base('#000', `filter="url(#${id}b)" opacity=".45"`),
  jeans: (id) => base('#3d5f8c') + lines(170, 3, true, '#9db8dc', 1.6, 0.3) + lines(150, 9, false, '#c4d5ee', 1.2, 0.25) + lines(60, 21, true, '#1f3558', 2.5, 0.35),
  concrete: (id) => `<defs>${noise(id, 0.012, 0.15, 2.4)}${noise(id + 'b', 0.2, 0.2, 1)}</defs>` + base('#8c8b87') + base('#000', `filter="url(#${id})"`) + base('#000', `filter="url(#${id}b)" opacity=".5"`) +
    [110, 590].map((x) => [120, 400].map((y) => `<circle cx="${x}" cy="${y}" r="12" fill="#5f5e5a"/>`).join('')).join(''),
  linen: (id) => base('#cdbfa4') + lines(190, 13, true, '#fffaf0', 1.4, 0.45) + lines(150, 17, false, '#8a785a', 1.4, 0.35) + lines(60, 29, false, '#fff', 2.4, 0.3),
  arava: (id) => `<defs>${noise(id, 0.018, 0.35, 2, 12)}${noise(id + 'b', 0.6, 0.25, 1.4)}</defs>` + base('#bca784') + base('#000', `filter="url(#${id})"`) + base('#000', `filter="url(#${id}b)" opacity=".6"`),
  acrylic: (id) => base('#d8c9ab') + dots(3400, 23, ['#efe4cc', '#b8a483', '#c9b794', '#9d8a6b'], 1.5, 4.5),
  terno: (id) => base('#cfc8bb') + dots(1500, 31, ['#e8e3da', '#aaa294', '#bdb6a8'], 1.5, 4) + (() => { const r = rnd(41); return range(420).map(() => `<path d="M${(r() * W).toFixed(0)} ${(r() * H).toFixed(0)}v${(20 + r() * 70).toFixed(0)}" stroke="${r() > 0.35 ? '#8d8577' : '#fff'}" stroke-width="${(1.5 + r() * 4).toFixed(1)}" stroke-linecap="round" opacity=".6"/>`).join(''); })(),
};

// קיר ש"נצבע" ברולר
const wall = (key) => svg(`<g transform="translate(130 40)"><svg width="${W}" height="${H}">${T[key]('t' + key)}</svg></g>
  <rect x="128" y="38" width="704" height="524" fill="#e9e4d8" style="animation:wipe 1.3s .15s both ease-in-out;transform-box:fill-box;transform-origin:bottom"/>
  <g style="animation:roll 1.3s .15s both ease-in-out"><rect x="300" y="18" width="360" height="56" rx="28" fill="#c9a55c"/>
    <path d="M660 46h50v70H480v60" fill="none" stroke="#8d949a" stroke-width="12"/><rect x="462" y="172" width="36" height="90" rx="12" fill="#c9a55c"/></g>
  <rect x="142" y="514" width="120" height="34" rx="17" fill="#000" opacity=".55"/><text x="202" y="539" text-anchor="middle" font-size="22">להמחשה</text>`);

const names = ['גליטר', 'משי פראי', 'זמש', 'ג׳ינס', 'בטון', 'פשתן', 'טיח ערבה', 'שליכט אקרילי', 'שליכט טרנו'];
const keys = Object.keys(T);
const grid = () => svg(keys.map((k, i) => { const x = 615 - (i % 3) * 270, y = 5 + Math.floor(i / 3) * 200;
  return `<g ${an('pop', 0.15 + i * 0.12, 0.5)}><svg x="${x}" y="${y}" width="250" height="150" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${T[k]('g' + k)}</svg>
    <text x="${x + 125}" y="${y + 186}" text-anchor="middle" font-size="30" font-weight="700">${names[i]}</text></g>`; }).join(''));

// לכל גמר: איך נראה, איך עושים, איפה מתאים
const info = [
  ['נצנוץ עדין שמשתנה עם האור', 'שלוש שכבות על קיר חלק', 'חדרי ילדים, קיר מרכזי, חנויות'],
  ['ברק פנינתי ואלגנטי', 'משיכות מברשת על קיר חלק', 'סלון, חדר שינה'],
  ['רכות ועומק מעונן', 'שכבות רולר, ואז משיכות X', 'חדר שינה, פינת ישיבה'],
  ['מראה של בד ג׳ינס', 'סירוק לאורך ולרוחב בצבע רטוב', 'חדרי נוער, משרדים'],
  ['בטון חשוף, בלי לבנות בטון', 'שתי שכבות וספוג בתנועות עגולות', 'קיר טלוויזיה, עסקים'],
  ['מרקם אריג טבעי ונקי', 'עבודת מברשת בקטעים', 'חדר שינה, חדר עבודה'],
  ['טיח מינרלי, חמים ונושם', 'שתי שכבות במאלג׳, מהודק או מוחלק', 'סלון, קליניקה, ובביצוע נכון גם חדר רטוב'],
  ['ציפוי צבעוני עם גרגר', 'יסוד, מאלג׳ ויצירת מרקם', 'בעיקר חזיתות וקירות חוץ'],
  ['מראה מינרלי, בכמה מרקמים', 'חלק, מסורק או מחוספס', 'קירות חוץ ופנים'],
];

return [
  grid() + `<div class="text"><h1 style="font-size:92px">הכל אני עושה!</h1><p><b>צביעה דקורטיבית ושליכט</b> לבית ולעסק</p></div>`,
  ...keys.map((k, i) => wall(k) + text(`${i + 1} מתוך 9 · ${info[i][0]}`, names[i], `<b>איך:</b> ${info[i][1]}<br><b>מתאים ל:</b> ${info[i][2]}`)),
  grid() + `<div class="text"><h2>איזה גמר בא לכם?</h2><p>ייעוץ והצעת מחיר חינם</p><div class="cta">התקשרו: <span dir="ltr">058-5766956</span></div></div>`,
];
};
