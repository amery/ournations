import type { ModernProperties } from '#shared/types/geo';

import { NATURAL_EARTH, zoomRamp } from './common';
import { defineDivision } from './types';

/** Year the Berlin Conference opened the "Scramble for Africa". */
export const BERLIN_CONFERENCE = 1884;
/** Year from which the auto-lens begins fading modern borders in. */
const AUTO_LENS_START = 1815;

/** Contemporary sovereign borders: the "imperial lens", ghosted. */
export const modern = defineDivision<'modern', ModernProperties>({
  accent: '#9aa4b5',
  attribution: [NATURAL_EARTH],
  defaults: { opacity: 0.4, visible: true },
  describe: (p) => ({
    detail: p.sovereign && p.sovereign !== p.name ? `Sovereign: ${p.sovereign}` : '',
    title: p.name,
  }),
  description: 'Contemporary state borders, ghosted',
  heading: 'Modern state overlay',
  key: 'modern',
  label: 'Modern borders',
  layers: [
    { spec: { id: 'modern-fill', paint: { 'fill-color': '#000', 'fill-opacity': 0 }, source: 'modern', type: 'fill' } },
    {
      opacity: { base: 1, property: 'line-opacity' },
      spec: {
        id: 'modern-line',
        paint: { 'line-color': '#1a1a2e', 'line-dasharray': [3, 2], 'line-opacity': 0.4, 'line-width': zoomRamp(1, 0.6, 6, 1.4) },
        source: 'modern',
        type: 'line',
      },
    },
  ],
  queryLayer: 'modern-fill',
  sources: {
    modern: { path: 'modern-states.geojson' },
  },
  /**
   * With the auto-lens on, modern borders ramp from nothing (1815) to full
   * strength at the Berlin Conference, illustrating colonial partition.
   */
  strength: ({ autoLens, state, year }) => {
    const base = state.visible ? state.opacity : 0;
    if (!autoLens) return base;
    const t = (year - AUTO_LENS_START) / (BERLIN_CONFERENCE - AUTO_LENS_START);
    return base * Math.min(1, Math.max(0, t));
  },
});
