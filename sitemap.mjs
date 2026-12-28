// Writes dist/sitemap.xml after the build. The date of a page changes only when its text changes.
// lastmod.json keeps the text hash and date of each page: commit it, or every deploy counts as a change.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const FILE = 'lastmod.json';
const old = JSON.parse(readFileSync(FILE, 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const pages = {};
for (const file of readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html')).sort()) {
  const html = readFileSync(`dist/${file}`, 'utf8');
  const address = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  if (!address) continue;
  const head = html.match(/<title>.*?<\/title>|name="description" content="[^"]*"/gs).join();
  const body = html.slice(html.indexOf('<body')).replace(/<nav class="langs-menu[\s\S]*?<\/nav>|<footer[\s\S]*|<script[\s\S]*?<\/script>|<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const hash = createHash('sha256').update(head + body).digest('hex').slice(0, 12);
  pages[address] = old[address]?.hash === hash ? old[address] : { hash, date: today };
}
writeFileSync(FILE, JSON.stringify(pages, null, 2) + '\n');
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Object.entries(pages).map(([a, p]) => `  <url><loc>${a}</loc><lastmod>${p.date}</lastmod></url>`).join('\n')}
</urlset>
`);
