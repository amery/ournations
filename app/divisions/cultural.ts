import type { ExpressionSpecification } from 'maplibre-gl';

import type { CulturalProperties } from '#shared/types/geo';

import { FONT, hsl, NATURAL_EARTH, ourNations, zoomRamp } from './common';
import { defineDivision } from './types';

/** Label size by tier: tier 1 largest. */
const bySize = (tier1: number, tier2: number, other: number): ExpressionSpecification => [
  'match', ['get', 'tier'], 1, tier1, 2, tier2, other,
];

/** Nation areas, as opposed to their label points. */
const AREAS: ExpressionSpecification = ['!=', ['get', 'part'], 'label'];

/** Enduring cultural, linguistic and Indigenous homelands. */
export const cultural = defineDivision<'cultural', CulturalProperties>({
  accent: '#7fd1c7',
  credits: [ourNations('Our Nations: nations assembled from Natural Earth admin units', 'scripts/divisions/cultural-nations.mjs'), NATURAL_EARTH],
  defaults: { opacity: 0.45, visible: true },
  describe: (c) => ({
    detail: [c.note, 'Approximate — assembled from administrative units'].filter(Boolean).join(' — '),
    subtitle: [c.endonym === c.name ? '' : c.endonym, c.familyLabel].filter(Boolean).join(' · '),
    swatch: `hsl(${c.hue}, 62%, 48%)`,
    title: c.name,
  }),
  description: 'Enduring cultural & Indigenous homelands',
  heading: 'Cultural / Indigenous nation',
  key: 'cultural',
  label: 'Cultural nations',
  labelRank: 2,
  layers: [
    {
      hover: true,
      opacity: { base: 1, hover: 0.25, property: 'fill-opacity' },
      query: true,
      spec: {
        filter: AREAS,
        id: 'cultural-fill',
        paint: { 'fill-color': hsl(62, 48) },
        source: 'cultural',
        type: 'fill',
      },
    },
    {
      opacity: { base: 1.2, property: 'line-opacity' },
      spec: {
        filter: AREAS,
        id: 'cultural-line',
        paint: { 'line-blur': 1.5, 'line-color': hsl(55, 32), 'line-width': zoomRamp(1, 0.6, 6, 2.2) },
        source: 'cultural',
        type: 'line',
      },
    },
    {
      opacity: { base: 1, property: 'text-opacity' },
      spec: {
        // One label point per nation (polygon labels repeat per part). Tier 1
        // from the start, tier 2 continental, tier 3 (Cornwall, Navarre…)
        // regional; on collision the lower tier wins. Zoom in filters is
        // evaluated at integer levels.
        filter: ['all', ['==', ['get', 'part'], 'label'], ['<=', ['get', 'tier'], ['step', ['zoom'], 1, 3, 2, 4, 3]]],
        id: 'cultural-label',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT,
          'text-max-width': 8,
          'text-padding': 4,
          'symbol-sort-key': ['get', 'tier'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 1, bySize(12, 10, 10), 6, bySize(18, 16, 14)],
        },
        paint: { 'text-color': hsl(60, 22), 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
        source: 'cultural',
        type: 'symbol',
      },
    },
  ],
  sources: {
    cultural: { path: 'cultural.geojson' },
  },
});
