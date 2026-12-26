const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(pathToFileURL(path.join(__dirname, 'tambour.html')).href);
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: path.join(__dirname, 'tambour-guide.pdf'), format: 'A4', margin: { top: '14mm', bottom: '14mm', left: '14mm', right: '14mm' } });
  await b.close();
})();
