// After a push: waits for the Cloudflare build of the commit, compares the live site with dist/, then checks the GitHub repos of the apps. npm run release runs it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';

const SITE = 'https://samuapps.dev';
const API = 'https://api.github.com/repos/samuthekid';

// The build of this commit. The pages alone do not prove a deploy: they can be the same as before.
const sha = process.argv[2] ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
for (let tries = 0; ; tries++) {
  const r = await fetch(`${API}/website/commits/${sha}/check-runs`, { signal: AbortSignal.timeout(20000) }).catch(() => null);
  const build = r?.ok && (await r.json()).check_runs.find((c) => c.name.startsWith('Workers Builds'));
  if (build?.status === 'completed') {
    if (build.conclusion !== 'success') { console.error(`NOT PUBLISHED, the Cloudflare build ended with "${build.conclusion}": ${build.details_url}`); process.exit(1); }
    console.log(`Cloudflare build ok: ${sha.slice(0, 7)}`);
    break;
  }
  // GitHub allows 60 requests an hour without a login.
  if (tries === 20) { console.error(`NOT CONFIRMED after 5 minutes: no finished Cloudflare build for ${sha.slice(0, 7)} (GitHub answered ${r?.status ?? 'nothing'})`); process.exit(1); }
  console.log(`Waiting for the Cloudflare build: ${build?.status ?? 'not started'}`);
  await new Promise((r) => setTimeout(r, 15000));
}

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
for (const app of readdirSync('dist').filter((f) => f !== '404.html' && readdirSync('dist', { recursive: true }).includes(`${f}/privacy.html`) && existsSync(`dist/${f}/index.html`))) {
  const repo = readFileSync(`dist/${app}/index.html`, 'utf8').match(/github\.com\/samuthekid\/([\w.-]+)"/)?.[1];
  if (!repo) continue; // MuteMi has no public repo.
  const get = (path, accept) => fetch(`${API}/${repo}${path}`, { headers: { accept } }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
  const about = JSON.parse((await get('', 'application/json')) || '{}');
  const readme = await get('/readme', 'application/vnd.github.raw');
  const missing = [!about.homepage?.includes(`samuapps.dev/${app}`) && 'website in the About box', !about.description && 'description in the About box', !about.topics?.length && 'topics in the About box', !readme.includes(`samuapps.dev/${app}`) && 'link in the README'].filter(Boolean);
  console.log(missing.length ? `WARNING ${repo}: no ${missing.join(', no ')}` : `GitHub ok: ${repo}`);
}
