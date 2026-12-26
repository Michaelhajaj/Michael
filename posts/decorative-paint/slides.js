// פוסט צביעה דקורטיבית – רולר "צובע" על הקיר את המרקם
module.exports = ({ svg, an, range, text }) => {
const noise = (id, freq, color, alpha) => `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" seed="7"/>
  <feColorMatrix values="0 0 0 0 ${color} 0 0 0 0 ${color} 0 0 0 0 ${color} ${alpha} 0 0 0 -${alpha / 2.4}"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
const rect = (fill, extra = '') => `<rect x="130" y="40" width="700" height="520" rx="10" fill="${fill}" ${extra}/>`;

// קיר שנצבע מלמעלה למטה
const wall = (texture) => svg(`${rect('#e9e4d8')}${texture}
  <rect x="130" y="40" width="700" height="520" fill="#121211" opacity="0"/>
  <rect x="128" y="38" width="704" height="524" fill="#e9e4d8" style="animation:wipe 2.6s .4s both ease-in-out;transform-box:fill-box;transform-origin:bottom"/>
  <g style="animation:roll 2.6s .4s both ease-in-out">
    <rect x="300" y="18" width="360" height="56" rx="28" fill="#c9a55c"/>
    <path d="M660 46h50v70H480v60" fill="none" stroke="#8d949a" stroke-width="12"/><rect x="462" y="172" width="36" height="90" rx="12" fill="#c9a55c"/></g>`);

const arava = () => wall(`<defs>${noise('a', 0.02, 0.35, 2)}</defs>${rect('#b9a887')}${rect('#000', 'filter="url(#a)"')}`);
const concrete = () => wall(`<defs>${noise('c', 0.012, 0.15, 2.4)}</defs>${rect('#8c8b87')}${rect('#000', 'filter="url(#c)"')}
  ${[260, 700].map((x) => [150, 450].map((y) => `<circle cx="${x}" cy="${y}" r="11" fill="#5f5e5a"/>`).join('')).join('')}`);
const marble = () => wall(`${rect('#f4f0e8')}<g fill="none" stroke-linecap="round">
  <path d="M130 190C260 170 300 300 430 290S560 420 690 400S790 470 830 500" stroke="#8d8a85" stroke-width="7"/>
  <path d="M300 40C330 140 420 150 470 240S610 250 660 330S770 300 830 330" stroke="#c9a55c" stroke-width="4"/>
  <path d="M130 430C220 420 250 510 370 560M430 290C420 370 350 390 340 460M660 330C700 240 690 150 760 40" stroke="#b7b3ab" stroke-width="3"/></g>`);
const metal = () => wall(`<defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#6e5526"/><stop offset=".3" stop-color="#e2c88f"/><stop offset=".5" stop-color="#8f7136"/><stop offset=".75" stop-color="#f0dcaa"/><stop offset="1" stop-color="#7a6030"/></linearGradient>${noise('n', 0.25, 1, 1.6)}</defs>
  ${rect('url(#m)')}${rect('#000', 'filter="url(#n)"')}`);

const cover = () => svg(['#b9a887', '#8c8b87', '#f4f0e8', '#c9a55c', '#7d8c7a', '#a6644b'].map((c, i) =>
  `<rect x="${60 + (i % 3) * 290}" y="${60 + Math.floor(i / 3) * 260}" width="260" height="230" rx="18" fill="${c}" ${an('pop', 0.3 + i * 0.3, 0.7)}/>`).join(''));

const slides = [
  cover() + `<div class="text"><div class="kicker">קיר שהוא הרבה יותר מצבע</div><h1>צביעה דקורטיבית</h1><p>מרקם, עומק ואופי לכל חדר בבית.</p></div>`,
  arava() + text('מרקם טבעי', 'טיח ערבה', 'מראה <b>חמים ורגוע</b> בגוונים טבעיים. מתאים לסלון, לחדר שינה ולקליניקה.'),
  concrete() + text('מראה תעשייתי', 'אפקט בטון', 'מראה <b>מודרני ונקי</b> של בטון חשוף, בלי לבנות בטון.'),
  marble() + text('מראה יוקרתי', 'אפקט שיש', 'עורקים וברק שנותנים לקיר <b>תחושה של שיש</b>.'),
  metal() + text('נגיעה של זוהר', 'צבע מטאלי', '<b>ברק עדין</b> שמשתנה עם האור. מושלם לקיר מרכזי אחד.'),
  cover() + `<div class="text"><h2>איזה קיר</h2><h1>בא לכם?</h1><p>כתבו לנו בתגובות 👇</p><div class="cta">לייעוץ והצעת מחיר חינם: <span dir="ltr">058-5766956</span></div></div>`,
];
slides.seconds = 6;
return slides;
};
