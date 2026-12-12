// https://nuxt.com/docs/api/configuration/nuxt-config
import type { DataRelease } from './shared/types/geo';

import { existsSync, readFileSync } from 'node:fs';

/** Public R2 bucket holding published data releases. */
const DATA_ORIGIN = 'https://data.ournations.earth';
const RELEASE = 'data/release.json';

/**
 * Where the app loads GeoJSON from: the release recorded by
 * `npm run data:publish`, else the local `public/data/`. Override at
 * runtime with `NUXT_PUBLIC_DATA_BASE`, e.g. `/data` for unpublished data.
 */
function dataBase(): string {
  if (!existsSync(RELEASE)) return '/data';
  const { hash } = JSON.parse(readFileSync(RELEASE, 'utf8')) as DataRelease;
  return `${DATA_ORIGIN}/v/${hash}`;
}

export default defineNuxtConfig({
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      link: [{ href: '/favicon.svg', rel: 'icon', type: 'image/svg+xml' }],
      meta: [
        { content: 'width=device-width, initial-scale=1', name: 'viewport' },
        {
          content: 'A 3D globe of cultural, linguistic and Indigenous nations — with historical polities and modern state borders as removable layers.',
          name: 'description',
        },
        { content: '#0b1220', name: 'theme-color' },
      ],
      title: 'Our Nations',
    },
  },

  compatibilityDate: '2026-12-01',

  css: ['maplibre-gl/dist/maplibre-gl.css', '~/assets/css/main.css'],

  devtools: { enabled: false },

  eslint: {
    config: { standalone: false },
  },

  modules: ['@nuxt/eslint'],

  nitro: {
    cloudflare: {
      deployConfig: false,
      nodeCompat: true,
    },
    preset: 'cloudflare_module',
  },

  routeRules: {
    '/data/**': { headers: { 'cache-control': 'public, max-age=86400, stale-while-revalidate=604800' } },
  },

  runtimeConfig: {
    public: { dataBase: dataBase() },
  },

  typescript: { strict: true },
});
