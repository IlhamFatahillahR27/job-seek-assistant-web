import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: {
    'import.meta.client': 'true',
  },
  test: {
    environment: 'happy-dom',
    include: ['test/**/*.spec.ts'],
  },
  resolve: {
    alias: {
      '~': resolve(import.meta.dirname, 'app'),
      '@': resolve(import.meta.dirname, 'app'),
      '#shared': resolve(import.meta.dirname, 'shared'),
    },
  },
})
