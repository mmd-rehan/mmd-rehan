import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  // four pages; vercel.json serves the service and cookies pages without .html, and Vercel uses 404.html by itself
  build: isSsrBuild ? {} : { rollupOptions: { input: ['index.html', 'web-app-development-dubai.html', 'cookies.html', '404.html'] } },
}))
