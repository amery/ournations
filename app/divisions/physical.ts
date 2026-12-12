import type { PhysicalProperties } from '#shared/types/geo';

import { FONT_ITALIC, NATURAL_EARTH, zoomRamp } from './common';
import { defineDivision } from './types';

/** Named physical regions labelled on the globe. */
const LABELLED_KINDS = ['Range/mtn', 'Plateau', 'Desert', 'Basin', 'Peninsula', 'Pen/cape'];

/** Physical Earth: relief, rivers and named physical regions. */
export const physical = defineDivision<'physical', PhysicalProperties>({
  accent: '#b9a27a',
  attribution: [NATURAL_EARTH],
  defaults: { opacity: 0.8, visible: true },
  describe: (p) => ({
    detail: [p.subregion, p.region].filter(Boolean).join(' · '),
    subtitle: p.kind,
    title: p.name ?? '',
  }),
  description: 'Hillshaded relief & rivers',
  heading: 'Physical region',
  key: 'physical',
  label: 'Physical Earth',
  labelRank: 0,
  layers: [
    {
      opacity: { base: 0.7, property: 'hillshade-exaggeration' },
      spec: {
        id: 'hillshade',
        paint: {
          'hillshade-accent-color': '#5b4e3a',
          'hillshade-highlight-color': '#ffffff',
          'hillshade-shadow-color': '#3d3528',
        },
        source: 'terrain',
        type: 'hillshade',
      },
    },
    {
      opacity: { base: 1, property: 'line-opacity' },
      spec: {
        filter: ['==', ['get', 'part'], 'river'],
        id: 'rivers',
        paint: { 'line-color': '#6f9bb8', 'line-width': zoomRamp(1, 0.4, 6, 1.6) },
        source: 'physical',
        type: 'line',
      },
    },
    // Invisible fill so physical regions are queryable by the inspector.
    {
      query: true,
      spec: {
        filter: ['==', ['get', 'part'], 'region'],
        id: 'physical-fill',
        paint: { 'fill-color': '#000', 'fill-opacity': 0 },
        source: 'physical',
        type: 'fill',
      },
    },
    {
      opacity: { base: 1.2, property: 'text-opacity' },
      spec: {
        filter: ['all', ['in', ['get', 'kind'], ['literal', LABELLED_KINDS]], ['<=', ['get', 'rank'], 4]],
        id: 'physical-label',
        layout: {
          'symbol-placement': 'point',
          'text-field': ['get', 'name'],
          'text-font': FONT_ITALIC,
          'text-letter-spacing': 0.12,
          'text-max-width': 8,
          'text-size': zoomRamp(2, 9, 6, 12),
        },
        minzoom: 2.5,
        paint: { 'text-color': '#5d5240', 'text-halo-color': 'rgba(255,255,255,0.6)', 'text-halo-width': 1 },
        source: 'physical',
        type: 'symbol',
      },
    },
  ],
  sources: {
    physical: { path: 'physical.geojson' },
    terrain: {
      attribution: 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen / AWS Terrain Tiles</a>',
      encoding: 'terrarium',
      maxzoom: 12,
      tileSize: 256,
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      type: 'raster-dem',
    },
  },
});
