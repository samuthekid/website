---
name: app-page
description: The process to add an app page to samuapps.dev, or to change one, from the research to the search engines after the deploy. Use for a new app or project page, a new language, new page texts, share pictures, FAQ, SEO or Lighthouse work on this site.
---

# App page: from zero to published

The rules are in `CLAUDE.md`. Read them first: this file has the order of the work, the files to touch, and the choices that the user already made.
Do not ask again about a choice in "Already decided".

## Already decided

| Subject | Choice | Reason |
| --- | --- | --- |
| Languages | The 11 of `src/i18n.ts`. One Spanish. Portugal and Brazil apart, Simplified and Traditional Chinese apart | Same as the App Store page of Shan Shui, without a double Spanish |
| Addresses | `/ja/shan-shui/`. English has no prefix and never changes | Google recommends one address for each language |
| Language of the visitor | A small box offers it. No redirect | Google advises against redirects |
| Privacy policy | English only, formal, with a download button at the end | |
| Generator | Astro, static, all the text in the HTML | Search engines and AIs do not all run scripts |
| Dependencies | 0 vulnerabilities, also in build tools | |
| Hosting | Cloudflare only. GitHub Pages stays off | Two deploys gave a false error |
| Share picture | Drawn for the project | A screenshot of the page is not accepted |
| Lighthouse | 100 in everything, on 3 devices | 99 is not ready |
| App version | The page can describe a version that waits for App Store approval, when the user says so | |
| App that is not released | Its page can be online, with buttons that go nowhere and no card on the home page | The App Store needs the privacy and support pages before the release |

## 1. Research

- Read the README, the store texts and the code of the app. Its repo is read only from here.
- Write down the facts: what it does, price, macOS version, chip, shortcuts, privacy, download address, languages of the app. Every text uses only these facts.
- For SEO questions, use the skills `marketing-skills:seo-audit`, `schema` and `ai-seo`. For the text, `copywriting`.
- Ask the user only what the app and this file do not answer, all in one message.

## 2. Build the page in English

Copy the page that is most like the new one: `blocked-by-square` is the simplest. Files for an app called `<app>`:

1. `src/text/<app>/en.json`: title, description, all the texts and the FAQ.
2. `src/pages/[...lang]/<app>/index.astro`: with `Base`, `StoreButton` (hero and end), `Faq` and `FooterLinks`. Fill in `jsonLd` with real facts.
3. `src/assets/<app>/`: pictures, 2 to 3 times the width shown. Use `Picture` from `astro:assets`.
4. `public/<app>/`: `style.css`, `logo.png` (small: 256 px is enough), `privacy.html`.
5. `sources/share/share.html`: a new `<section>` with the id `<app>`. Add the id to the list in `render.sh` and run it.
6. Home page: the `apps` list in `src/pages/[...lang]/index.astro`, and the one-line text in `taglines` of `src/text/home/*.json`.
7. `public/llms.txt`: the facts and the privacy policy.

**Stop here.** Show the user the page and the share picture. Show the picture itself in the chat.

## 3. Translate

- First `pt-PT` and `ja`: the user checks the tone, and Japanese shows font and line problems. Then the other languages.
- Natural text, not literal. For an app in the store, use the words of its store texts.
- Names of apps and menus that exist only in English stay in English.
- German is the longest: it breaks the layout first.

## 4. Test

```sh
npm run build                                # the rules, links, hreflang, structured data
npm run preview                              # restart it after each build. Started by an agent it stays open: stop it with `npx astro preview stop` or by its port
npm run test:layout                          # 11 screens, cut text, menu, hero button, sharp pictures, JavaScript errors
npm run test:lighthouse -- /<app>/           # all languages, 3 devices, about 1 minute for each app
```

- `git push` to `main` runs all of this again by itself, plus `npm audit` and a search for emails and secrets, and stops when one fails (`.githooks/pre-push`). Lighthouse then tests only the pages that changed: about 5 minutes for the whole site.
- Do not build while a test runs: both use `dist/`.
- Look at screenshots too, in light and dark mode. The tests do not see an ugly page or a squashed picture.
- Test a download with `curl -I`. A full download changes the counter of the release.

Usual reasons for less than 100: a heavy logo or hero picture, no `width` and `height` on a picture, a font without preload, low contrast in light mode.

## 5. Publish

1. Give the user a short list: what is ready, and what they must do before and after. Wait for a clear yes. A push to `main` publishes.
2. Commit, with `lastmod.json`. Bring the work to `main`.
3. In the folder that has `main`: `npm run release`. It pushes (the tests run first), waits for the Cloudflare build and the live site, tells Bing, and checks the GitHub repos of the apps. A `WARNING` does not stop anything: tell the user.
4. `BASE=https://samuapps.dev npm run test:lighthouse -- /<app>/`, for the live site.

## 6. After the deploy

You check, the user does. Give one step at a time, with the exact text to paste.

- GitHub repo of the app: the About box has the description, the website `https://samuapps.dev/<app>/` and the topics, and the README has the link. `npm run release` checks all of this and shows a `WARNING` for what is missing. To check again: `node tests/live.mjs`. Topics can take a minute to update.
- Google Search Console: paste the new address in "Inspect any URL" and press REQUEST INDEXING. The English page is enough. Google shows no list of requests.
- The sitemap needs no new submission. "Couldn't fetch" (Google) and "Processing" (Bing) are normal in the first days.
- Bing: nothing to do, IndexNow told it.
- The user sends the link to themselves in a chat, to see the share picture.

## A site on another domain

Copy this repo and change `SITE`, the texts and the pages. Then, once for the domain:

1. Google Search Console: a **Domain** property, verified with the TXT record that it offers to add in Cloudflare. Submit `sitemap.xml`. "Search generative AI" stays on Include.
2. Bing Webmaster Tools: Import from Google Search Console. Submit the sitemap by hand if it shows 0.
3. A new IndexNow key: `public/<key>.txt`, and `HOST` and `KEY` in `indexnow.mjs`.
