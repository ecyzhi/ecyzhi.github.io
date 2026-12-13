// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import serviceWorker from './src/pwa/integration.mjs';

export default defineConfig({
  site: 'https://ecyzhi.com',
  output: 'static',
  trailingSlash: 'ignore',
  // The tools hub is now the home page; keep old /tools/ links working.
  // Lantern Deep was renamed Sunpaw.
  redirects: { '/tools': '/#all', '/games/lantern-deep': '/games/sunpaw/' },
  integrations: [react(), sitemap(), serviceWorker()],
});
