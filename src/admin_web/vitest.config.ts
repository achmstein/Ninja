import path from 'path'
import { defineConfig } from 'vitest/config'

// The tests cover the pure modules (recipe-cards.ts, recipe-model.ts) without a DOM; the component
// tests (*.test.tsx) ask for jsdom at their top
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
