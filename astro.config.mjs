import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { contactAPI } from './vite.config.mjs';

const site = process.env.PUBLIC_SITE_URL;

export default defineConfig({
  ...(site && { site: new URL(site).origin }),
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  vite: { plugins: [tailwindcss(), contactAPI] },
});
