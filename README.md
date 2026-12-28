# Samuel — website

Static site made with [Astro](https://astro.build/), hosted at **[samuapps.dev](https://samuapps.dev/)**.
A push to `main` starts the deploy: Cloudflare Workers builds the site and serves `dist/` (`wrangler.jsonc`).

- `src/pages/[...lang]/` — the pages: home, BlockedBySquare, Shan Shui and Human Entertainer
- `src/text/<page>/<language>.json` — all the texts, one file for each language
- `src/i18n.ts` — the list of languages and the page addresses
- `src/layouts/`, `src/components/` — the parts that all pages share
- `src/assets/` — pictures that the build makes smaller
- `public/` — files copied as they are: styles, scripts, logos, privacy policies (English only), `robots.txt`, `llms.txt`
- `sources/human-entertainer/` — original images and fonts of that page (not published)
- `sources/share/` — the design of the pictures of shared links; `render.sh` makes the `share.jpg` files in `public/`
- `unpublished/mutemi-app/` — the MuteMi page, out of the site for now
- `sitemap.mjs`, `lastmod.json` — the sitemap, with the date of the last text change of each page (commit `lastmod.json`)
- `tests/` — the tests that `.githooks/pre-push` runs before a push to `main`. A failed test stops the push (`npm install` turns the hook on)
- `.claude/skills/app-page/` — the process to add or change a page, step by step
- `check.mjs` — the rules in `CLAUDE.md`, checked at the end of each build

The rules for all pages are in [`CLAUDE.md`](CLAUDE.md). Read them before you change or add a page.

## Commands

```sh
npm install
npm run dev      # local preview
npm run build    # build, sitemap and check
npm run test:layout                      # 11 screen sizes, needs npm run preview
npm run test:lighthouse -- /shan-shui/   # 3 devices, needs npm run preview
npm test         # everything that a push to main runs
npm run release  # push main, wait for the live site, tell Bing
npm run indexnow # after a deploy: tell Bing which pages changed
```

## Texts and languages

To change a text, edit the JSON files. All the files of a page need the same keys, tags and `{placeholders}` as `en.json`. If not, the build stops.
A page exists in a language when its JSON file exists. The language menu, `hreflang` links and sitemap follow it.
To add a language, add it to `LOCALES` in `src/i18n.ts` and add its files in `src/text/`.

## License

Content licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), except app logos (owned by their respective apps).
