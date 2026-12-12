import type {
  ExpressionSpecification,
  LayerSpecification,
  Map as MapLibreMap,
  StyleSpecification,
} from 'maplibre-gl';

/** Any paint property name accepted by `Map#setPaintProperty`. */
type PaintProperty = Parameters<MapLibreMap['setPaintProperty']>[1];

/** Layer ids grouped by stratum, bottom to top. */
export const LAYER_IDS = {
  cultural: ['cultural-fill', 'cultural-line', 'cultural-label'],
  historical: ['historical-fill', 'historical-line', 'historical-label'],
  modern: ['modern-fill', 'modern-line'],
  physical: ['hillshade', 'rivers', 'physical-fill', 'physical-label'],
} as const;

/** Layers queried by the click inspector, keyed to their stratum. */
export const QUERY_LAYERS = {
  'cultural-fill': 'cultural',
  'historical-fill': 'historical',
  'modern-fill': 'modern',
  'physical-fill': 'physical',
} as const;

const PALETTE = {
  land: '#e9e4d8',
  ocean: '#a9c4d6',
  river: '#6f9bb8',
  space: '#05070d',
};

const FONT = ['Noto Sans Medium'];
const FONT_ITALIC = ['Noto Sans Italic'];

const hsl = (saturation: number, lightness: number): ExpressionSpecification => [
  'concat', 'hsl(', ['to-string', ['get', 'hue']], `, ${saturation}%, ${lightness}%)`,
];

