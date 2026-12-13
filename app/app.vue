<script setup lang="ts">
const about = ref(false);

const { failure, release } = useDataRelease();
// Once per page, on the server when rendering: the client reuses it.
await callOnce('data-release', async () => {
  try {
    release.value = await loadDataRelease();
  } catch (error) {
    failure.value = error instanceof Error ? error.message : String(error);
  }
});

const { followInAddressBar } = useSharedView();
onMounted(followInAddressBar);

const DATA_REPOSITORY = 'https://github.com/amery/ournations-data';
const dataLink = computed(() => release.value?.commit ?
  `${DATA_REPOSITORY}/tree/${release.value.commit}` :
  DATA_REPOSITORY);
</script>

<template>
  <div class="app">
    <ClientOnly>
      <GlobeCanvas />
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
          <strong>Cultural nations</strong> are approximations assembled from
          Natural Earth administrative units; real homelands are porous and overlapping.
        </p>
        <p>
          State borders are only a reference: where the UN takes a position on a
          disputed area, the map follows it and names the resolution.
        </p>
        <p>
          <strong>Historical polities</strong>: aourednik/historical-basemaps (GPL-3.0), with our corrections.
          <strong>Physical &amp; modern borders</strong>: Natural Earth (public domain).
          <strong>Relief</strong>: Mapzen / AWS Terrain Tiles.
        </p>
        <p>
          Every source, our corrections and their licences:
          <a
            :href="dataLink"
            target="_blank"
            rel="noopener"
          >ournations-data<template v-if="release?.commit"> at {{ release.commit.slice(0, 7) }}</template></a>.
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
      <TimeScrubber />
    </div>

    <ShareDialog />
  </div>
</template>
