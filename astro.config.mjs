// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

const basePath = process.env.BASE_PATH || '';

/**
 * Force a full browser reload whenever a Content Collections file changes.
 * Why: a partial HMR update after a case-study edit could leave the page
 * half-patched (missing styles/images) with no way to recover except a
 * manual hard refresh. A full reload always re-fetches fresh HTML, CSS
 * and optimized deps — the page can never end up in a broken state.
 */
function contentFullReload() {
  const root = process.cwd();
  return {
    name: 'content-full-reload',
    apply: 'serve',
    /**
     * @param {any} server Vite dev server (ws + watcher)
     */
    configureServer(server) {
      server.watcher.on('change', (/** @type {string} */ file) => {
        if (file.startsWith(`${root}/src/content/`)) {
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
  };
}

/** @type {import('astro').AstroUserConfig} */
const config = {
  site: 'https://example.github.io',
  base: basePath,
  integrations: [react(), mdx()],
  vite: {
    // Cast to any: @tailwindcss/vite returns Plugin<any> with a name field that
    // doesn't strictly match Astro's PluginOption discriminated union. Runtime
    // is fine; this is purely a type-level mismatch.
    plugins: [/** @type {any} */ (tailwindcss()), /** @type {any} */ (contentFullReload())],
  },
};

export default defineConfig(config);
