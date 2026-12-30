import { fileURLToPath, URL } from 'node:url'
import { env } from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  envPrefix: env.CF_PAGES === '1' && env.CF_PAGES_BRANCH !== 'main' ? [] : 'VITE_',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      'react-dom/server': 'react-dom/server.edge',
      'decode-named-character-reference': fileURLToPath(new URL('./node_modules/decode-named-character-reference/index.js', import.meta.url)),
    },
  },
  ssr: { target: 'webworker', noExternal: true },
  build: {
    ssr: 'functions/worker.tsx',
    emptyOutDir: false,
    copyPublicDir: false,
    minify: 'esbuild',
    rollupOptions: {
      treeshake: { moduleSideEffects: false },
      output: { inlineDynamicImports: true, entryFileNames: '_worker.js' },
    },
  },
})
