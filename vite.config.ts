import { fileURLToPath, URL } from 'node:url'
import { env } from 'node:process'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { devImageApi } from './scripts/dev-image-api'

const isPagesPreview = env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main'

export default defineConfig({
  // Previews recebem apenas os valores internos do Vite, mesmo com VITE_* cadastradas no painel.
  envPrefix: isPagesPreview ? [] : 'VITE_',
  plugins: [react(), tailwindcss(), devImageApi()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    rollupOptions: {
      output: {
        // O nome anterior ficou associado a uma resposta HTML no cache do Pages.
        chunkFileNames: (chunk) => chunk.name === 'AdminRoutes' ? 'assets/painel-[hash].js' : 'assets/[name]-[hash].js',
      },
    },
  },
  server: {
    watch: {
      ignored: ['**/.firebase{,/**}', '**/firebase-export-*{,/**}', '**/*-debug.log'],
    },
    fs: {
      deny: [
        '.env', '.env.*', '.dev.vars', '.dev.vars.*', '*.{crt,pem}', '**/.git/**',
        '**/.firebase/**', '**/firebase-export-*/**', '**/*-debug.log',
      ],
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tests/seo.test.ts', 'tests/deployment.test.ts', 'tests/image-upload.test.ts'],
  },
})
