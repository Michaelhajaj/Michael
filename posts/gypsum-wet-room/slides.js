module.exports = ({ svg, an, range, label, text }) => {
const drop = (x, y, size = 1, delay = 0, repeat = 'infinite') =>
  `<g transform="translate(${x} ${y}) scale(${size})"><path d="M0 -30C11 -12 21 0 21 11a21 21 0 1 1-42 0C-21 0-11-12 0-30Z" fill="#5aa9d6" style="animation:fall 1.1s ${delay}s ${repeat} both ease-in"/></g>`;

// שקף 1: מקלחת וסימן שאלה
const cover = () => svg(`
  <path d="M250 600V90q0 -50 60 -50h90v40" fill="none" stroke="#c9a55c" stroke-width="22" stroke-linecap="round"/>
  <path d="M320 140q80 -90 160 0Z" fill="#c9a55c"/>
  ${range(18).map((i) => drop(335 + (i % 6) * 26, 190 + Math.floor(i / 6) * 95, 0.55, ((i * 7) % 11) / 10)).join('')}
  <g ${an('pop', 0.8, 0.7)}><circle cx="690" cy="290" r="150" fill="#8fbfa6"/>${label(690, 370, '?', 230, '#121211')}</g>`);

// שקף 2: לוח רגיל מול לוח ירוק
const board = () => svg([
  [560, '#e9e4d8', 'לוח רגיל', '#a9a397', false],
  [120, '#8fbfa6', 'לוח ירוק', '#8fbfa6', true],
].map(([x, color, name, ink, ok], i) => `<g ${an('rise', 0.3 + i * 0.4, 0.7)}><rect x="${x}" y="30" width="280" height="430" rx="14" fill="${color}"/></g>
  ${ok ? '' : `<g ${an('pop', 2, 1)}><ellipse cx="${x + 140}" cy="360" rx="95" ry="70" fill="#8d7a52" opacity=".55"/><ellipse cx="${x + 90}" cy="410" rx="60" ry="38" fill="#8d7a52" opacity=".55"/></g>`}
  ${range(4).map((j) => drop(x + 50 + j * 60, 100 + (j % 2) * 50, 0.8, 0.9 + j * 0.15, '2')).join('')}
  <g ${an('pop', 2.5)}><circle cx="${x + 140}" cy="250" r="55" fill="#121211"/><path d="${ok ? `M${x + 115} 250l18 20l34-40` : `M${x + 120} 230l40 40m0-40l-40 40`}" stroke="${ok ? '#e2c88f' : '#e8766f'}" stroke-width="13" fill="none" stroke-linecap="round"/></g>
  ${label(x + 140, 535, name, 48, ink)}`).join(''));

// שקף 3: המחיצה יושבת על שורת בלוקים שחורים
const block = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#33322f" stroke="#8d949a" stroke-width="4"/>` +
  range(3).map((k) => `<rect x="${x + w * (0.1 + k * 0.3)}" y="${y + h * 0.22}" width="${w * 0.2}" height="${h * 0.56}" rx="4" fill="#0b0b0a"/>`).join('');
const base = () => svg(`
  <rect x="60" y="500" width="840" height="30" fill="#6f6a61"/>
  ${range(4).map((i) => `<g ${an('drop', 0.3 + i * 0.3)}>${block(120 + i * 182, 400, 176, 100)}</g>`).join('')}
  <g ${an('rise', 1.7, 0.7)}><rect x="120" y="50" width="722" height="346" fill="#8fbfa6"/>
    <path d="M361 50v346M601 50v346" stroke="#6f9a85" stroke-width="5"/></g>
  <g ${an('pop', 2.5)}>${label(480, 225, 'מחיצת גבס ירוק', 52, '#121211')}</g>
  <g ${an('pop', 2.9)}>${label(480, 582, 'שורת בלוקים שחורים', 46, '#e2c88f')}</g>
  ${range(6).map((i) => drop(i < 3 ? 40 + i * 25 : 870 + (i - 3) * 28, 455, 0.6, i * 0.2)).join('')}`);

// שקף 4: שכבות הקיר
const layers = () => svg([
  ['#8d949a', 'פרופילים'],
  ['#8fbfa6', 'לוח ירוק'],
  ['#3f6fb5', 'איטום'],
  ['#b9ad97', 'דבק קרמיקה'],
  ['#f4f0e8', 'קרמיקה'],
].map(([color, name], i) => {
  const x = 800 - i * 160;
  return `<g ${an('slide', 0.3 + i * 0.45, 0.6)}><rect x="${x}" y="40" width="110" height="430" rx="8" fill="${color}"/>
    ${i === 0 ? range(2).map((j) => `<rect x="${x + 25 + j * 40}" y="55" width="20" height="400" fill="#121211"/>`).join('') : ''}
    ${i === 4 ? range(3).map((j) => `<path d="M${x} ${148 + j * 107}h110" stroke="#a9a397" stroke-width="5"/>`).join('') : ''}
    <circle cx="${x + 55}" cy="505" r="24" fill="#c9a55c"/>${label(x + 55, 515, i + 1, 28, '#121211')}
    ${label(x + 55, i % 2 ? 592 : 565, name, 28)}</g>`;
}).join(''));

// שקף 5: המים נעצרים באיטום
const shower = () => svg(`
  <rect x="190" y="40" width="70" height="396" fill="#8fbfa6"/>
  ${block(190, 440, 70, 70)}
  <rect x="270" y="40" width="34" height="470" fill="#3f6fb5" style="animation:grow 1.2s .4s both ease-out;transform-box:fill-box;transform-origin:center"/>
  <rect x="314" y="40" width="50" height="470" fill="#f4f0e8"/>
  <rect x="190" y="510" width="580" height="40" fill="#6f6a61"/>
  <rect x="270" y="478" width="260" height="32" fill="#3f6fb5" ${an('pop', 1.4)}/>
  ${range(12).map((i) => `<g transform="rotate(35 ${480 + (i % 4) * 70} ${120 + Math.floor(i / 4) * 110})">${drop(480 + (i % 4) * 70, 120 + Math.floor(i / 4) * 110, 0.7, ((i * 5) % 9) / 8)}</g>`).join('')}
  <path d="M330 505V60" stroke="#e2c88f" stroke-width="6" stroke-dasharray="14 14" ${an('pop', 2)}/>
  ${label(150, 280, 'יבש', 44, '#8fbfa6')}${label(850, 280, 'רטוב', 44, '#5aa9d6')}`);

// שקף 6: תקרה ואוורור
const vent = () => svg(`
  <rect x="80" y="50" width="800" height="70" rx="8" fill="#e9e4d8" ${an('rise', 0.2)}/>
  ${label(480, 98, 'תקרה: לוח לבן', 36, '#121211')}
  <g transform="translate(480 250)"><circle r="105" fill="none" stroke="#c9a55c" stroke-width="14"/>
    <g style="animation:spin .9s linear infinite">${[0, 120, 240].map((r) => `<path transform="rotate(${r})" d="M0 0C50 -20 60 -75 20 -88C-10 -70 -15 -30 0 0Z" fill="#e2c88f"/>`).join('')}<circle r="88" fill="none"/></g><circle r="16" fill="#f4f0e8"/></g>
  ${range(5).map((i) => `<path d="M${240 + i * 120} 560q-35 -45 0 -90t0 -90" fill="none" stroke="#d8d2c4" stroke-width="12" stroke-linecap="round" style="animation:steam 2s ${i * 0.3}s infinite both ease-in"/>`).join('')}`);

// שקף 7: טעויות נפוצות
const mistakes = () => svg(['לוח רגיל בקיר במקום לוח ירוק', 'קרמיקה בלי איטום מתחתיה', 'פרופילים במרווחים גדולים מדי', 'מחיצה בלי שורת בלוקים בתחתית']
  .map((t, i) => `<g ${an('slide', 0.3 + i * 0.6)}><rect x="60" y="${30 + i * 140}" width="840" height="112" rx="20" fill="#232220"/>
    <circle cx="830" cy="${86 + i * 140}" r="34" fill="#c8402f"/><path d="M816 ${72 + i * 140}l28 28m0-28l-28 28" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
    <text x="765" y="${100 + i * 140}" text-anchor="start" font-size="40" font-weight="500">${t}</text></g>`).join(''));

// שקף 8: אפשר!
const yes = () => svg(`
  <g ${an('pop', 0.3, 0.8)}><circle cx="480" cy="200" r="170" fill="#8fbfa6"/>
  <path d="M400 205l55 60l110-115" fill="none" stroke="#121211" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/></g>
  ${range(8).map((i) => drop(150 + (i % 2) * 70 + (i > 3 ? 590 : 0), 70 + (i % 4) * 85, 0.8, i * 0.14)).join('')}`, 960, 400);

return [
  cover() + `<div class="text"><div class="kicker">משפצים אמבטיה או שירותים?</div><h2 style="font-size:92px">גבס בחדר רטוב,</h2><h1>אפשר?</h1><div class="swipe">החליקו לתשובה ←</div></div>`,
  board() + text('התשובה היא כן', 'אבל רק עם הלוח הנכון', 'בקירות של חדר רטוב משתמשים ב<b>לוח ירוק</b>, שעמיד בלחות הרבה יותר מלוח רגיל.'),
  base() + text('מתחילים מלמטה', 'קודם שורת בלוקים', 'בחדר רטוב בונים את המחיצה על <b>שורת בלוקים שחורים</b>, כדי להרחיק את לוח הגבס ממים שעל הרצפה.'),
  layers() + text('כך בונים נכון', 'שכבה על שכבה', 'לוח ירוק <b>עמיד לחות, אבל לא אטום למים</b>. לכן לפני הקרמיקה מגיע איטום.'),
  shower() + text('באזור המקלחת', 'איטום זה חובה', 'על לוחות הגבס צריך <b>איטום צמנטי גמיש</b>, כולל הפינות והחיבור לרצפה. באזורים עם הרבה מים אפשר גם לבחור <b>לוח צמנט</b>.'),
  vent() + text('ומה עם התקרה?', 'לוח לבן ואוורור', 'התקן הישראלי ממליץ בתקרה על <b>לוח לבן</b>, להתמודדות טובה עם עיבוי. חלון או <b>וונטה</b> מוציאים את האדים.'),
  mistakes() + text('מה לא עושים', '4 טעויות נפוצות', 'כל אחת מהן יכולה להיגמר ב<b>עובש, נפיחות או אריחים שנופלים</b>.'),
  yes() + `<div class="text"><h2>גבס בחדר רטוב?</h2><h1>אפשר!</h1><p>כשעושים את זה נכון. יש לכם שאלה? כתבו בתגובות 👇</p><div class="cta">לייעוץ והצעת מחיר חינם: <span dir="ltr">058-5766956</span></div></div>`,
];
};
