import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  // three pages; vercel.json serves the service page without .html, and Vercel uses 404.html by itself
  build: isSsrBuild ? {} : { rollupOptions: { input: ['index.html', 'web-app-development-dubai.html', '404.html'] } },
}))
