import { defineConfig } from 'vitest/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    }
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{js,ts,jsx,tsx}'],
    coverage: {
      provider: 'v8',
      all: false,
      include: ['src/**'],
      exclude: [
        'src/**/*.test.{js,ts,jsx,tsx}',
        'src/**/*.d.ts',
        'public/**'
      ],
      thresholds: {
        lines: 0,
        functions: 0,
        branches: 0,
        statements: 0
      }
    }
  },
})
