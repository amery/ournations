import type { HistoricalProperties } from '#shared/types/geo';

import manifest from '~~/data/manifest.json';

import { FONT, hsl, zoomRamp } from './common';
import { defineDivision } from './types';

/** Historical polities, following the time scrubber. */
export const historical = defineDivision<'historical', HistoricalProperties>({
  accent: '#e0a96d',
  attribution: ['<a href="https://github.com/aourednik/historical-basemaps">historical-basemaps</a> (GPL-3.0)'],
  defaults: { opacity: 0.35, visible: true },
  describe: (h) => ({
    subtitle: h.suzerain && h.suzerain !== h.name ? `under ${h.suzerain}` : '',
    swatch: `hsl(${h.hue}, 55%, 55%)`,
    title: h.name,
  }),
  description: 'Polities at the selected year',
  heading: 'Historical polity',
  key: 'historical',
  label: 'Historical polities',
  labelRank: 1,
  layers: [
    {
      opacity: { base: 1, property: 'fill-opacity' },
      spec: { id: 'historical-fill', paint: { 'fill-color': hsl(30, 55), 'fill-opacity': 0.35 }, source: 'historical', type: 'fill' },
    },
    {
      opacity: { base: 1.5, property: 'line-opacity' },
      spec: { id: 'historical-line', paint: { 'line-color': '#4a3b2a', 'line-opacity': 0.55, 'line-width': 0.6 }, source: 'historical', type: 'line' },
    },
    {
      opacity: { base: 1.8, property: 'text-opacity' },
      spec: {
        filter: ['<=', ['get', 'precision'], 3],
        id: 'historical-label',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT,
          'text-max-width': 7,
          'text-size': zoomRamp(2, 9, 6, 12),
          'text-transform': 'uppercase',
        },
        minzoom: 3,
        paint: { 'text-color': '#4a3b2a', 'text-halo-color': 'rgba(255,255,255,0.7)', 'text-halo-width': 1, 'text-opacity': 0.75 },
        source: 'historical',
        type: 'symbol',
      },
    },
  ],
  queryLayer: 'historical-fill',
  sources: {
    historical: { path: (year) => `historical/${year}.geojson`, years: manifest.historicalYears },
  },
});
