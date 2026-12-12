<script setup lang="ts">
import {
  DIVISIONS,
  isTemporal,
  SNAPSHOT_YEARS,
} from '~/divisions';
import { BERLIN_CONFERENCE } from '~/divisions/modern';

const years = SNAPSHOT_YEARS;

const { layers, year } = useNationLayers();

const index = computed({
  get: () => Math.max(0, years.indexOf(year.value)),
  set: (value: number) => {
    const next = years[value];
    if (next !== undefined) year.value = next;
  },
});

const playing = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;

function stop() {
  playing.value = false;
  clearInterval(timer);
  timer = undefined;
}

function play() {
  if (playing.value) return stop();
  if (index.value >= years.length - 1) index.value = 0;
  playing.value = true;
  for (const division of DIVISIONS) {
    if (isTemporal(division)) layers.value[division.key].visible = true;
  }
  timer = setInterval(() => {
    if (index.value >= years.length - 1) return stop();
    index.value += 1;
  }, 1600);
}

function step(delta: number) {
  stop();
  index.value = Math.min(years.length - 1, Math.max(0, index.value + delta));
}

const era = computed(() => {
  const y = year.value;
  if (y < 1600) return 'Age of contact';
  if (y < 1800) return 'Early modern empires';
  if (y < BERLIN_CONFERENCE) return 'Revolutions & consolidation';
  if (y < 1945) return 'High imperialism';
  if (y < 1994) return 'Decolonisation';
  return 'Contemporary';
});

onBeforeUnmount(stop);
</script>

<template>
  <section
    class="panel scrubber"
    aria-label="Time-drift scrubber"
  >
    <div class="scrubber__head">
      <button
        type="button"
        class="icon"
        aria-label="Previous snapshot"
        @click="step(-1)"
      >
        ‹
      </button>
      <button
        type="button"
        class="icon icon--play"
        :aria-label="playing ? 'Pause' : 'Play through time'"
        @click="play"
      >
        {{ playing ? '❚❚' : '▶' }}
      </button>
      <button
        type="button"
        class="icon"
        aria-label="Next snapshot"
        @click="step(1)"
      >
        ›
      </button>
      <div class="scrubber__year">
        <strong>{{ year }}</strong>
        <span>{{ era }}</span>
      </div>
    </div>

    <input
      v-model.number="index"
      class="scrubber__range"
      type="range"
      min="0"
      :max="Math.max(0, years.length - 1)"
      step="1"
      aria-label="Historical snapshot"
      :aria-valuetext="String(year)"
      @pointerdown="stop"
    >
    <ol class="scrubber__ticks">
      <li
        v-for="(tick, tickIndex) in years"
        :key="tick"
        :class="{ 'is-active': tick === year, 'is-berlin': tick === 1880 }"
      >
        <button
          type="button"
          @click="stop(); index = tickIndex"
        >
          {{ tick }}
        </button>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.scrubber {
  display: grid;
  gap: 0.5rem;
}

.scrubber__head {
  display: flex;
  gap: 0.35rem;
  align-items: center;
}

.scrubber__year {
  display: flex;
  gap: 0.6rem;
  align-items: baseline;
  margin-left: 0.5rem;
}

.scrubber__year strong {
  font-size: 1.6rem;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.scrubber__year span {
  color: var(--muted);
  font-size: 0.85rem;
}

.scrubber__range {
  width: 100%;
  accent-color: #e0a96d;
}

.scrubber__ticks {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 0;
  list-style: none;
}

.scrubber__ticks button {
  padding: 0.1rem 0.15rem;
  border: 0;
  background: none;
  color: var(--muted);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}

.scrubber__ticks .is-active button {
  color: var(--fg);
  font-weight: 700;
}

.scrubber__ticks .is-berlin button {
  text-decoration: underline dotted #e0a96d;
}

@media (width <= 720px) {
  .scrubber__ticks li:nth-child(even) {
    display: none;
  }
}
</style>
