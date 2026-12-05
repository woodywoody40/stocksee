import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
  plugins: [
    react(),
    VitePWA({
      manifest: false,
      injectRegister: 'script-defer',
      workbox: {
        cacheId: 'stocksee',
        globPatterns: ['index.html', 'manifest.json', 'assets/index-*.{js,css}'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    }
  }
});
