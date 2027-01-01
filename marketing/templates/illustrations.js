// איורים טכניים מקוריים (SVG) – להמחשה בלבד
(function () {
  const GOLD = "#B89B5E", INK = "#17181B";
  const C = Math.cos(Math.PI / 6), S = 0.5;
  // איזומטרי: x לאורך הקיר, y עומק, z גובה
  const P = (x, y, z) => [(x - y) * C, (x + y) * S - z];
  const pts = a => a.map(p => P(...p).map(n => n.toFixed(1)).join(",")).join(" ");
  const poly = (a, fill, stroke = INK, w = 1.4) =>
    `<polygon points="${pts(a)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const line = (a, b, stroke, w = 1.4) => {
    const p = P(...a), q = P(...b);
    return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="${stroke}" stroke-width="${w}"/>`;
  };
  // תיבה: מציג פאה קדמית (y+), צד (x+) ועליונה
  const box = (x, y, z, dx, dy, dz, f, s, t, st = INK, w = 1.2) =>
    poly([[x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], f, st, w) +
    poly([[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]], s, st, w) +
    poly([[x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], t, st, w);
  const dot = (cx, cy, n, r = 21) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${GOLD}"/><text x="${cx}" y="${cy + r * 0.36}" text-anchor="middle" font-family="Heebo" font-weight="800" font-size="${r}" fill="#111">${n}</text>`;
  const dot3 = (x, y, z, n, r) => dot(...P(x, y, z), n, r);
  const svg = (vb, body) => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid meet" direction="ltr">${body}</svg>`;
  const board = (x, y, z, dx, dz) => box(x, y, z, dx, 12, dz, "#EDEAE3", "#C9C5BC", "#F8F6F2");
  const wool = (x, y, z, dx, dz) => {
    let o = box(x, y, z, dx, 22, dz, "#D9C07E", "#BFA562", "#E6D29A", "#8C7640");
    for (let i = 12; i < dz - 6; i += 17)
      for (let j = (i % 2) * 9 + 8; j < dx - 12; j += 27)
        o += line([x + j, y + 22, z + i], [x + j + 10, y + 22, z + i + 5], "#9C8446", 1.2);
    return o;
  };
  const frame = (w, h) => {
    const m = (x, y, z, dx, dy, dz) => box(x, y, z, dx, dy, dz, "#AEB4BA", "#858C93", "#D3D7DB");
    let o = m(0, 0, 0, w, 30, 9);
    for (let x = 0; x <= w - 11; x += (w - 11) / 3) o += m(x, 0, 9, 11, 30, h - 18);
    return o + m(0, 0, h - 9, w, 30, 9);
  };

  function compare() {
    const W = 260, H = 270;
    // גבס: שלד, צמר ולוח חלקי
    let g = frame(W, H);
    g += wool(14, 4, 12, 68, H - 24) + wool(96, 4, 12, 68, H - 24);
    g += board(0, 31, 0, 92, H);
    // בלוקים: נדבכים עם טיח חלקי
    let b = "";
    const bh = H / 6;
    for (let r = 0; r < 6; r++) {
      let x = 0, first = r % 2 ? 43 : 86;
      while (x < W) {
        const len = Math.min(x === 0 ? first : 86, W - x);
        b += box(x, 0, r * bh, len - 3, 44, bh - 3, "#B7B4AE", "#8F8C86", "#CFCCC6");
        x += len;
      }
    }
    b += box(0, 44, 0, 92, 7, H - 3, "#E4DFD5", "#C6C1B6", "#EFEBE3");
    const one = s => svg("-55 -285 300 445", s);
    return [one(g), one(b)];
  }

  function layers() {
    const W = 250, H = 330;
    const gap = 120;
    let o = board(0, 0, 0, W, H) + board(0, 14, 0, W, H);                  // 4
    let f = frame(W, H);
    o += `<g>${box(0, 0, 0, 0, 0, 0, "none", "none", "none", "none")}</g>`;
    const at = (y, body) => { const [dx, dy] = P(0, y, 0); return `<g transform="translate(${dx},${dy})">${body}</g>`; };
    o = at(0, o);
    o += at(gap, wool(11, 4, 10, 68, H - 20) + wool(91, 4, 10, 68, H - 20) + wool(170, 4, 10, 68, H - 20)); // 3
    o += at(gap * 1.75, f);                                                  // 2
    o += at(gap * 2.7, board(0, 0, 0, W, H) + board(0, 22, 0, W, H));      // 1
    const mark = (y, n) => dot3(W * 0.5, y, H + 34, n, 22);
    o += mark(gap * 2.7 + 16, 1) + mark(gap * 1.75 + 15, 2) + mark(gap + 15, 3) + mark(12, 4);
    return svg("-372 -385 600 690", o);
  }

  function acoustic() {
    let o = `<defs><pattern id="hatch" width="16" height="16" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#CDCAC3"/><line x1="0" y1="0" x2="0" y2="16" stroke="#8E8B84" stroke-width="3"/></pattern></defs>`;
    o += `<rect x="0" y="0" width="900" height="70" fill="url(#hatch)" stroke="${INK}" stroke-width="2"/>`;
    for (let x = 90; x <= 810; x += 180)
      o += `<path d="M${x} 70V185" stroke="#6F757C" stroke-width="5"/><rect x="${x - 24}" y="183" width="48" height="24" fill="#AEB4BA" stroke="${INK}"/>`;
    o += `<rect x="0" y="207" width="900" height="74" fill="#DCC585" stroke="#8C7640"/>`;
    for (let x = 14; x < 880; x += 30)
      for (let y = 222; y < 275; y += 18)
        o += `<path d="M${x + (y % 36 ? 12 : 0)} ${y}q8 -9 16 0" fill="none" stroke="#9C8446" stroke-width="2"/>`;
    o += `<rect x="0" y="281" width="900" height="30" fill="#F1EEE8" stroke="${INK}" stroke-width="2"/>`;
    for (let x = 22; x < 900; x += 31) o += `<rect x="${x}" y="283" width="11" height="26" fill="#4A4B4F"/>`;
    // גלי קול: נכנסים חזקים, חוזרים חלשים
    for (let i = 0; i < 6; i++)
      o += `<path d="M${250 - i * 34} ${600 - i * 12}A${70 + i * 52} ${70 + i * 52} 0 0 1 ${250 + 20 + i * 40} ${600 - 70 - i * 52}" fill="none" stroke="${INK}" stroke-width="${6 - i * 0.6}" opacity="${0.9 - i * 0.1}" stroke-linecap="round"/>`;
    o += `<circle cx="215" cy="600" r="17" fill="${INK}"/>`;
    o += `<path d="M470 320L640 520" stroke="${GOLD}" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round" opacity=".55" transform="translate(40,0)"/>`;
    o += `<path d="M500 316L640 430" stroke="${GOLD}" stroke-width="3" stroke-dasharray="3 16" stroke-linecap="round" opacity=".4" transform="translate(110,0)"/>`;
    o += dot(850, 35, 1) + dot(720, 130, 2) + dot(850, 244, 3) + dot(850, 345, 4);
    return svg("-4 -4 908 635", o);
  }

  function hatch() {
    let o = `<defs><pattern id="hc" width="16" height="16" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="#55575C"/><line x1="0" y1="0" x2="0" y2="16" stroke="#7D7F84" stroke-width="3"/></pattern></defs>`;
    o += `<rect x="0" y="0" width="900" height="56" fill="url(#hc)"/>`;
    for (const x of [60, 350, 640, 850]) o += `<path d="M${x} 56V300" stroke="#8A9097" stroke-width="5"/>`;
    // מיזוג
    o += `<rect x="96" y="128" width="268" height="124" rx="8" fill="#D5D8DB" stroke="#111" stroke-width="2"/>`;
    for (let x = 122; x < 250; x += 18) o += `<path d="M${x} 150v80" stroke="#8A9097" stroke-width="5" stroke-linecap="round"/>`;
    o += `<circle cx="310" cy="190" r="34" fill="none" stroke="#8A9097" stroke-width="6"/><path d="M96 128V56M364 128V56" stroke="#8A9097" stroke-width="5"/>`;
    // צנרת וברז
    o += `<path d="M364 225H485V118H900" fill="none" stroke="#6E9C86" stroke-width="16" stroke-linejoin="round"/>`;
    o += `<path d="M485 150v-32" stroke="#6E9C86" stroke-width="16"/><circle cx="485" cy="170" r="20" fill="${GOLD}"/><path d="M458 170h54M485 143v54" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/>`;
    // חשמל
    o += `<rect x="700" y="196" width="86" height="64" rx="6" fill="#E9E6DF" stroke="#111" stroke-width="2"/><circle cx="722" cy="228" r="7" fill="#555"/><circle cx="764" cy="228" r="7" fill="#555"/><path d="M786 228C850 228 820 150 900 150M700 228C640 228 660 300 600 300" fill="none" stroke="#C9C5BC" stroke-width="5"/>`;
    // תקרה עם פתח
    const ceil = (x, w) => `<rect x="${x}" y="300" width="${w}" height="28" fill="#F1EEE8"/>`;
    o += ceil(0, 380) + ceil(620, 280);
    o += `<rect x="380" y="294" width="12" height="40" fill="${GOLD}"/><rect x="608" y="294" width="12" height="40" fill="${GOLD}"/>`;
    o += `<g transform="rotate(62 392 328)"><rect x="392" y="312" width="216" height="18" fill="#F1EEE8" stroke="${GOLD}" stroke-width="5"/></g>`;
    o += `<path d="M590 490C640 440 620 380 555 352" fill="none" stroke="${GOLD}" stroke-width="4" stroke-dasharray="9 9"/><path d="M572 345l-22 5 13 19z" fill="${GOLD}"/>`;
    o += dot(96, 128, 1) + dot(545, 170, 2) + dot(786, 196, 3) + dot(590, 500, 4);
    return svg("-4 -4 908 540", o);
  }

  // תוכנית תקרה כרקע
  function plan() {
    let o = `<g fill="none" stroke="${GOLD}" stroke-width="2">`;
    o += `<path d="M40 40H1040V620H700V520H40Z" stroke-width="6"/><path d="M84 84H660V476H84Z"/><path d="M104 104H640V456H104Z" stroke-dasharray="12 10"/>`;
    for (let x = 170; x <= 580; x += 102)
      for (const y of [170, 390]) o += `<circle cx="${x}" cy="${y}" r="16"/><path d="M${x - 24} ${y}h48M${x} ${y - 24}v48"/>`;
    o += `<path d="M750 110h220v140H750zM750 110l220 140M970 110L750 250"/><path d="M790 400h100v100H790zM802 412h76v76h-76z"/>`;
    o += `<path d="M40 665H1040M40 650v30M1040 650v30M660 650v30"/></g>`;
    return svg("0 0 1080 700", o);
  }

  window.ILLU = { compare, layers, acoustic, hatch, plan };
})();
