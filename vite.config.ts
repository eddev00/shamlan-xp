import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy Sanity API requests to avoid CORS issues in development
      '/api/sanity': {
        target: 'https://52l97opy.api.sanity.io',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => {
          // Remove /api/sanity prefix and keep the rest of the path
          return path.replace(/^\/api\/sanity/, '')
        },
      },
      // Proxy chat API to local Express server during dev
      '/api/chat': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/api/health': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/api/contact': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
      '/api/youtube-views': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
})
