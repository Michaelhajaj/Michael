// הפקת כל התמונות + בדיקות איכות.  npm run export   |   npm run export -- 05  (פוסט אחד)
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");

const root = __dirname;
global.window = {};
require("./content/config.js");
require("./content/posts.js");
require("./templates/templates.js");
const { BRAND, POSTS, captionFor } = window;

const only = process.argv[2];
const SIZES = { post: [1080, 1350], story: [1080, 1920], cover: [1640, 624] };
const page_url = pathToFileURL(path.join(root, "templates/render.html")).href;
const out = (...p) => { const f = path.join(root, ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const problems = [];

  async function shoot(id, format, files) {
    const [width, height] = SIZES[format];
    await page.setViewportSize({ width, height });
    await page.goto(`${page_url}?post=${id}&format=${format}`, { waitUntil: "load" });
    const errs = await page.evaluate(async phone => {
      await document.fonts.ready;
      const e = [];
      for (const i of document.images) { await i.decode().catch(() => {}); if (!i.naturalWidth) e.push("תמונה לא נטענה: " + i.src); }
      for (const f of ["900 20px 'Frank Ruhl'", "400 20px Heebo"]) if (!document.fonts.check(f, "א")) e.push("גופן לא נטען: " + f);
      const c = document.querySelector("#canvas").getBoundingClientRect();
      const main = document.querySelector("main");
      const limit = (main || document.querySelector("#canvas")).getBoundingClientRect();
      for (const el of document.querySelectorAll("[data-qc]")) {
        const r = el.getBoundingClientRect(), box = el.closest("footer") ? c : limit;
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1 || el.scrollWidth > el.clientWidth + 1 && el.clientWidth)
          e.push("טקסט חתוך: " + el.textContent.trim().slice(0, 40));
      }
      for (const a of document.querySelectorAll(".art, .photos, .grid")) if (a.getBoundingClientRect().height < 300) e.push("אזור התמונה קטן מדי");
      for (const p of document.querySelectorAll("[data-phone]")) if (p.textContent.replace(/\D/g, "") !== phone) e.push("מספר טלפון שגוי");
      return e;
    }, "0585766956");
    errs.forEach(x => problems.push(`${id} [${format}] ${x}`));
    const first = out("exports", files[0]);
    await page.screenshot({ path: first });
    files.slice(1).forEach(f => fs.copyFileSync(first, out("exports", f)));
  }

  for (const p of POSTS.filter(p => !only || p.id.startsWith(only))) {
    await shoot(p.id, "post", [`instagram-post/${p.id}.png`, `facebook-post/${p.id}.png`]);
    await shoot(p.id, "story", [`instagram-story/${p.id}.png`]);
    fs.writeFileSync(out("posts", p.id + ".txt"), captionFor(p, BRAND));
    console.log("✓", p.id);
  }
  if (!only) await shoot(POSTS[0].id, "cover", ["facebook-cover/facebook-cover.png"]);
  await browser.close();

  if (problems.length) { console.error("\nבקרת איכות נכשלה:\n" + problems.join("\n")); process.exit(1); }
  console.log("בקרת איכות אוטומטית עברה");
})();
