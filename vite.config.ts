/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const THEME_COLOR = '#020617';

/**
 * Public path of the app. '/' on AWS Amplify or locally; '/my-gym/' on GitHub Pages
 * (set by the Pages workflow). Manifest URLs are relative so both work.
 */
const BASE_PATH = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Ask before activating a new version: never reload in the middle of a set.
      registerType: 'prompt',
      injectRegister: false,
      // Icons are generated from public/favicon.svg (see pwa-assets.config.ts).
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'GymLog',
        short_name: 'GymLog',
        description: 'Registra tus entrenamientos de gimnasio, incluso sin conexión.',
        lang: 'es',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: THEME_COLOR,
        background_color: THEME_COLOR,
        categories: ['health', 'fitness', 'sports'],
        shortcuts: [
          { name: 'Empezar entrenamiento', short_name: 'Entrenar', url: './start' },
          { name: 'Historial', url: './history' },
          { name: 'Rutinas', url: './routines' },
        ],
      },
      workbox: {
        // The manifest is added by the plugin itself; listing it here too would duplicate it.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        // Client-side routes (e.g. /history/123) are served by the SPA shell offline.
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    alias: {
      // The PWA plugin's virtual module only exists in real builds.
      'virtual:pwa-register/react': fileURLToPath(
        new URL('./src/tests/pwaRegisterStub.ts', import.meta.url),
      ),
    },
  },
});
