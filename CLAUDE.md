# Rules

`npm run build` runs `check.mjs`, which stops the build (and so the deploy) when a page breaks a rule marked with (checked).
When you add a rule, add it here, and to `check.mjs` when a script can check it.
To add or change a page, follow the process in `.claude/skills/app-page/SKILL.md`.

## Every page

- The footer has a link to the home page: https://samuapps.dev/, or the home page in the same language on a translated page (for example https://samuapps.dev/ja/). (checked)
- Lighthouse gives 100 in every category, on phone, tablet and desktop, in every language. This is for every page and every future project: a page with 99 is not ready.
- A shared link shows a picture made for that project, not a screenshot of the page: `public/<project>/share.jpg`, 1200x630, and `public/share.jpg` for the home page. (checked: it exists and has the right size)
  - The app name or its promise in large letters, one short line, one strong visual of the product. This is what people see on social media and in chats. No buttons and no small text: people see it small, in a chat.
  - Draw it in `sources/share/share.html`, then run `sources/share/render.sh`. `Base.astro` adds the tags. A privacy policy has them in its own HTML.
- No broken links, one `<h1>`, its own canonical address, and the same `hreflang` links in all the languages. (checked)
- Images and fonts are separate files, never `data:` inside the HTML. Embedded images made the Human Entertainer page 1.68 MB, with a Lighthouse score of 61. (checked)
- All the text is in the HTML, not added by a script, so that search engines and AIs can read it.
- Pictures are sharp on Retina screens: the source has 2 to 3 times the width shown. Astro makes the smaller sizes, so the page stays light.
- Icons and pictures are as small as the page needs. A 210 KB logo cost BlockedBySquare the 100 in Lighthouse.

## App pages

- One download button in the hero and another one at the end of the page. Both go to the same address. (checked)
- The download buttons start the download at once: the App Store, or the file of the latest official release, `https://github.com/samuthekid/<repo>/releases/latest/download/<file>`. Never the releases page of GitHub. (checked)
- An app that is not released can have its page online. Its buttons go nowhere (`StoreButton` without `href`), its policy has no button, and the home page and `llms.txt` do not show it. (checked)
- The hero download button is visible without a scroll, on phones too.
- A section with at least 5 questions and answers near the end, always with `src/components/Faq.astro`. (checked)
  - Write for people first. Google and AI services quote single answers, so each one must make sense alone: name the app, not "it".
  - Ask what people type in a search, for example "How do I lock the keyboard and mouse on my Mac?".
  - Answer in the first sentence. Use 2 to 4 short sentences with exact facts: versions, price, shortcuts, supported tools.
  - Cover what the app is, its price, what it needs, its privacy and what makes it different.
  - Keep the facts the same as in the app, in `llms.txt` and in the privacy policy.
- A privacy policy, in English only. It ends with a download button for the same address. Its text is formal, also when the app page is playful. (checked)

- The GitHub repo of each app links to its page here, in the README and in the About box (description and website). Do not change another repo from here: check it, and tell the user what is missing.

## Components

- Reuse what is in `src/components/` and `src/layouts/Base.astro` before you write something new. A part that two pages need becomes a component.
- The language menu at the top right is always `src/components/Languages.astro`, so that it looks the same on all pages. Do not write another one, and do not restyle it in the CSS of a page. (checked: one menu on each page)

## Languages

- Every page except the privacy policies and the support pages exists in the 11 languages of `src/i18n.ts`. A new or changed text changes in all of them. (checked, also the keys, tags and placeholders)
- The addresses of the English pages never change.
- Never redirect by language: Google asks sites not to. `src/components/LanguageHint.astro` offers the page in the language of the device, until the visitor picks a language or closes it.
- Do not promise features that the app does not have. Say so when the app does not speak the language of the page.
- The app descriptions on the home page fit in one line, on phones too.

## Search engines

- `sitemap.mjs` sets the date of a page only when its text changes. Commit `lastmod.json` with the change. Never set a date by hand.
- Publish with `npm run release`. It pushes, waits for the live site and tells Bing which pages changed (`npm run indexnow`).
- The site icon is a PNG. Google does not list SVG as a supported format.
- `public/llms.txt` has the same facts as the pages. The home page links to it, and it lists every app. (checked)
- A wrong address shows `404.astro`, in the language of the address, with a link to the home page.

## Before you publish

- Test every changed page with Lighthouse on phone, tablet and desktop: `npm run test:lighthouse -- /<app>/`. A change in a shared file changes all pages.
- Look for cut text, blurry pictures and a menu that covers something: `npm run test:layout`. It opens every page at 11 sizes, from 320 px.
- `npm audit` must report 0 vulnerabilities.
- A push to `main` publishes the site. `.githooks/pre-push` runs all the tests first and stops the push when one fails. Do not skip it with `--no-verify` unless the user asks.
