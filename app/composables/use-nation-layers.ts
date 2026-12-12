import type { InspectorResult, LayerKey, LayerState } from '#shared/types/geo';

/** Year the Berlin Conference opened the "Scramble for Africa". */
export const BERLIN_CONFERENCE = 1884;
/** Year from which the auto-lens begins fading modern borders in. */
const AUTO_LENS_START = 1815;

export type Projection = 'globe' | 'mercator';

const defaultLayers = (): Record<LayerKey, LayerState> => ({
  cultural: { opacity: 0.45, visible: true },
  historical: { opacity: 0.35, visible: true },
  modern: { opacity: 0.4, visible: true },
  physical: { opacity: 0.8, visible: true },
});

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

  /**
   * Opacity the modern-borders overlay should actually render at. With the
   * auto-lens on, it ramps from 0 (1815) to full strength at the Berlin
   * Conference, illustrating colonial partition.
   */
  const modernOpacity = computed(() => {
    const base = layers.value.modern.visible ? layers.value.modern.opacity : 0;
    if (!autoLens.value) return base;
    const t = (year.value - AUTO_LENS_START) / (BERLIN_CONFERENCE - AUTO_LENS_START);
    return base * Math.min(1, Math.max(0, t));
  });

  const reset = () => {
    layers.value = defaultLayers();
    autoLens.value = false;
  };

  return { autoLens, inspection, layers, modernOpacity, projection, reset, year };
}