/** Base style: ocean, land, relief and the four strata (data filled in later). */
export function createBaseStyle(): StyleSpecification {
  const empty = { data: { features: [], type: 'FeatureCollection' as const }, type: 'geojson' as const };

  const layers: LayerSpecification[] = [
    { id: 'ocean', paint: { 'background-color': PALETTE.ocean }, type: 'background' },
    { id: 'land', paint: { 'fill-color': PALETTE.land }, source: 'land', type: 'fill' },

    // ── 1. Physical Earth & relief ────────────────────────────────────────
    {
      id: 'hillshade',
      paint: {
        'hillshade-accent-color': '#5b4e3a',
        'hillshade-exaggeration': 0.55,
        'hillshade-highlight-color': '#ffffff',
        'hillshade-shadow-color': '#3d3528',
      },
      source: 'terrain',
      type: 'hillshade',
    },
    {
      id: 'rivers',
      paint: {
        'line-color': PALETTE.river,
        'line-opacity': 0.8,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 6, 1.6],
      },
      source: 'rivers',
      type: 'line',
    },
    // Invisible fill so physical regions are queryable by the inspector.
    { id: 'physical-fill', paint: { 'fill-color': '#000', 'fill-opacity': 0 }, source: 'physical', type: 'fill' },

    // ── 2. Enduring cultural & Indigenous homelands ───────────────────────
    {
      id: 'cultural-fill',
      paint: {
        'fill-color': ['coalesce', ['get', 'colorHint'], hsl(62, 48)] as ExpressionSpecification,
        'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.7, 0.45],
      },
      source: 'cultural',
      type: 'fill',
    },
    {
      id: 'cultural-line',
      paint: {
        'line-blur': 1.5,
        'line-color': hsl(55, 32),
        'line-opacity': 0.6,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 6, 2.2],
      },
      source: 'cultural',
      type: 'line',
    },

    // ── 3. Historical polities (time-drift) ───────────────────────────────
    {
      id: 'historical-fill',
      paint: { 'fill-color': hsl(30, 55), 'fill-opacity': 0.35 },
      source: 'historical',
      type: 'fill',
    },
    {
      id: 'historical-line',
      paint: { 'line-color': '#4a3b2a', 'line-opacity': 0.55, 'line-width': 0.6 },
      source: 'historical',
      type: 'line',
    },

    // ── 4. Modern sovereign borders (imperial lens) ───────────────────────
    { id: 'modern-fill', paint: { 'fill-color': '#000', 'fill-opacity': 0 }, source: 'modern', type: 'fill' },
    {
      id: 'modern-line',
      paint: {
        'line-color': '#1a1a2e',
        'line-dasharray': [3, 2],
        'line-opacity': 0.4,
        'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 6, 1.4],
      },
      source: 'modern',
      type: 'line',
    },

    // ── Labels (zoom-gated) ───────────────────────────────────────────────
    {
      filter: ['all', ['in', ['get', 'kind'], ['literal', ['Range/mtn', 'Plateau', 'Desert', 'Basin', 'Peninsula', 'Pen/cape']]], ['<=', ['get', 'rank'], 4]],
      id: 'physical-label',
      layout: {
        'symbol-placement': 'point',
        'text-field': ['get', 'name'],
        'text-font': FONT_ITALIC,
        'text-letter-spacing': 0.12,
        'text-max-width': 8,
        'text-size': ['interpolate', ['linear'], ['zoom'], 2, 9, 6, 12],
      },
      minzoom: 2.5,
      paint: { 'text-color': '#5d5240', 'text-halo-color': 'rgba(255,255,255,0.6)', 'text-halo-width': 1 },
      source: 'physical',
      type: 'symbol',
    },
    {
      filter: ['<=', ['get', 'precision'], 3],
      id: 'historical-label',
      layout: {
        'text-field': ['get', 'name'],
        'text-font': FONT,
        'text-max-width': 7,
        'text-size': ['interpolate', ['linear'], ['zoom'], 2, 9, 6, 12],
        'text-transform': 'uppercase',
      },
      minzoom: 3,
      paint: { 'text-color': '#4a3b2a', 'text-halo-color': 'rgba(255,255,255,0.7)', 'text-halo-width': 1, 'text-opacity': 0.75 },
      source: 'historical',
      type: 'symbol',
    },
    {
      // Tier 1 from the start, tier 2 continental, tier 3 (Cornwall, Navarre…) regional.
      // Zoom in filters is evaluated at integer levels, so keep breakpoints integral.
      filter: ['<=', ['get', 'tier'], ['step', ['zoom'], 1, 3, 2, 4, 3]],
      id: 'cultural-label',
      layout: {
        'text-field': ['get', 'name'],
        'text-font': FONT,
        'text-max-width': 8,
        'text-padding': 4,
        'text-size': ['interpolate', ['linear'], ['zoom'], 1, ['match', ['get', 'tier'], 1, 12, 10], 6, ['match', ['get', 'tier'], 1, 18, 2, 16, 14]],
      },
      paint: { 'text-color': hsl(60, 22), 'text-halo-color': 'rgba(255,255,255,0.85)', 'text-halo-width': 1.4 },
      source: 'cultural-labels',
      type: 'symbol',
    },
  ];

  return {
    glyphs: '/fonts/{fontstack}/{range}.pbf',
    layers,
    projection: { type: 'globe' },
    sky: {
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
      'horizon-color': '#cfe3f2',
      'sky-color': PALETTE.space,
    },
    sources: {
      'cultural': { ...empty, promoteId: 'id' },
      'cultural-labels': { data: '/data/cultural-labels.geojson', type: 'geojson' },
      'historical': { ...empty },
      'land': { data: '/data/land.geojson', type: 'geojson' },
      'modern': { data: '/data/modern-states.geojson', type: 'geojson' },
      'physical': { data: '/data/physical-regions.geojson', type: 'geojson' },
      'rivers': { data: '/data/rivers.geojson', type: 'geojson' },
      'terrain': {
        attribution: 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen / AWS Terrain Tiles</a>',
        encoding: 'terrarium',
        maxzoom: 12,
        tileSize: 256,
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        type: 'raster-dem',
      },
    },
    version: 8,
  };
}

/** Paint property controlling each layer's opacity, and its full-strength value. */
export const OPACITY_PAINT: Partial<Record<string, [property: PaintProperty, base: number]>> = {
  'cultural-fill': ['fill-opacity', 1],
  'cultural-label': ['text-opacity', 1],
  'cultural-line': ['line-opacity', 1.2],
  'hillshade': ['hillshade-exaggeration', 0.7],
  'historical-fill': ['fill-opacity', 1],
  'historical-label': ['text-opacity', 1.8],
  'historical-line': ['line-opacity', 1.5],
  'modern-line': ['line-opacity', 1],
  'physical-label': ['text-opacity', 1.2],
  'rivers': ['line-opacity', 1],
};
