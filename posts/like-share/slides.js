// פוסט "אהבתם? תסמנו ותשתפו" – לסטטוס בוואטסאפ
module.exports = ({ svg, an }) => {
const HEART = 'M0 62C-20 46 -92 2 -92 -42C-92 -72 -68 -92 -42 -92C-22 -92 -7 -80 0 -64C7 -80 22 -92 42 -92C68 -92 92 -72 92 -42C92 2 20 46 0 62Z';
// שני חיצים במעגל – כמו כפתור השיתוף בסטטוס
const share = `<g fill="none" stroke="#25d366" stroke-width="20" stroke-linecap="round" stroke-linejoin="round">
  <path d="M-66 8V-14q0 -34 34 -34H62"/><path d="M36 -80L68 -48L36 -16"/>
  <path d="M66 -8V14q0 34 -34 34H-62"/><path d="M-36 80L-68 48L-36 16"/></g>`;
const small = (x, y, d) => `<g transform="translate(${x} ${y}) scale(.3)"><path d="${HEART}" fill="#25d366" style="animation:float 2.4s ${d}s infinite both ease-out"/></g>`;

const art = svg(`
  ${[[150, 420, 0.2], [320, 180, 1.1], [520, 120, 0.6], [760, 170, 1.7], [860, 430, 0.9], [110, 180, 1.9]].map((a) => small(...a)).join('')}
  <g ${an('pop', 0.3, 0.8)}><circle cx="670" cy="290" r="170" fill="#232220"/>
    <g transform="translate(670 310) scale(1.25)"><g style="animation:beat 1.2s 1.2s infinite both;transform-box:fill-box;transform-origin:center"><path d="${HEART}" fill="#25d366"/></g></g></g>
  <g ${an('pop', 1, 0.8)}><circle cx="290" cy="290" r="170" fill="#232220"/>
    <g transform="translate(290 290) scale(1.2)"><g style="animation:nudge 2.4s 2s infinite both ease-in-out;transform-box:fill-box;transform-origin:center">${share}</g></g></g>
  <text x="670" y="530" text-anchor="middle" font-size="48" font-weight="700">תסמנו</text>
  <text x="290" y="530" text-anchor="middle" font-size="48" font-weight="700">תשתפו</text>`);

const slides = [
  art + `<div class="text"><div class="kicker">נהניתם מהתוכן?</div><h1 style="font-size:160px">אהבתם?</h1><p>תסמנו <b>💚</b> ותשתפו, כדי שעוד אנשים ילמדו על עולם הגבס.</p></div>`,
];
slides.seconds = 10;
return slides;
};
