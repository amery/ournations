import type { HistoricalProperties } from '#shared/types/geo';

import { FONT, hsl, ourNations, zoomRamp } from './common';
import { defineDivision } from './types';

/** Historical polities, following the time scrubber. */
export const historical = defineDivision<'historical', HistoricalProperties>({
  accent: '#e0a96d',
  credits: [
    { licence: 'GPL-3.0', name: 'aourednik/historical-basemaps', url: 'https://github.com/aourednik/historical-basemaps' },
    ourNations('Our Nations corrections', 'curation/historical-corrections.mjs'),
  ],
  defaults: { opacity: 0.35, visible: true },
  describe: (h) => ({
    detail: h.note,
    source: h.source ?? `Snapshot of ${h.from ?? ''}${h.to ? `, shown until ${h.to}` : ''}`,
    subtitle: h.suzerain && h.suzerain !== h.name ? `under ${h.suzerain}` : '',
    swatch: `hsl(${h.hue}, 55%, 55%)`,
    title: h.name ?? '',
  }),
  description: 'Polities at the selected year',
  heading: 'Historical polity',
  key: 'historical',
  label: 'Historical polities',
  labelRank: 1,
  layers: [
    {
      opacity: { base: 1, property: 'fill-opacity' },
      query: true,
      spec: { id: 'historical-fill', paint: { 'fill-color': hsl(30, 55) }, source: 'historical', type: 'fill' },
    },
    {
      opacity: { base: 1.5, property: 'line-opacity' },
      spec: { id: 'historical-line', paint: { 'line-color': '#4a3b2a', 'line-width': 0.6 }, source: 'historical', type: 'line' },
    },
    {
      opacity: { base: 1.8, property: 'text-opacity' },
      spec: {
        // A label point per large part (polygon labels repeat per part and
        // per tile), shown once the part is large enough on screen: about
        // 25 px across, so a quarter of the area per zoom level. The
        // polity's largest part (`main`) is shown whatever its size, when
        // there's room; larger parts win collisions.
        // Zoom expressions inside `filter` are evaluated at integer zooms.
        filter: [
          'all',
          ['==', ['get', 'part'], 'label'],
          ['any', ['has', 'main'], ['>=', ['get', 'area'], ['step', ['zoom'], 60_000, 4, 15_000, 5, 4000, 6, 1000, 7, 0]]],
        ],
        id: 'historical-label',
        layout: {
          'symbol-sort-key': ['-', ['get', 'area']],
          'text-field': ['get', 'name'],
          'text-font': FONT,
          'text-max-width': 7,
          'text-padding': 4,
          'text-size': zoomRamp(2, 9, 6, 12),
          'text-transform': 'uppercase',
        },
        minzoom: 3,
        paint: { 'text-color': '#4a3b2a', 'text-halo-color': 'rgba(255,255,255,0.7)', 'text-halo-width': 1 },
        source: 'historical',
        type: 'symbol',
      },
    },
  ],
  sources: {
    historical: { dated: true, path: 'historical.geojson' },
  },
});
