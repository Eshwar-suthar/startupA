import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The local MongoDB runs with its --dbpath inside the project
    // (data/mongodb). WiredTiger writes to those files continuously, and
    // without this Vite treats every write as a source change and full-reloads
    // the page over and over while you work.
    watch: {
      ignored: ['**/data/**', '**/dist/**', '**/.git/**'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})