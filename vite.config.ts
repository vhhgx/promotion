import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  plugins: [vue()],
  build: { outDir: 'studio', assetsDir: 'bundle' },
  server: {
    proxy: Object.fromEntries(['/api', '/assets', '/output'].map((k) => [k, 'http://127.0.0.1:3456'])),
  },
})
