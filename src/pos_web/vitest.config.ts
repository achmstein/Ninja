import path from 'path'
import { defineConfig } from 'vitest/config'

// The tests cover the pure modules (the floor's clock and money maths) without a DOM; the
// component tests (*.test.tsx: the flows that carry money) ask for jsdom at their top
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
