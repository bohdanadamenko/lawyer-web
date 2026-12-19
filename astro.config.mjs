import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel';
import sanity from '@sanity/astro';
import tailwindcss from '@tailwindcss/vite';

const env = loadEnv(process.env.NODE_ENV || 'development', process.cwd(), '');
const sanityProjectId = (
  env.PUBLIC_SANITY_PROJECT_ID ||
  process.env.PUBLIC_SANITY_PROJECT_ID ||
  ''
).trim();
const sanityDataset = (
  env.PUBLIC_SANITY_DATASET ||
  process.env.PUBLIC_SANITY_DATASET ||
  'production'
).trim();

const isSanityReady =
  Boolean(sanityProjectId) &&
  sanityProjectId !== 'unconfigured-project' &&
  sanityProjectId !== 'your_project_id' &&
  /^[a-z0-9-]+$/.test(sanityProjectId);

export default defineConfig({
  site: 'https://www.krainii.com.ua',
  output: 'static',
  prefetch: {
    defaultStrategy: 'hover',
  },
  adapter: vercel({
    webAnalytics: { enabled: true },
  }),
  i18n: {
    defaultLocale: 'uk',
    locales: ['uk', 'pl'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    react(),
    ...(isSanityReady
      ? [
          sanity({
            projectId: sanityProjectId,
            dataset: sanityDataset || 'production',
            useCdn: false,
            apiVersion: '2025-02-01',
            studioBasePath: '/studio',
          }),
        ]
      : []),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
