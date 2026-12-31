import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Note: Dynamic /sitemap.xml and /robots.txt are served by /api/sitemap and public/robots.txt.
// Do NOT add vite-plugin-sitemap here, as it generates a static dist/sitemap.xml (with duplicate
// root URL and 0 articles) that shadows /api/sitemap and overwrites public/robots.txt with a stub.
export default defineConfig({
  plugins: [
    react(),
  ],
  base: '/',   // 👈 required for Vercel/Custom domains (changed from GitHub Pages)
  server: {
    port: 5175,   // Dedicated local port so WorldNewzs does not collide with apps on 5173
    strictPort: true,
  },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            const normalized = id.replace(/\\/g, '/');
            if (
              normalized.includes('/node_modules/react/') ||
              normalized.includes('/node_modules/react-dom/') ||
              normalized.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (normalized.includes('/node_modules/@mui/icons-material/')) {
              return 'vendor-mui-icons';
            }
            if (normalized.includes('/node_modules/@mui/material/') || normalized.includes('/node_modules/@mui/system/')) {
              return 'vendor-mui';
            }
            if (normalized.includes('/node_modules/@mui/x-data-grid/')) {
              return 'vendor-mui-datagrid';
            }
            if (normalized.includes('/node_modules/@emotion/')) {
              return 'vendor-emotion';
            }
            if (normalized.includes('/node_modules/axios/')) {
              return 'vendor-axios';
            }
            if (normalized.includes('/node_modules/phaser/')) {
              return 'vendor-phaser';
            }
            if (normalized.includes('/node_modules/@microsoft/signalr/')) {
              return 'vendor-signalr';
            }
            if (normalized.includes('/node_modules/slick-carousel/') || normalized.includes('/node_modules/react-slick/')) {
              return 'vendor-slick';
            }
            return 'vendor-others';
          }
        }
      },
    },
  },
})
