// The tests before the site is published. .githooks/pre-push runs them. By hand: npm test (it compares HEAD with origin/main).
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 }).trim();
const stop = (why) => { console.error(`\nSTOPPED, nothing was published: ${why}`); process.exit(1); };
let BASE; // The address of the preview.
const step = async (name, command, ...args) => {
  console.log(`\n== ${name}`);
  const [code] = await once(spawn(command, args, { stdio: 'inherit', env: { ...process.env, ...(BASE && { BASE }) } }), 'close');
  if (code !== 0) stop(name);
};
const head = git('rev-parse', 'HEAD');
const sha = process.argv[2] ?? head;
let base = process.argv[3] ?? git('rev-parse', 'origin/main');
if (spawnSync('git', ['cat-file', '-e', `${base}^{commit}`], { stdio: 'ignore' }).status !== 0) base = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'; // Unknown: compare with an empty repo.

// The tests see the files in this folder, so these must be the files of the push.
if (sha !== head) stop('the push is not the commit of this folder. Push from the folder that has main.');
if (git('status', '--porcelain', '--untracked-files=no')) stop('there are changes without a commit.');

// Personal data and secrets, only in the lines that the push adds. The value is not shown.
console.log('== Emails and secrets');
const PRIVATE = /[\w.+-]+@(?!2x|3x|anthropic\.com|example\.)[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b|\bgh[pousr]_\w{30}|\bgithub_pat_\w{30}|\bsk-[\w-]{20}|\bAKIA[A-Z0-9]{16}|\bAIza[\w-]{30}|-----BEGIN [A-Z ]*PRIVATE KEY/;
const found = [];
let file, line;
for (const l of git('diff', '-U0', '--no-color', '--no-ext-diff', base, sha).split('\n')) {
  if (l.startsWith('+++ ')) file = l.slice(6);
  else if (l.startsWith('@@')) line = +l.match(/\+(\d+)/)[1];
  else if (l.startsWith('+')) { if (PRIVATE.test(l)) found.push(`${file}:${line}`); line++; }
}
if (found.length) stop(`an email or a secret in ${found.join(', ')}`);

if (spawnSync('npm', ['ls'], { stdio: 'ignore' }).status !== 0) await step('Install', 'npm', 'ci');
await step('0 vulnerabilities', 'npm', 'audit');
await step('Build and rules', 'npm', 'run', 'build');
if (git('status', '--porcelain', 'lastmod.json')) stop('lastmod.json has new dates. Commit it.');

// Download and store links. Only a warning: the problem can be on the other side. HEAD requests, and never to the file itself.
console.log('\n== Download links');
const html = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => readFileSync(`dist/${f}`, 'utf8')).join();
const links = new Set([...html.matchAll(/href="(https:\/\/(?:apps\.apple\.com|github\.com)\/[^"]+)"/g)].map((m) => m[1]));
await Promise.all([...links].map(async (link) => {
  let status, to = link;
  for (let i = 0; i < 5 && to && /^https:\/\/(github|apps\.apple)\.com\//.test(to); i++) {
    const r = await fetch(to, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(15000) }).catch(() => ({ status: 'no answer' }));
    status = r.status;
    to = r.headers?.get('location') && new URL(r.headers.get('location'), to).href;
  }
  if (!(status < 400)) console.log(`WARNING ${status} ${link}`);
}));

// Which pages can look different? A file of one project changes only its pages. Every file that is not known changes all.
const HOME = '^/([a-z]{2}(-[a-z]+)?/)?$';
const pages = new Set();
for (const f of git('diff', '--name-only', base, sha).split('\n').filter(Boolean)) {
  if (/\.md$|^(\.claude|\.githooks|tests|sources|unpublished)\/|^(\.gitignore|package\.json|lastmod\.json|\w+\.mjs|public\/(robots|llms|\w{32})\.txt)$/.test(f)) continue;
  const app = f.match(/^(?:public|src\/assets|src\/text|src\/pages\/\[\.\.\.lang\])\/([^/]+)\//)?.[1];
  if (/^(src\/text\/home\/|src\/pages\/\[\.\.\.lang\]\/index\.astro|public\/home\.css)/.test(f)) pages.add(HOME);
  else pages.add(app && existsSync(`dist/${app}/index.html`) ? `/${app}/` : '/');
}
if (pages.size) {
  // Inside this process, so that it always ends with it. `astro preview` can stay open and answer the next test with old pages.
  const { preview } = await import('astro');
  const server = await preview({ root: process.cwd(), logLevel: 'error', server: { port: 4399 } });
  BASE = `http://localhost:${server.port}`;
  if ((await (await fetch(BASE)).text()) !== readFileSync('dist/index.html', 'utf8')) stop(`${BASE} does not have the pages of this folder`);
  await step('Layout', 'node', 'tests/layout.mjs');
  await step('Lighthouse', 'zsh', 'tests/lighthouse.sh', pages.has('/') ? '/' : [...pages].join('|'));
} else console.log('\nNo page changed: no layout test and no Lighthouse');
console.log('\nAll tests ok');
process.exit(0);
