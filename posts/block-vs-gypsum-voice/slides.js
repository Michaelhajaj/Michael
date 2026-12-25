// אותם שקפים כמו בפוסט "בלוק או גבס", עם שקף נוסף שמסביר איך בונים קיר גבס
module.exports = (kit) => {
const { svg, an, range, label, text } = kit;
const slides = require('../block-vs-gypsum/slides.js')(kit);

const build = () => svg(`
  <g ${an('rise', 0.4, 0.8)}><rect x="200" y="50" width="560" height="14" fill="#8d949a"/><rect x="200" y="486" width="560" height="14" fill="#8d949a"/>
    ${range(5).map((i) => `<rect x="${200 + i * 136}" y="50" width="16" height="450" fill="#8d949a"/>`).join('')}</g>
  ${range(4).map((i) => `<rect x="${220 + i * 136}" y="68" width="112" height="414" fill="#d9a93f" ${an('drop', 3 + i * 0.3)}/>`).join('')}
  <path d="M200 390H420V190H560" fill="none" stroke="#5aa9d6" stroke-width="9" ${an('pop', 5, 0.8)}/>
  ${range(2).map((i) => `<rect x="${200 + i * 282}" y="50" width="278" height="450" fill="#e9e4d8" ${an('slide', 7 + i * 0.6, 0.8)}/>`).join('')}
  ${['פרופילים', 'צמר סלעים', 'חשמל', 'לוחות'].map((t, i) => `<g ${an('pop', [0.8, 3.4, 5.2, 7.4][i])}>${label(770 - i * 193, 580, `${i + 1}. ${t}`, 36, '#e2c88f')}</g>`).join('')}`);

slides.splice(1, 0, build() + text('איך זה עובד', 'בונים קיר בארבעה שלבים', '<b>שלד מתכת</b>, צמר סלעים לבידוד, צנרת חשמל בתוך הקיר, ולוחות גבס משני הצדדים.'));
return slides;
};
