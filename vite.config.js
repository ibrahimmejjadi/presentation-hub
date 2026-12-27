import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { cspPlugin } from './tools/csp-plugin.js';

/* Dev: `npm run dev` serves the app at http://localhost:5180/presentation-hub.html with live reload.
   Port 5180 is kept on purpose: browser storage (your decks) is tied to the address.
   Build: `npm run build` writes one self-contained file, dist/presentation-hub.html, with all code,
   styles, Three.js and the three main fonts inlined. It works offline and by double-click. */
export default defineConfig({
  plugins: [viteSingleFile(), cspPlugin()],
  server: { port: 5180, strictPort: true, open: false,
    /* Only the app is watched: the big folders beside it slow the start, and one unreadable file there stops the server. */
    watch: { ignored: ['**/test-lab/**', '**/GitHub/**', '**/backups/**', '**/release/**', '**/Presentation kit/**', '**/presentations/**', '**/docs/**', '**/dist/**'] } },
  preview: { port: 5181, strictPort: true },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    rollupOptions: { input: 'presentation-hub.html' }
  }
});
