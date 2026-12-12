<script setup lang="ts">
import type { DataManifest } from '#shared/types/geo';

// Bundled at build time: the manifest is tiny and changes only with the data.
// (Fetching it during SSR on Workers would recurse into the renderer, because
// static assets are served by the ASSETS binding rather than by Nitro.)
import manifest from '~~/public/data/manifest.json';

const years = (manifest as DataManifest).historicalYears;
const about = ref(false);
</script>

<template>
  <div class="app">
    <ClientOnly>
      <GlobeCanvas :years="years" />
      <template #fallback>
        <div class="globe-fallback">
          Loading the world…
        </div>
      </template>
    </ClientOnly>

    <header class="brand">
      <div class="brand__row">
        <h1>Our Nations</h1>
        <button
          type="button"
          class="link brand__about-toggle"
          :aria-expanded="about"
          @click="about = !about"
        >
          {{ about ? 'Hide notes' : 'About' }}
        </button>
      </div>
      <p class="brand__tagline">
        Cultural, linguistic &amp; Indigenous nations — with empires and states as layers, not ground truth.
      </p>
      <button
        type="button"
        class="link brand__about-link"
        :aria-expanded="about"
        @click="about = !about"
      >
        {{ about ? 'Hide notes' : 'About the data' }}
      </button>
      <div
        v-if="about"
        class="brand__about"
      >
        <p>
          <strong>Cultural nations</strong> in this build are approximations assembled from
          Natural Earth administrative units — real boundaries are porous and overlapping.
          Native Land Digital and GREG layers are merged automatically when their data is present.
        </p>
        <p>
          <strong>Historical polities</strong>: aourednik/historical-basemaps (GPL-3.0).
          <strong>Physical &amp; modern borders</strong>: Natural Earth (public domain).
          <strong>Relief</strong>: Mapzen / AWS Terrain Tiles.
        </p>
      </div>
    </header>

    <div class="dock dock--left">
      <LayerControl />
    </div>

    <div class="dock dock--right">
      <NationInspector />
    </div>

    <div class="dock dock--bottom">
      <TimeScrubber :years="years" />
    </div>
  </div>
</template>
