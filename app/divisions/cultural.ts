import type { ExpressionSpecification } from 'maplibre-gl';

import type { CulturalProperties } from '#shared/types/geo';

import { FONT, hsl, NATURAL_EARTH, zoomRamp } from './common';
import { defineDivision } from './types';

/** Label size by tier: tier 1 largest. */
const bySize = (tier1: number, tier2: number, other: number): ExpressionSpecification => [
  'match', ['get', 'tier'], 1, tier1, 2, tier2, other,
];

/** Enduring cultural, linguistic and Indigenous homelands. */
export const cultural = defineDivision<'cultural', CulturalProperties>({
  accent: '#7fd1c7',
  attribution: [NATURAL_EARTH],
  defaults: { opacity: 0.45, visible: true },
  describe: (c) => {
    const proxy = c.source === 'admin-proxy';
    return {
      detail: [c.note, proxy ? 'Approximate — assembled from administrative units' : c.familyLabel]
        .filter(Boolean).join(' — '),
      subtitle: [c.endonym && c.endonym !== c.name ? c.endonym : '', proxy ? c.familyLabel : '']
        .filter(Boolean).join(' · '),
      swatch: c.colorHint || `hsl(${c.hue}, 62%, 48%)`,
      title: c.name,
    };
  },
  description: 'Enduring cultural & Indigenous homelands',
  heading: 'Cultural / Indigenous nation',
  hoverLayer: 'cultural-fill',
  key: 'cultural',
  label: 'Cultural nations',
  labelRank: 2,
  layers: [
    {
      opacity: { base: 1, hover: 0.25, property: 'fill-opacity' },
      spec: {
        id: 'cultural-fill',
        paint: {
          'fill-color': ['coalesce', ['get', 'colorHint'], hsl(62, 48)],
          'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.7, 0.45],
        },
        source: 'cultural',
        type: 'fill',
      },
    },
    {
      opacity: { base: 1.2, property: 'line-opacity' },
      spec: {
        id: 'cultural-line',
        paint: { 'line-blur': 1.5, 'line-color': hsl(55, 32), 'line-opacity': 0.6, 'line-width': zoomRamp(1, 0.6, 6, 2.2) },
        source: 'cultural',
        type: 'line',
      },
    },
    {
      opacity: { base: 1, property: 'text-opacity' },
      spec: {
        // Tier 1 from the start, tier 2 continental, tier 3 (Cornwall, Navarre…)
        // regional. Zoom in filters is evaluated at integer levels.
        filter: ['<=', ['get', 'tier'], ['step', ['zoom'], 1, 3, 2, 4, 3]],
        id: 'cultural-label',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT,
          'text-max-width': 8,
          'text-padding': 4,
          'text-size': ['interpolate', ['linear'], ['zoom'], 1, bySize(12, 10, 10), 6, bySize(18, 16, 14)],
        },
        paint: { 'text-color': hsl(60, 22), 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
        // One interior point per nation: polygon labels repeat per part.
        source: 'cultural-labels',
        type: 'symbol',
      },
    },
  ],
  queryLayer: 'cultural-fill',
  sources: {
    'cultural': { path: 'cultural.geojson', promoteId: 'id' },
    'cultural-labels': { path: 'cultural-labels.geojson' },
  },
});
