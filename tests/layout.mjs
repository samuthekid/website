// Opens every translated page in Chrome at 11 screen sizes and lists what looks wrong, and the JavaScript errors. Then checks that pictures are sharp on Retina.
// Needs Google Chrome on a Mac, and the site at BASE: npm run build && npm run preview
// All pages: npm run test:layout    Some pages: npm run test:layout -- /shan-shui/
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

const BASE = process.env.BASE ?? 'http://localhost:4321';
const PORT = 9334;
const SCREENS = [[320, 568], [360, 740], [390, 844], [430, 932], [844, 390], [768, 1024], [820, 1180], [1180, 820], [1280, 800], [1920, 1080], [2560, 1440]];
// ponytail: waits for a new Retina capture. Delete the name when the picture changes.
const KNOWN_BLURRY = /\/menu\./;
const pages = [...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/samuapps\.dev(.*?)<\/loc>/g)]
  .map((m) => m[1]).filter((p) => !/\/(privacy|support)$/.test(p) && new RegExp(process.argv[2] ?? '').test(p));

const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(`${tmpdir()}/layout-`)}`, 'about:blank'], { stdio: 'ignore' });
process.on('exit', () => chrome.kill());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = (path, options) => fetch(`http://127.0.0.1:${PORT}/json/${path}`, options).then((r) => r.json());
for (let i = 0; i < 50 && !(await api('version').catch(() => 0)); i++) await sleep(200);

async function openTab() {
  const socket = new WebSocket((await api('new?about:blank', { method: 'PUT' })).webSocketDebuggerUrl);
  await new Promise((r) => (socket.onopen = r));
  const waiting = {};
  let n = 0;
  const errors = new Set();
  socket.onmessage = (e) => {
    const { id, result, method, params } = JSON.parse(e.data);
    if (id) waiting[id]?.(result ?? {});
    if (method === 'Runtime.exceptionThrown') errors.add(params.exceptionDetails.exception?.description?.split('\n')[0] ?? params.exceptionDetails.text);
    if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.add(`${params.entry.text} ${params.entry.url ?? ''}`);
  };
  const send = (method, params = {}) => new Promise((r) => { waiting[++n] = r; socket.send(JSON.stringify({ id: n, method, params })); });
  for (const part of ['Page', 'Runtime', 'Log']) await send(`${part}.enable`);
  return {
    errors: () => { const all = [...errors]; errors.clear(); return all; },
    size: (width, height, deviceScaleFactor = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: width < 1200 }),
    go: async (path) => { await send('Page.navigate', { url: BASE + path }); await sleep(700); },
    run: async (fn) => (await send('Runtime.evaluate', { expression: `(${fn})()`, returnByValue: true, awaitPromise: true })).result?.value ?? ['the check did not run'],
  };
}

// These two functions run inside the page.
function findProblems() {
  const found = new Set();
  const box = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r; };
  const menu = document.querySelector('.langs-menu summary')?.getBoundingClientRect();
  if (!menu) return ['no language menu: is this the right page?'];
  if (document.documentElement.scrollWidth > innerWidth) found.add('the page scrolls sideways');
  const button = document.querySelector('.hero .store-btn, .btn');
  if (button && button.getBoundingClientRect().bottom > innerHeight) found.add('the hero download button needs a scroll');
  for (const e of document.querySelectorAll('.app-card__tagline'))
    if (new Set([...box(e).getClientRects()].map((r) => Math.round(r.top))).size > 1) found.add(`card text has 2 lines: ${e.textContent}`);
  for (const e of document.querySelectorAll('h1, .logo, .tagline, a.name, .slot')) {
    const r = e.matches('h1, .tagline') ? box(e).getBoundingClientRect() : e.getBoundingClientRect();
    if (r.width && r.right > menu.left && r.left < menu.right && r.top < menu.bottom && r.bottom > menu.top) found.add(`the language menu covers ${e.tagName}`);
  }
  for (const e of document.querySelectorAll('h1, h2, h3, p, button, a, dt, dd, code, kbd, .tabs span, .spec div'))
    if (e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') found.add(`cut text: ${e.textContent.trim().slice(0, 30)}`);
  for (const e of document.querySelectorAll('h1, h2, .hero p, .store-btn, .btn, .faq p, footer a')) {
    const r = box(e).getBoundingClientRect();
    if (r.width && (r.left < -1 || r.right > innerWidth + 1)) found.add(`text out of the screen: ${e.textContent.trim().slice(0, 30)}`);
  }
  return [...found];
}
async function findBlurry() { // A picture with 80% of the pixels of a Retina screen still looks sharp.
  for (const i of document.images) i.loading = 'eager';
  await new Promise((r) => setTimeout(r, 1200));
  const all = await Promise.all([...document.images].filter((i) => i.clientWidth && i.currentSrc && !/\.svg/.test(i.currentSrc) && getComputedStyle(i).imageRendering !== 'pixelated').map(async (i) => {
    const { width } = await createImageBitmap(await (await fetch(i.currentSrc)).blob()).catch(() => ({ width: 0 }));
    return width < i.clientWidth * devicePixelRatio * 0.8 && `blurry: ${new URL(i.currentSrc).pathname} has ${width} px and needs ${Math.round(i.clientWidth * devicePixelRatio)}`;
  }));
  return [...new Set(all.filter(Boolean))];
}

let bad = 0;
const total = pages.length;
const report = (page, where, problems) => { for (const p of problems) { bad++; console.log(`${page} ${where}: ${p}`); } };
await Promise.all(Array.from({ length: 6 }, async () => {
  const tab = await openTab();
  for (let page; (page = pages.shift()); ) {
    await tab.go(page);
    for (const [w, h] of SCREENS) { await tab.size(w, h); await sleep(90); report(page, `${w}x${h}`, await tab.run(findProblems)); }
    report(page, 'JavaScript', tab.errors());
    if (/^\/([a-z]{2}(-[a-z]+)?\/)/.test(page)) continue; // The pictures are the same in all languages.
    for (const [w, scale] of [[1440, 2], [390, 2]]) { await tab.size(w, 900, scale); await tab.go(page); report(page, `${w}@${scale}x`, (await tab.run(findBlurry)).filter((p) => !KNOWN_BLURRY.test(p))); }
  }
}));
console.log(bad || !total ? `${bad} problems in ${total} pages` : `Layout ok in ${total} pages`);
process.exit(bad || !total ? 1 : 0);
