// Languages and texts. A page exists in a language when src/text/<page>/<language>.json exists.
// English is the source: every other file must have the same keys, HTML tags and {placeholders}.
export const SITE = 'https://samuapps.dev';

export const LOCALES = {
  en: { path: '', label: 'English', store: 'us' },
  'pt-PT': { path: 'pt-pt/', label: 'Português (Portugal)', store: 'pt' },
  'pt-BR': { path: 'pt-br/', label: 'Português (Brasil)', store: 'br' },
  es: { path: 'es/', label: 'Español', store: 'es' },
  fr: { path: 'fr/', label: 'Français', store: 'fr' },
  de: { path: 'de/', label: 'Deutsch', store: 'de' },
  it: { path: 'it/', label: 'Italiano', store: 'it' },
  ja: { path: 'ja/', label: '日本語', store: 'jp' },
  ko: { path: 'ko/', label: '한국어', store: 'kr' },
  'zh-Hans': { path: 'zh-hans/', label: '简体中文', store: 'cn' },
  'zh-Hant': { path: 'zh-hant/', label: '繁體中文', store: 'tw' },
} as const;
export type Locale = keyof typeof LOCALES;

const files = import.meta.glob<any>('./text/*/*.json', { eager: true, import: 'default' });

/** The keys, tags and placeholders of a text file. Links must also point to the same place. */
const shape = (v: any): any =>
  typeof v === 'string'
    ? (v.match(/<[^>]+>|\{\w+\}/g) ?? []).sort()
    : Array.isArray(v) ? v.map(shape) : Object.entries(v).sort().map(([k, x]) => [k, shape(x)]);

for (const [file, text] of Object.entries(files)) {
  const page = file.split('/')[2];
  const locale = file.split('/')[3].replace('.json', '');
  if (!(locale in LOCALES)) throw new Error(`${file}: unknown language`);
  const en = files[`./text/${page}/en.json`];
  for (const key of new Set([...Object.keys(en), ...Object.keys(text)]))
    if (JSON.stringify(shape(en[key] ?? {})) !== JSON.stringify(shape(text[key] ?? {})))
      throw new Error(`${file}: "${key}" does not match the English keys, tags or placeholders`);
}

export const text = (page: string, locale: Locale) => files[`./text/${page}/${locale}.json`];

/** The languages that have a page, in the order of LOCALES. */
export const localesOf = (page: string) =>
  (Object.keys(LOCALES) as Locale[]).filter((l) => text(page, l));

/** The address of a page. In English when it is not translated yet. */
export const url = (page: string, locale: Locale) =>
  `/${text(page, locale) ? LOCALES[locale].path : ''}${page === 'home' ? '' : page === '404' ? page : `${page}/`}`;

/** getStaticPaths for a translated page. English has no language in its address. */
export const pathsOf = (page: string) =>
  localesOf(page).map((locale) => ({
    params: { lang: LOCALES[locale].path.slice(0, -1) || undefined },
    props: { locale },
  }));
