import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      '@tollbooth-dpyc/web/dist/holder.js': fileURLToPath(
        new URL('./node_modules/@tollbooth-dpyc/web/dist/holder.js', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.tsx'],
  },
});
