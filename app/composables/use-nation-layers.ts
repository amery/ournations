import type { DivisionKey, InspectorResult, LayerState } from '~/divisions';

import { DIVISIONS } from '~/divisions';
import { DEFAULT_YEAR } from '~/utils/timeline';

/** The globe, or the whole world flat in Equal Earth. */
export type Projection = 'equal-earth' | 'globe';

const defaultLayers = () => Object.fromEntries(
  DIVISIONS.map((division) => [division.key, { ...division.defaults }]),
) as Record<DivisionKey, LayerState>;

/**
 * Shared, SSR-safe reactive state for the layer stack, the time-drift year and
 * the inspector readout.
 */
export function useNationLayers() {
  const layers = useState('layers', defaultLayers);
  const { timeline } = useDataRelease();
  const year = useState('year', () => timeline.value[0] ?? DEFAULT_YEAR);
  const autoLens = useState('auto-lens', () => false);
  const projection = useState<Projection>('projection', () => 'globe');
  const inspection = useState<InspectorResult | undefined>('inspection', () => undefined);

  /** Effective strength of each division, honouring visibility and auto-lens. */
  const strengths = computed(() => Object.fromEntries(DIVISIONS.map((division) => {
    const state = layers.value[division.key];
    const base = state.visible ? state.opacity : 0;
    return [division.key, division.strength?.({ autoLens: autoLens.value, base, year: year.value }) ?? base];
  })) as Record<DivisionKey, number>);

  const reset = () => {
    layers.value = defaultLayers();
    autoLens.value = false;
  };

  return { autoLens, inspection, layers, projection, reset, strengths, year };
}
