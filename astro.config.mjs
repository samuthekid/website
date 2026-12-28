import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://samuapps.dev',
  // Keeps the addresses: index.astro -> /page/, privacy.astro -> /page/privacy
  build: { format: 'preserve' },
  compressHTML: true,
});
