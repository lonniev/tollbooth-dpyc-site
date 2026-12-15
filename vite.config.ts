import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      // holderBearer is how the shared client authorizes a DM proof. The
      // package does not re-export it from its public entry.
      '@tollbooth-dpyc/web/dist/holder.js': fileURLToPath(
        new URL('./node_modules/@tollbooth-dpyc/web/dist/holder.js', import.meta.url),
      ),
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: { outDir: 'dist' },
  ssr: { noExternal: ['motion'] },
});
