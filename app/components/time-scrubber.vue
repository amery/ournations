<script setup lang="ts">
import { DIVISIONS, isTemporal } from '~/divisions';
import { BERLIN_CONFERENCE, eraOf } from '~/utils/timeline';

const { timeline: years } = useDataRelease();
const temporal = DIVISIONS.filter((division) => isTemporal(division));
/** The stop showing the world the Berlin Conference partitioned. */
const berlinTick = computed(() => years.value.findLast((tick) => tick <= BERLIN_CONFERENCE));
const accent = temporal[0]?.accent;

const { layers, year } = useNationLayers();

const index = computed({
  get: () => Math.max(0, years.value.indexOf(year.value)),
  set: (value: number) => {
    const next = years.value[value];
    if (next !== undefined) year.value = next;
  },
});

/** Shared, so the share dialog can hold the year while it is open. */
const playing = useState('playing', () => false);
let timer: ReturnType<typeof setInterval> | undefined;

function stop() {
  playing.value = false;
  clearInterval(timer);
  timer = undefined;
}

function play() {
  if (playing.value) return stop();
  if (index.value >= years.value.length - 1) index.value = 0;
  playing.value = true;
  for (const division of temporal) layers.value[division.key].visible = true;
  timer = setInterval(() => {
    if (index.value >= years.value.length - 1) return stop();
    index.value += 1;
  }, 1600);
}

watch(playing, (value) => {
  if (!value) stop();
});

function step(delta: number) {
  stop();
  index.value = Math.min(years.value.length - 1, Math.max(0, index.value + delta));
}

const era = computed(() => eraOf(year.value));

onBeforeUnmount(stop);
</script>

<template>
  <section
    class="panel scrubber"
    :style="{ '--accent': accent }"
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
        :class="{ 'is-active': tick === year, 'is-berlin': tick === berlinTick }"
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
  accent-color: var(--accent);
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
  text-decoration: underline dotted var(--accent);
}

@media (width <= 720px) {
  .scrubber__ticks li:nth-child(even) {
    display: none;
  }
}
</style>
