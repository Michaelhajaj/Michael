// אותם שקפים כמו בפוסט "בלוק או גבס", עם שקף נוסף שמסביר איך בונים קיר גבס
module.exports = (kit) => {
const { svg, an, range, label, text } = kit;
const slides = require('../block-vs-gypsum/slides.js')(kit);

// מתי הקריין מגיע לכל שלב (זמני המילים של שקף 2)
const fs = require('fs');
const plain = (w) => w.replace(/[\u0591-\u05C7]/g, '');
const words = JSON.parse(fs.readFileSync(`${__dirname}/voice/2.json`, 'utf8')).map(([t, w]) => [t + 0.3, plain(w)]); // 0.3 = ההשהיה של הקול בסרטון
let from = 0;
const at = (word) => {
  from = words.findIndex(([, w], i) => i >= from && w.startsWith(word));
  if (from < 0) throw new Error(`word not found in narration: ${word}`);
  return words[from][0];
};
const starts = ['קודם', 'אחר', 'את', 'ובסוף'].map(at);
const stages = starts.map((t, i) => [t, (starts[i + 1] || words[words.length - 1][0] + 0.6) - t]); // [התחלה, משך]
const [frame, wool, power, boards] = stages;

const build = () => svg(`
  <g ${an('rise', frame[0], frame[1] * 0.8)}><rect x="200" y="50" width="560" height="14" fill="#8d949a"/><rect x="200" y="486" width="560" height="14" fill="#8d949a"/>
    ${range(5).map((i) => `<rect x="${200 + i * 136}" y="50" width="16" height="450" fill="#8d949a"/>`).join('')}</g>
  ${range(4).map((i) => `<rect x="${220 + i * 136}" y="68" width="112" height="414" fill="#d9a93f" ${an('drop', wool[0] + i * wool[1] * 0.2, wool[1] * 0.25)}/>`).join('')}
  <path d="M200 390H420V190H560" fill="none" stroke="#5aa9d6" stroke-width="9" pathLength="100" stroke-dasharray="100" style="animation:draw ${power[1] * 0.8}s ${power[0]}s both linear"/>
  ${range(2).map((i) => `<rect x="${200 + i * 282}" y="50" width="278" height="450" fill="#e9e4d8" ${an('slide', boards[0] + i * boards[1] * 0.45, boards[1] * 0.45)}/>`).join('')}
  ${['פרופילים', 'צמר זכוכית', 'חשמל', 'לוחות'].map((t, i) => `<g ${an('pop', [frame, wool, power, boards][i][0])}>${label(825 - i * 230, 580, `${i + 1}. ${t}`, 32, '#e2c88f')}</g>`).join('')}`);

slides.splice(1, 0, build() + text('איך זה עובד', 'בונים קיר בארבעה שלבים', '<b>שלד מתכת</b>, צמר זכוכית לבידוד, צנרת חשמל בתוך הקיר, ולוחות גבס משני הצדדים.'));
return slides;
};
