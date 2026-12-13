<script setup lang="ts">
import { DIVISIONS } from '~/divisions';

const { autoLens, layers, reset } = useNationLayers();

/** Top of the stack first, as it is drawn. */
const rows = DIVISIONS.toReversed();

/**
 * `undefined` = not chosen yet: CSS decides (collapsed on small screens, open
 * otherwise), which avoids a flash of the wrong state during hydration.
 */
const open = useState<boolean | undefined>('layers-open', () => undefined);
const narrow = ref(false);
const expanded = computed(() => open.value ?? !narrow.value);

onMounted(() => {
  const query = globalThis.matchMedia('(width <= 900px)');
  narrow.value = query.matches;
  query.addEventListener('change', (event) => {
    narrow.value = event.matches;
  });
});

function toggle() {
  open.value = !expanded.value;
}
</script>

<template>
  <section
    class="panel layers"
    :class="{ 'layers--open': open === true, 'layers--closed': open === false }"
    aria-labelledby="layers-heading"
  >
    <header class="panel__header layers__header">
      <h2 id="layers-heading">
        <button
          type="button"
          class="layers__toggle-panel"
          :aria-expanded="expanded"
          aria-controls="layers-body"
          @click="toggle"
        >
          Layers
          <span
            class="layers__chevron"
            aria-hidden="true"
          >▾</span>
        </button>
      </h2>
      <button
        type="button"
        class="link layers__reset"
        @click="reset"
      >
        Reset
      </button>
    </header>

    <div
      id="layers-body"
      class="layers__body"
    >
      <ol class="layers__list">
        <li
          v-for="row in rows"
          :key="row.key"
          class="layers__row"
          :style="{ '--accent': row.accent }"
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
    </div>
  </section>
</template>

<style scoped>
.layers__header {
  margin-bottom: 0.6rem;
}

.layers__toggle-panel {
  display: inline-flex;
  gap: 0.4rem;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.layers__chevron {
  display: inline-block;
  transition: transform 0.15s ease;
}

.layers--closed {
  width: fit-content;
}

.layers--closed .layers__header {
  margin-bottom: 0;
}

.layers--closed .layers__chevron {
  transform: rotate(-90deg);
}

.layers--closed .layers__body,
.layers--closed .layers__reset {
  display: none;
}

@media (width <= 900px) {
  .layers:not(.layers--open) {
    width: fit-content;
    padding: 0.55rem 0.9rem;
  }

  .layers:not(.layers--open) .layers__header {
    margin-bottom: 0;
  }

  .layers:not(.layers--open) .layers__chevron {
    transform: rotate(-90deg);
  }

  .layers:not(.layers--open) .layers__body,
  .layers:not(.layers--open) .layers__reset {
    display: none;
  }
}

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
</style>
