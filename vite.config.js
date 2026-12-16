import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // index.html = catálogo; admin.html = panel (para instalarlo aparte en la pantalla de inicio)
      input: {
        catalogo: resolve(aqui, 'index.html'),
        admin: resolve(aqui, 'admin.html'),
      },
    },
  },
})
