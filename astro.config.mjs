import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import guardarNoAparelho from './src/pwa/guardar.mjs';

// CAUDAL_BASE só é preciso ao publicar numa subpasta, por exemplo "/caudal/".
export default defineConfig({
  base: process.env.CAUDAL_BASE ?? '/',
  trailingSlash: 'always',
  integrations: [mdx(), react(), guardarNoAparelho()],
  devToolbar: { enabled: false },
});
