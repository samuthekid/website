// Checks the built pages against the rules in CLAUDE.md. A broken rule stops the build, and so the deploy.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// The download address of an app: the App Store, or the latest release on GitHub. The lock screen plug-in of Shan Shui is an extra, not the app.
const DOWNLOAD = /href="(https:\/\/(?:apps\.apple\.com\/[^"]+|github\.com\/samuthekid\/[\w.-]+\/releases\/latest(?:\/download\/(?!ShanShuiLockScreen)[\w.-]+)?))"/g;
const errors = [];
// The size of a JPEG is in its start-of-frame block.
const jpegSize = (path) => {
  const b = readFileSync(path);
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`;
};
const SITE = 'https://samuapps.dev';
const exists = (path) => [path, `${path}index.html`, `${path}.html`].some((p) => /\.\w+$/.test(p) && existsSync(`dist${p}`));
const languages = readdirSync('src/text/home').length;
const llms = readFileSync('public/llms.txt', 'utf8');
const home = readFileSync('dist/index.html', 'utf8');
const alternates = {}; // The hreflang links of each page, by address.
const pages = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));

for (const file of pages) {
  const html = readFileSync(`dist/${file}`, 'utf8');
  const fail = (why) => errors.push(`${file}: ${why}`);
  const [, prefix = '', page] = file.match(/^(?:([a-z]{2}(?:-[a-z]+)?)\/)?(.*)$/);
  const translatable = html.includes('hreflang="x-default"');

  if (translatable && html.split('class="langs-menu"').length !== 2) fail('needs one language menu');
  if (/github\.com\/samuthekid\/[\w.-]+\/releases(?!\/latest\/download\/[\w.-])/.test(html)) fail('a download goes to the releases page of GitHub, not to the file');
  if (/data:(image|font)/.test(html)) fail('has an image or a font inside the HTML');
  if (html.split('<h1').length !== 2) fail('needs one h1');
  for (const [, to] of html.matchAll(/(?:href|src|content)="(?:https:\/\/samuapps\.dev)?(\/(?!\/)[^"#?]*)/g)) if (!exists(to)) fail(`broken link: ${to}`);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!html.includes(`id="${id}"`)) fail(`broken link: #${id}`);
  for (const [, json] of html.matchAll(/ld\+json"[^>]*>(.*?)<\/script>/gs)) try { JSON.parse(json); } catch { fail('structured data is not valid JSON'); }
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  if (!page.startsWith('404') && canonical !== `${SITE}/${file.replace(/index\.html$|\.html$/, '')}`) fail('the canonical address is not its own address');
  if (translatable) alternates[canonical] = [...html.matchAll(/hreflang="([^"]+)" href="(https[^"]+)"/g)].map((m) => m[1] + ' ' + m[2]).sort().join('\n');
  const share = html.match(/property="og:image" content="https:\/\/samuapps\.dev\/([^"]+)"/)?.[1];
  if (share !== page.replace(/[^/]*$/, 'share.jpg')) fail('no share picture of its own project');
  else if (!existsSync(`dist/${share}`) || jpegSize(`dist/${share}`) !== '1200x630') fail(`${share} is missing or is not 1200x630`);
  if (page === 'index.html') continue;

  const footer = html.match(/<footer[\s\S]*<\/footer>/)?.[0] ?? '';
  if (!footer.includes(`href="/${prefix && `${prefix}/`}"`) && !footer.includes('href="../"')) fail('no link to the home page in the footer');

  const links = [...html.matchAll(DOWNLOAD)].map((m) => ({ to: m[1], at: m.index }));
  if (page.endsWith('/privacy.html')) {
    const app = readFileSync(`dist/${file.replace('privacy.html', 'index.html')}`, 'utf8');
    if (app.includes('data-soon')) { if (links.length) fail('has a download button, but the app is not released'); }
    else if (!links.some((l) => l.at > html.lastIndexOf('<h2') && app.includes(`href="${l.to}"`))) fail('no download button at the end, or not to the address of the app page');
  }
  if (page.endsWith('/index.html')) {
    const address = page.replace('index.html', '');
    // An app that is not released: its buttons have no address, and the home page and llms.txt do not show it.
    const soon = html.includes('data-soon');
    if (soon && links.length) fail('has a download address, but also a button for an app that is not released');
    if (llms.includes(`${SITE}/${address}`) === soon) fail(soon ? 'is in public/llms.txt before the release' : 'is not in public/llms.txt');
    if (home.includes(`href="/${address}"`) === soon) fail(soon ? 'has a card on the home page before the release' : 'has no card on the home page');
    if (!existsSync(`dist/${address}privacy.html`)) fail('has no privacy policy');
    const faq = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? '';
    if (faq.split('<h3').length < 6) fail('needs at least 5 questions and answers (Faq.astro)');
    if (soon) links.push(...[...html.matchAll(/data-soon/g)].map((m) => ({ at: m.index })));
    const firstH2 = html.indexOf('<h2');
    const lastH2 = html.lastIndexOf('<h2');
    if (!links.some((l) => l.at < firstH2)) fail('no download button in the hero');
    if (!links.some((l) => l.at > lastH2)) fail('no download button at the end');
    if (new Set(links.map((l) => l.to)).size > 1) fail('the download buttons go to different addresses');
  }
}
for (const [address, links] of Object.entries(alternates)) {
  if (links.split('\n').length !== languages + 1) errors.push(`${address}: is not in all ${languages} languages`);
  for (const link of links.split('\n')) if (alternates[link.split(' ')[1]] !== links) errors.push(`${address}: hreflang is not the same in ${link}`);
}
if (errors.length || !pages.length) {
  console.error(`Rules broken:\n${errors.join('\n') || 'no pages'}`);
  process.exit(1);
}
console.log(`Rules ok in ${pages.length} pages`);
