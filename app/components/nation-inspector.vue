<script setup lang="ts">
import { DIVISION_BY_KEY, isTemporal } from '~/divisions';

const { inspection } = useNationLayers();

const cards = computed(() => (inspection.value?.entries ?? []).map((entry) => {
  const division = DIVISION_BY_KEY[entry.division];
  return { ...entry.card, accent: division.accent, heading: division.heading, identity: entry.identity, temporal: isTemporal(division) };
}));

const coordinates = computed(() => {
  if (!inspection.value) return '';
  const [lng, lat] = inspection.value.lngLat;
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${ns}, ${Math.abs(lng).toFixed(2)}° ${ew}`;
});
</script>

<template>
  <Transition name="slide">
    <aside
      v-if="inspection"
      class="panel inspector"
      aria-live="polite"
    >
      <header class="panel__header">
        <h2>{{ coordinates }}</h2>
        <button
          type="button"
          class="icon"
          aria-label="Close inspector"
          @click="inspection = undefined"
        >
          ×
        </button>
      </header>

      <p
        v-if="inspection.entries.length === 0"
        class="inspector__empty"
      >
        Open water — or every layer is switched off here.
      </p>

      <ol class="inspector__stack">
        <li
          v-for="card in cards"
          :key="card.identity"
          class="inspector__card"
          :style="{ '--accent': card.accent }"
        >
          <span class="inspector__kind">
            {{ card.heading }}<template v-if="card.temporal"> · {{ inspection.year }}</template>
          </span>
          <strong class="inspector__title">
            <i
              v-if="card.swatch"
              class="inspector__swatch"
              :style="{ background: card.swatch }"
            />
            {{ card.title }}
          </strong>
          <span
            v-if="card.subtitle"
            class="inspector__subtitle"
          >{{ card.subtitle }}</span>
          <p
            v-if="card.detail"
            class="inspector__detail"
          >
            {{ card.detail }}
          </p>
        </li>
      </ol>
    </aside>
  </Transition>
</template>

<style scoped>
.inspector__stack {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.inspector__card {
  display: grid;
  gap: 0.15rem;
  padding: 0.55rem 0.7rem;
  border-left: 3px solid var(--accent);
  border-radius: 6px;
  background: rgb(255 255 255 / 4%);
}

.inspector__kind {
  color: var(--muted);
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.inspector__title {
  display: flex;
  gap: 0.45rem;
  align-items: center;
  font-size: 1.05rem;
}

.inspector__swatch {
  flex: none;
  width: 0.8rem;
  height: 0.8rem;
  border: 1px solid rgb(255 255 255 / 40%);
  border-radius: 3px;
}

.inspector__subtitle {
  color: #cfd8e3;
  font-size: 0.85rem;
}

.inspector__detail {
  margin: 0.2rem 0 0;
  color: var(--muted);
  font-size: 0.78rem;
  line-height: 1.4;
}

.inspector__empty {
  color: var(--muted);
  font-size: 0.85rem;
}

.slide-enter-active,
.slide-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(1rem);
  opacity: 0;
}
</style>
