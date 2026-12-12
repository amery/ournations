import type { DivisionKey, InspectorResult, LayerState } from '~/divisions';

import { DIVISIONS } from '~/divisions';

export type Projection = 'globe' | 'mercator';

const defaultLayers = () => Object.fromEntries(
  DIVISIONS.map((division) => [division.key, { ...division.defaults }]),
) as Record<DivisionKey, LayerState>;

/**
 * Shared, SSR-safe reactive state for the layer stack, the time-drift year and
 * the inspector readout.
 */
export function useNationLayers() {
  const layers = useState('layers', defaultLayers);
  const year = useState('year', () => 1500);
  const autoLens = useState('auto-lens', () => false);
  const projection = useState<Projection>('projection', () => 'globe');
  const inspection = useState<InspectorResult | undefined>('inspection', () => undefined);

  /** Effective strength of each division, honouring visibility and auto-lens. */
  const strengths = computed(() => Object.fromEntries(DIVISIONS.map((division) => {
    const state = layers.value[division.key];
    const value = division.strength ?
      division.strength({ autoLens: autoLens.value, state, year: year.value }) :
      (state.visible ? state.opacity : 0);
    return [division.key, value];
  })) as Record<DivisionKey, number>);

  const reset = () => {
    layers.value = defaultLayers();
    autoLens.value = false;
  };

  return { autoLens, inspection, layers, projection, reset, strengths, year };
}
