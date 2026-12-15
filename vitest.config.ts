import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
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
