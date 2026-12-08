import { defineConfig } from 'vitest/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import os from 'node:os'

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
    env: {
      HAYAT_DATA_DIR: path.join(os.tmpdir(), `hayat-test-data-${process.pid}`),
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
    },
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
