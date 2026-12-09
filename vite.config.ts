import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Emits dist/sw.js with the list of every built file, so the whole app (all lazy pages,
 * fonts) is cached on first visit and opens without internet afterwards.
 */
function serviceWorker(): Plugin {
  let base = '/';
  return {
    name: 'parvah-sw',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    generateBundle(_, bundle) {
      // .woff is a fallback for very old browsers; every browser with a service worker uses .woff2.
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.woff') && !f.endsWith('.map'));
      const version = files.sort().join().split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0).toString(36);
      const source = `const CACHE = 'parvah-${version}';
const PRECACHE = ${JSON.stringify([base, base + 'favicon.svg', ...files.map((f) => base + f)])};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Pages: try the network for the newest version, fall back to the cached app shell.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(${JSON.stringify(base)}, { ignoreVary: true })));
    return;
  }
  // Built files have content hashes in their names, so the cached copy is always right.
  e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req)));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // GitHub Pages serves the site from /PARVAH/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || '/',
  plugins: [react(), tailwindcss(), serviceWorker()],
  // css.include lets contrast.test.ts read the real tokens from index.css?raw (vitest blanks CSS otherwise).
  test: { environment: 'node', include: ['src/**/*.test.ts'], css: { include: [/index\.css/] } },
} as never);
