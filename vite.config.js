import { createServer, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** Where the site lives, such as https://example.com, without a slash at the end. WhatsApp only shows the picture with the full address. */
const ADDRESS = 'https://krish-yadav.pages.dev';

/** Puts the finished words into index.html at build time, so they show before any script has loaded. */
const words = {
  name: 'words-first', apply: 'build',
  async transformIndexHtml(html) {
    const server = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, plugins: [react()] });
    try {
      const [{ default: Page }, { createElement, StrictMode }, { renderToString }] = await Promise.all([server.ssrLoadModule('/src/site/Page.jsx'), import('react'), import('react-dom/server')]);
      return html.replaceAll('%ADDRESS%', ADDRESS).replace('<div id="root"></div>', () => `<div id="root">${renderToString(createElement(StrictMode, null, createElement(Page)))}</div>`);
    } finally { await server.close(); }
  },
};
export default defineConfig({ plugins: [react(), words] });
