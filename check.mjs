// Checks the built pages against the rules in CLAUDE.md. A broken rule stops the build, and so the deploy.
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const DOWNLOAD = /href="(https:\/\/(?:apps\.apple\.com\/|github\.com\/samuthekid\/(?:blocked_by_square|human-entertainer)\/releases\/)[^"]+)"/g;
const errors = [];
// The size of a JPEG is in its start-of-frame block.
const jpegSize = (path) => {
  const b = readFileSync(path);
  for (let i = 2; i < b.length; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return `${b.readUInt16BE(i + 7)}x${b.readUInt16BE(i + 5)}`;
};
const pages = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));

for (const file of pages) {
  const html = readFileSync(`dist/${file}`, 'utf8');
  const fail = (why) => errors.push(`${file}: ${why}`);
  const [, prefix = '', page] = file.match(/^(?:([a-z]{2}(?:-[a-z]+)?)\/)?(.*)$/);
  const translatable = html.includes('hreflang="x-default"');

  if (translatable && html.split('class="langs-menu"').length !== 2) fail('needs one language menu');
  if (/data:(image|font)/.test(html)) fail('has an image or a font inside the HTML');
  const share = html.match(/property="og:image" content="https:\/\/samuapps\.dev\/([^"]+)"/)?.[1];
  if (share !== page.replace(/[^/]*$/, 'share.jpg')) fail('no share picture of its own project');
  else if (!existsSync(`dist/${share}`) || jpegSize(`dist/${share}`) !== '1200x630') fail(`${share} is missing or is not 1200x630`);
  if (page === 'index.html') continue;

  const footer = html.match(/<footer[\s\S]*<\/footer>/)?.[0] ?? '';
  const home = prefix ? `/${prefix}/` : '/';
  if (!footer.includes(`href="${home}"`) && !footer.includes('href="../"')) fail('no link to the home page in the footer');

  const links = [...html.matchAll(DOWNLOAD)].map((m) => ({ to: m[1], at: m.index }));
  if (page.endsWith('/privacy.html')) {
    const app = readFileSync(`dist/${file.replace('privacy.html', 'index.html')}`, 'utf8');
    if (!links.some((l) => l.at > html.lastIndexOf('<h2') && app.includes(`href="${l.to}"`))) fail('no download button at the end, or not to the address of the app page');
  }
  if (page.endsWith('/index.html')) {
    const faq = html.match(/<section class="faq"[\s\S]*?<\/section>/)?.[0] ?? '';
    if (faq.split('<h3').length < 6) fail('needs at least 5 questions and answers (Faq.astro)');
    const firstH2 = html.indexOf('<h2');
    const lastH2 = html.lastIndexOf('<h2');
    if (!links.some((l) => l.at < firstH2)) fail('no download button in the hero');
    if (!links.some((l) => l.at > lastH2)) fail('no download button at the end');
    if (new Set(links.map((l) => l.to)).size > 1) fail('the download buttons go to different addresses');
  }
}
if (errors.length || !pages.length) {
  console.error(`Rules broken:\n${errors.join('\n') || 'no pages'}`);
  process.exit(1);
}
console.log(`Rules ok in ${pages.length} pages`);
