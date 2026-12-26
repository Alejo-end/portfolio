// Steady frame capture of a scroll-driven page: fake clock, one scroll step and one
// 1/30 s tick per frame, then a screenshot. Usage: url outdir from to seconds [w h]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [url, out, from, to, secs, w = '1280', h = '720', settle = '3000'] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=metal','--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.clock.install();
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.clock.runFor(+settle);
  await p.waitForTimeout(1500);
  const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await p.evaluate((y) => window.scrollTo(0, y), Math.round(+from * H));
  await p.clock.runFor(2000);
  const n = Math.round(+secs * 30);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const e = 0.5 - 0.5 * Math.cos(Math.PI * t); // ease in and out
    await p.evaluate((y) => window.scrollTo(0, y), Math.round((+from + (+to - +from) * e) * H));
    await p.clock.runFor(1000 / 30);
    await p.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.png` });
  }
  await b.close();
})();
