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
  // Games moved out: Sunpaw now lives in its own repo at /sunpaw/.
  redirects: {
    '/tools': '/#all',
    '/games': '/sunpaw/',
    '/games/sunpaw': '/sunpaw/',
    '/games/lantern-deep': '/sunpaw/',
  },
  integrations: [react(), sitemap(), serviceWorker()],
});
