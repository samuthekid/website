// After a push: waits until the live site has the same files as dist/, then checks the GitHub repos of the apps. npm run release runs it.
import { readFileSync, readdirSync, statSync } from 'node:fs';

const SITE = 'https://samuapps.dev';
let waiting = readdirSync('dist', { recursive: true }).filter((f) => statSync(`dist/${f}`).isFile() && !/(^|\/)(404\.html|\.[^/]*)$/.test(f));
const total = waiting.length;
const same = async (f) => {
  const r = await fetch(`${SITE}/${f.replace(/(^|\/)index\.html$|\.html$/, '$1')}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (f.startsWith('_astro/')) return r?.ok; // The name has the hash. Cloudflare makes these pictures with other bytes than a Mac.
  return r?.ok && Buffer.from(await r.arrayBuffer()).equals(readFileSync(`dist/${f}`));
};
const end = Date.now() + 4 * 60e3;
for (;;) {
  const left = [];
  for (let i = 0; i < waiting.length; i += 20) {
    const part = waiting.slice(i, i + 20);
    const ok = await Promise.all(part.map(same));
    left.push(...part.filter((_, n) => !ok[n]));
  }
  waiting = left;
  if (!waiting.length || Date.now() > end) break;
  console.log(`Waiting for the deploy: ${waiting.length} of ${total} files are not live yet`);
  await new Promise((r) => setTimeout(r, 10000));
}
if (waiting.length) { console.error(`NOT LIVE after 4 minutes. Look at the build in Cloudflare:\n${waiting.slice(0, 20).join('\n')}`); process.exit(1); }
console.log(`Live: all ${total} files are there`);

// Other repos are not changed from here, so these are only warnings.
for (const app of readdirSync('dist').filter((f) => f !== '404.html' && readdirSync('dist', { recursive: true }).includes(`${f}/privacy.html`))) {
  const repo = readFileSync(`dist/${app}/index.html`, 'utf8').match(/github\.com\/samuthekid\/([\w.-]+)"/)?.[1];
  const get = (path, accept) => fetch(`https://api.github.com/repos/samuthekid/${repo}${path}`, { headers: { accept } }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
  const about = JSON.parse((await get('', 'application/json')) || '{}');
  const readme = await get('/readme', 'application/vnd.github.raw');
  const missing = [!about.homepage?.includes(`samuapps.dev/${app}`) && 'website in the About box', !about.description && 'description in the About box', !readme.includes(`samuapps.dev/${app}`) && 'link in the README'].filter(Boolean);
  console.log(missing.length ? `WARNING ${repo}: no ${missing.join(', no ')}` : `GitHub ok: ${repo}`);
}
