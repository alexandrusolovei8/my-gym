import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

/** Generates favicon, PWA icons (incl. maskable) and the Apple touch icon from the SVG logo. */
const background = '#0f172a'; // same as the logo's rounded square

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background } },
  },
  images: ['public/favicon.svg'],
});
