(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // בידוד מילים באנגלית ומספרים כדי לשמור על כיווניות נכונה
  const t = s => esc(s).replace(/Fine Line/g, '<bdi dir="ltr">Fine&nbsp;Line</bdi>').replace(/\n/g, "<br>");

  const head = p => `<header class="head">
    <div class="kicker">${t(p.kicker)}</div>
    <h1 data-qc>${t(p.title)}</h1>
    ${p.sub ? `<p class="sub" data-qc>${t(p.sub)}</p>` : ""}
  </header>`;
  const img = (ph, label = true) => `<figure>
    <img src="../assets/photos/${esc(ph.src)}" style="object-position:${esc(ph.pos || "50% 50%")}" alt="">
    ${label && ph.label ? `<figcaption data-qc>${t(ph.label)}</figcaption>` : ""}
  </figure>`;
  const tag = p => p.tag ? `<div class="tag" data-qc>${t(p.tag)}</div>` : "";
  const note = `<div class="tag" data-qc>איור להמחשה</div>`;
  const legend = a => `<ol class="legend">${a.map((x, i) => `<li data-qc><b>${i + 1}</b><span>${t(x)}</span></li>`).join("")}</ol>`;
  const items = (a, cls) => `<ol class="${cls}">${a.map(([h, d], i) =>
    `<li data-qc><b>${i + 1}</b><div><strong>${t(h)}</strong><span>${t(d)}</span></div></li>`).join("")}</ol>`;

  const T = {
    hero: p => `${img(p.photos[0], false)}<div class="shade"></div>${tag(p)}${head(p)}`,
    compare: p => {
      const d = ILLU.compare();
      return `${head(p)}<div class="cols">${p.columns.map((c, i) => `<section>
        <div class="art">${d[i]}</div><h2 data-qc>${t(c.name)}</h2>
        <ul>${c.points.map(x => `<li data-qc>${t(x)}</li>`).join("")}</ul></section>`).join("")}</div>${note}`;
    },
    acoustic: p => `${head(p)}<div class="art">${ILLU.acoustic()}</div>${legend(p.legend)}${note}`,
    duo: p => `${head(p)}<div class="photos">${p.photos.map(x => img(x)).join("")}</div>${tag(p)}`,
    beforeafter: p => `${head(p)}<div class="photos">${p.photos.map(x => img(x)).join("")}</div>${tag(p)}`,
    layers: p => `${head(p)}<div class="split"><div class="art">${ILLU.layers()}</div>${legend(p.legend)}</div>${note}`,
    list: p => `${head(p)}${items(p.items, "rows")}`,
    hatch: p => `${head(p)}<div class="art">${ILLU.hatch()}</div>${legend(p.legend)}${note}`,
    mosaic: p => `${head(p)}<div class="grid">${p.photos.map(x => img(x)).join("")}</div>${tag(p)}`,
    steps: p => `<div class="bgplan">${ILLU.plan()}</div>${head(p)}${items(p.items, "timeline")}`
  };

  const footer = B => `<footer>
    <div class="id"><img src="${B.logo}" alt="">
      <div><div class="name" data-qc>${t(B.name)}</div><div class="areas" data-qc>${t(B.areasShort)}</div></div></div>
    <div class="call"><small data-qc>ייעוץ והצעת מחיר</small><strong data-qc data-phone dir="ltr">${esc(B.phone)}</strong></div>
  </footer>`;

  window.renderPost = function (root, p, format, B) {
    if (format === "cover") {
      root.className = "canvas cover";
      root.innerHTML = `<img class="bg" src="../assets/photos/${esc(B.cover.photo)}" alt=""><div class="veil"></div>
        <div class="safe"><img src="${B.logo}" alt=""><h1 data-qc>${t(B.name)}</h1>
        <p data-qc>${t(B.cover.services)}</p><div class="line" data-qc><strong data-phone dir="ltr">${esc(B.phone)}</strong><span>${t(B.areasShort)}</span></div></div>`;
      return;
    }
    root.className = `canvas ${format} tpl-${p.template}`;
    root.innerHTML = `<main>${T[p.template](p)}</main>${footer(B)}`;
    // חיתוך איורים איזומטריים לגבולות הציור כדי למלא את השטח
    root.querySelectorAll(".cols .art svg, .split .art svg").forEach(s => {
      const b = s.getBBox();
      s.setAttribute("viewBox", `${b.x - 8} ${b.y - 8} ${b.width + 16} ${b.height + 16}`);
    });
  };

  window.captionFor = (p, B) =>
    `${p.title.replace(/\n/g, " ")}\n\n${p.caption}\n\n${B.cta}\n\n${B.name}\n📞 ${B.phone}\n📍 ${B.areasFull}\n\n${p.tags.map(x => "#" + x).join(" ")}\n`;
})();
