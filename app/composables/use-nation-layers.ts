import type { DivisionKey, InspectorResult } from '~/divisions';

import { DIVISIONS } from '~/divisions';
import { defaultLayers, readView } from '~/utils/shared-view';
import { DEFAULT_YEAR } from '~/utils/timeline';

/** The globe, or the whole world flat in Equal Earth. */
export type Projection = 'equal-earth' | 'globe';

/** Names of the projections in the interface. */
export const PROJECTION_LABELS: Record<Projection, string> = {
  'equal-earth': 'Flat map (Equal Earth)',
  'globe': 'Globe',
};

/**
 * Shared, SSR-safe reactive state for the layer stack, the time-drift year and
 * the inspector readout. A link's query sets where they start (see
 * `shared-view.ts`).
 */
export function useNationLayers() {
  const { timeline } = useDataRelease();
  const fromLink = () => readView(useRequestURL().searchParams, timeline.value);
  const layers = useState('layers', () => fromLink().layers ?? defaultLayers());
  const year = useState('year', () => fromLink().year ?? timeline.value[0] ?? DEFAULT_YEAR);
  const autoLens = useState('auto-lens', () => fromLink().autoLens ?? false);
  const projection = useState<Projection>('projection', () => fromLink().projection ?? 'globe');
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
