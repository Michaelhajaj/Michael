module.exports = (kit) => {
const { svg, an, range, label, text } = kit;
// משתמשים בחלק מהאיורים של פוסט החדר הרטוב
const wet = require('../gypsum-wet-room/slides.js')(kit);
const art = (i) => wet[i].split('<div class="text">')[0];
const profiles = (from, delay) => range(6).map((i) => `<rect x="${140 + i * 134}" y="60" width="18" height="470" fill="#8d949a" ${an(from, delay + i * 0.2)}/>`).join('') +
  `<rect x="140" y="60" width="688" height="16" fill="#8d949a"/><rect x="140" y="514" width="688" height="16" fill="#8d949a"/>`;

const cover = () => svg(`
  <g ${an('rise', 0.2, 0.8)}>${range(5).map((r) => range(6).map((c) => `<rect x="${120 + c * 122}" y="${40 + r * 92}" width="116" height="86" rx="4" fill="#e9e4d8" ${an('pop', 0.4 + (r + c) * 0.12)}/>`).join('')).join('')}</g>
  <g ${an('pop', 2)}><circle cx="480" cy="195" r="92" fill="none" stroke="#c9a55c" stroke-width="16"/><rect x="330" y="370" width="300" height="70" rx="30" fill="#c9a55c"/><rect x="460" y="440" width="40" height="60" fill="#c9a55c"/></g>`);

const frame = () => svg(`${profiles('drop', 0.4)}
  <g ${an('pop', 2.2)}><path d="M292 300h98" stroke="#e2c88f" stroke-width="6"/><path d="M292 282v36M390 282v36" stroke="#e2c88f" stroke-width="6"/>${label(341, 260, '40 ס״מ', 34, '#e2c88f')}</g>
  ${label(480, 590, 'ניצבים בעובי 0.6 מ״מ', 42)}`);

const pipes = () => svg(`${profiles('rise', 0.1)}
  <path d="M180 470H360V250H430" fill="none" stroke="#5aa9d6" stroke-width="16" ${an('slide', 1.2, 0.9)}/>
  <path d="M180 430H320V210H430" fill="none" stroke="#e8766f" stroke-width="16" ${an('slide', 1.7, 0.9)}/>
  <rect x="560" y="260" width="240" height="90" rx="8" fill="#c9a55c" ${an('pop', 3)}/>
  <g ${an('pop', 3.4)}>${label(680, 320, 'חיזוק', 44, '#121211')}</g>
  ${label(480, 590, 'צנרת וחיזוקים לפני שסוגרים', 42)}`);

const tiles = () => svg(`
  <rect x="200" y="40" width="560" height="470" fill="#3f6fb5"/>
  ${range(5).map((r) => range(4).map((c) => `<rect x="${200 + c * 141}" y="${40 + (4 - r) * 94}" width="137" height="90" fill="#f4f0e8" ${an('drop', 0.4 + r * 0.6 + c * 0.1)}/>`).join('')).join('')}
  <rect x="200" y="510" width="560" height="16" fill="#e2c88f" ${an('slide', 4.2, 0.8)}/>
  <g ${an('pop', 4.8)}>${label(480, 585, '3 מ״מ רובה · 6 מ״מ סיליקון בפינות', 42, '#e2c88f')}</g>`);

const end = () => svg(`
  <g ${an('pop', 0.3, 0.8)}>${range(3).map((r) => range(4).map((c) => `<rect x="${236 + c * 123}" y="${30 + r * 93}" width="118" height="88" rx="6" fill="#e9e4d8"/>`).join('')).join('')}</g>
  <g ${an('pop', 1.2)}><circle cx="480" cy="168" r="95" fill="#8fbfa6"/><path d="M432 170l35 38l68-70" fill="none" stroke="#121211" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></g>`, 960, 340);

return [
  cover() + `<div class="text"><div class="kicker">משפצים את האמבטיה?</div><h1>קירות אמבטיה</h1><p>איך בונים אותם <b>נכון</b> מגבס.</p><div class="swipe">צפו עד הסוף</div></div>`,
  art(2) + text('שלב 1', 'שורת בלוקים בתחתית', 'את המחיצה בונים על <b>שורת בלוקים שחורים</b>, כדי להרחיק את הגבס ממים שעל הרצפה.'),
  frame() + text('שלב 2', 'שלד חזק וצפוף', 'פרופילים מגולוונים, <b>ניצבים בעובי 0.6 מ״מ</b> ובמרחק <b>40 ס״מ</b> זה מזה, כדי שהקרמיקה תשב על קיר יציב.'),
  pipes() + text('שלב 3', 'הכל בתוך הקיר', 'צנרת וחשמל עוברים בתוך המחיצה, ומוסיפים <b>חיזוקים</b> לכיור, לארון ולמדפים.'),
  art(1) + text('שלב 4', 'לוח ירוק', 'סוגרים את הקירות ב<b>לוח ירוק</b> עמיד לחות.'),
  art(4) + text('שלב 5', 'איטום', 'על לוחות הגבס צריך <b>איטום צמנטי גמיש</b>, כולל פינות ותחתית. לוח ירוק לבד לא אטום למים.'),
  tiles() + text('שלב 6', 'קרמיקה וגמר', 'מדביקים על האיטום במרווחים של <b>3 מ״מ</b> וממלאים ב<b>רובה אקרילית</b>. בפינות משאירים <b>6 מ״מ</b> וממלאים ב<b>סיליקון סניטרי</b>.'),
  end() + `<div class="text"><h2>רוצים קירות אמבטיה</h2><h1>כמו שצריך?</h1><p>דברו איתנו 👇</p><div class="cta">לייעוץ והצעת מחיר חינם: <span dir="ltr">058-5766956</span></div></div>`,
];
};
