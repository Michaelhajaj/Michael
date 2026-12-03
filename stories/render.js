const { chromium } = require('playwright');
(async () => {
  const only = process.argv.slice(2).map(Number);
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const list = only.length ? only : [...Array(32).keys()];
  for (const i of list) {
    await pg.goto(`file:///home/user/Michael/stories/story.html?i=${i}`);
    await pg.waitForSelector('body[data-ready]'); await pg.waitForTimeout(300);
    await pg.screenshot({ path: `/home/user/Michael/stories/post-${String(i+1).padStart(2,'0')}.png` });
  }
  await b.close();
})();
