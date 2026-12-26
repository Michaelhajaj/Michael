// פוסט "שבוע טוב" – נר הבדלה, גביע, ירח וכוכבים
module.exports = ({ svg, an, range }) => {
const star = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z" fill="#e2c88f" style="animation:twinkle 1.6s ${d}s infinite both"/></g>`;
const flame = (x, d) => `<g transform="translate(${x} 205)"><path d="M0 -95C30 -55 42 -30 34 -5C26 24 -26 24 -34 -5C-42 -32 -18 -45 0 -95Z" fill="#f0a930" opacity=".85" style="animation:flicker .5s ${d}s infinite alternate ease-in-out;transform-box:fill-box;transform-origin:bottom"/></g>`;

const art = svg(`
  ${[[90, 90, 1, 0], [230, 40, 0.6, 0.4], [170, 250, 0.8, 0.9], [830, 280, 0.7, 0.2], [900, 110, 0.5, 1.1], [690, 45, 0.9, 0.7], [60, 420, 0.5, 1.3], [890, 450, 0.8, 0.5]].map((a) => star(...a)).join('')}
  <g ${an('pop', 0.3, 1)}><path d="M800 70a85 85 0 1 0 60 140a70 70 0 1 1 -60 -140Z" fill="#f4f0e8"/></g>
  <g ${an('rise', 0.6, 1)}>
    ${range(3).map((i) => `<path d="M${322 + i * 24} 215q40 90 0 180t0 165" fill="none" stroke="${i % 2 ? '#f4f0e8' : '#3f6fb5'}" stroke-width="22" stroke-linecap="round"/>`).join('')}
    ${flame(322, 0)}${flame(346, 0.17)}${flame(370, 0.31)}
  </g>
  <g ${an('rise', 1, 1)}>
    <path d="M500 300h200q0 130 -100 140q-100 -10 -100 -140Z" fill="#c9a55c"/>
    <ellipse cx="600" cy="300" rx="100" ry="18" fill="#7b2138"/>
    <rect x="588" y="438" width="24" height="90" fill="#c9a55c"/><ellipse cx="600" cy="540" rx="85" ry="20" fill="#c9a55c"/>
    <path d="M525 345q75 30 150 0" fill="none" stroke="#e2c88f" stroke-width="8"/>
  </g>`);

const slides = [
  art + `<div class="text"><div class="kicker">שבוע חדש, התחלות חדשות</div><h1 style="font-size:170px">שבוע טוב!</h1><p>שיהיה לכם שבוע של <b>ברכה, בריאות, פרנסה והצלחה</b> ✨</p></div>`,
];
slides.seconds = 10; // אורך הסרטון
return slides;
};
