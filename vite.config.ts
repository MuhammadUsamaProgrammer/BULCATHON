/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

/**
 * Social link previews (WhatsApp, LinkedIn, …) need absolute URLs. The site
 * origin comes from `VITE_SITE_URL`, or on Vercel from the project's
 * production domain. Without either, the relative tags are left as they are.
 */
function absoluteSocialUrls(): Plugin {
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origin = (
    process.env.VITE_SITE_URL ?? (vercelDomain ? `https://${vercelDomain}` : '')
  ).replace(/\/+$/, '');
  return {
    name: 'absolute-social-urls',
    transformIndexHtml(html) {
      if (!origin) return html;
      return html
        .replace(
          'content="/assets/brand/og-image.jpg"',
          `content="${origin}/assets/brand/og-image.jpg"`,
        )
        .replace(
          '<meta property="og:type" content="website" />',
          `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${origin}/" />`,
        );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), absoluteSocialUrls()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
    css: false,
    restoreMocks: true,
    // Integration-style UI tests render full routes; cold CI runs need headroom.
    testTimeout: 15_000,
  },
});
