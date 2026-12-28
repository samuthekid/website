// Tells Bing and the other IndexNow search engines which pages changed. Run it after a deploy is live: npm run indexnow
// It sends the pages that changed today or yesterday. For more days: npm run indexnow -- 7
const HOST = 'samuapps.dev';
const KEY = '50287dee03bb4fadd9a14ce8e33c0f92'; // Not a secret: public/<key>.txt proves that the site is ours.

const since = new Date(Date.now() - Number(process.argv[2] ?? 1) * 864e5).toISOString().slice(0, 10);
const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>(.*?)<\/loc><lastmod>(.*?)<\/lastmod>/g)].filter((m) => m[2] >= since).map((m) => m[1]);
if (!urlList.length) {
  console.log(`No page changed since ${since}`);
  process.exit();
}
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(res.status, res.statusText, `${urlList.length} pages`);
process.exit(res.ok ? 0 : 1);
