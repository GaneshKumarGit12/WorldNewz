import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import sitemap from 'vite-plugin-sitemap'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    sitemap({
      hostname: 'https://worldnewzs.in',
      dynamicRoutes: [
        '/',
        '/politics',
        '/technology',
        '/business',
        '/science-health',
        '/lifestyle',
        '/education',
        '/opinion',
        '/trending',
        '/podcasts-videos',
        '/local-news',
        '/sports',
        '/money',
        '/weather',
        '/shopping',
        '/travel',
        '/food',
        '/entertainment',
        '/services',
        '/gaming',
        '/cartoons',
        '/stocks',
        '/polls',
        '/polls-history',
        '/badge-quiz',
        '/quiz-history',
        '/movies',
        '/transportation',
        '/jobs',
        '/trending-videos',
        '/play-games',
        '/games/dvcubie2026',
        '/games/chess',
        '/games/mario',
        '/games/hit-goal',
        '/editorial-briefings',
        '/editorial-guidelines',
        '/about',
        '/contact',
        '/privacy-policy',
        '/terms',
        '/disclaimer',
        '/amazon-products',
        '/chatbot'
      ],
    }),
  ],
  base: '/',   // 👈 required for Vercel/Custom domains (changed from GitHub Pages)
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
