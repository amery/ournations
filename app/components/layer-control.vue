<script setup lang="ts">
import type { LayerKey } from '#shared/types/geo';

const { autoLens, layers, projection, reset } = useNationLayers();
const { capture } = useGlobeSnapshot();

const rows: { description: string; key: LayerKey; label: string }[] = [
  { description: 'Hillshaded relief & rivers', key: 'physical', label: 'Physical Earth' },
  { description: 'Enduring cultural & Indigenous homelands', key: 'cultural', label: 'Cultural nations' },
  { description: 'Polities at the selected year', key: 'historical', label: 'Historical polities' },
  { description: 'Contemporary state borders, ghosted', key: 'modern', label: 'Modern borders' },
];

const exporting = ref(false);

async function exportPng() {
  exporting.value = true;
  try {
    const url = await capture(2);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = `ournations-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <section
    class="panel layers"
    aria-labelledby="layers-heading"
  >
    <header class="panel__header">
      <h2 id="layers-heading">
        Layers
      </h2>
      <button
        type="button"
        class="link"
        @click="reset"
      >
        Reset
      </button>
    </header>

    <ol class="layers__list">
      <li
        v-for="row in [...rows].reverse()"
        :key="row.key"
        class="layers__row"
        :class="`layers__row--${row.key}`"
      >
        <label class="layers__toggle">
          <input
            v-model="layers[row.key].visible"
            type="checkbox"
          >
          <span>
            <strong>{{ row.label }}</strong>
            <small>{{ row.description }}</small>
          </span>
        </label>
        <input
          v-model.number="layers[row.key].opacity"
          type="range"
          min="0"
          max="1"
          step="0.05"
          :disabled="!layers[row.key].visible"
          :aria-label="`${row.label} opacity`"
        >
      </li>
    </ol>

    <label class="layers__option">
      <input
        v-model="autoLens"
        type="checkbox"
      >
      <span>
        <strong>Auto imperial lens</strong>
        <small>Fade modern borders in from 1815 to the 1884 Berlin Conference</small>
      </span>
    </label>

    <div class="layers__footer">
      <div
        class="segmented"
        role="group"
        aria-label="Projection"
      >
        <button
          type="button"
          :aria-pressed="projection === 'globe'"
          @click="projection = 'globe'"
        >
          Globe
        </button>
        <button
          type="button"
          :aria-pressed="projection === 'mercator'"
          @click="projection = 'mercator'"
        >
          Flat
        </button>
      </div>
      <button
        type="button"
        class="button"
        :disabled="exporting"
        @click="exportPng"
      >
        {{ exporting ? 'Rendering…' : 'Export PNG' }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.layers__list {
  display: grid;
  gap: 0.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.layers__row {
  display: grid;
  gap: 0.3rem;
  padding: 0.5rem 0.6rem;
  border-left: 3px solid var(--accent);
  border-radius: 6px;
  background: rgb(255 255 255 / 4%);
}

.layers__row--physical { --accent: #b9a27a; }
.layers__row--cultural { --accent: #7fd1c7; }
.layers__row--historical { --accent: #e0a96d; }
.layers__row--modern { --accent: #9aa4b5; }

.layers__toggle,
.layers__option {
  display: flex;
  gap: 0.55rem;
  align-items: flex-start;
  cursor: pointer;
}

.layers__toggle span,
.layers__option span {
  display: grid;
}

.layers__option {
  margin-top: 0.8rem;
}

small {
  color: var(--muted);
  font-size: 0.75rem;
}

input[type='range'] {
  width: 100%;
  accent-color: var(--accent, var(--brand));
}

.layers__footer {
  display: flex;
  gap: 0.5rem;
  justify-content: space-between;
  margin-top: 0.9rem;
}
</style>
