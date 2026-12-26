// Frames of the real device view (weather-pixel.html, preview mode) at a steady 30 fps.
// Usage: htmlpath outdir scene seconds [zoom]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [html, out, scene, secs, zoom = '4'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  await p.clock.install({ time: new Date('2026-12-20T22:00:00') });
  await p.goto('file://' + html + '?zoom=' + zoom + '&scene=' + encodeURIComponent(scene));
  await p.clock.runFor(4000);
  const c = p.locator('#defaultCanvas0');
  const n = Math.round(+secs * 30);
  for (let i = 0; i < n; i++) {
    await p.clock.runFor(1000 / 30);
    await c.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.png` });
  }
  await b.close();
})();
