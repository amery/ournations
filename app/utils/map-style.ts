import type { Polygon } from 'geojson';
import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl';

import type { DivisionDefinition, DivisionLayer, DivisionSource } from '~/divisions';

import { DIVISIONS, isDataFile, isDated } from '~/divisions';

export const PALETTE = {
  land: '#e9e4d8',
  ocean: '#a9c4d6',
  space: '#05070d',
};

/** Stand-ins for an open `from`/`to`: comfortably outside any real year. */
const BEGINNING = -1e9;
const END = 1e9;

/** Resolves a data path to its URL in the release (see `useDataRelease`). */
export type DataUrl = (path: string) => string;

/** Effective strength of each division, 0–1. */
export type Strengths = Readonly<Record<string, number>>;

/** Rows valid at `year`: `from <= year < to`, either end open. */
export const dateFilter = (year: number): ExpressionSpecification => [
  'all',
  ['<=', ['number', ['get', 'from'], BEGINNING], year],
  ['>', ['number', ['get', 'to'], END], year],
];

/** The MapLibre source for a division source. */
function sourceSpec(source: DivisionSource, dataUrl: DataUrl): SourceSpecification {
  if (!isDataFile(source)) return source;
  return { data: dataUrl(source.path), promoteId: 'id', type: 'geojson' };
}

/** Whether a layer reads a dated source. */
export function isDatedLayer(division: DivisionDefinition, layer: DivisionLayer): boolean {
  const { spec } = layer;
  return 'source' in spec && typeof spec.source === 'string' && isDated(division.sources[spec.source]);
}

/**
 * Whether a layer draws tiles from a server (e.g. terrain). They are cut for
 * the globe and Mercator; MapLibre doesn't reproject them into Equal Earth.
 */
function isTiledLayer(division: DivisionDefinition, layer: DivisionLayer): boolean {
  const { spec } = layer;
  if (!('source' in spec) || typeof spec.source !== 'string') return false;
  const source = division.sources[spec.source];
  return source !== undefined && !isDataFile(source) && ('tiles' in source || 'url' in source);
}

/** A layer's filter at `year`: its own, plus the date filter on dated sources. */
export function layerFilter(division: DivisionDefinition, layer: DivisionLayer, year: number): FilterSpecification | undefined {
  const own = 'filter' in layer.spec ? layer.spec.filter : undefined;
  if (!isDatedLayer(division, layer)) return own;
  return own ? ['all', dateFilter(year), own as ExpressionSpecification] : dateFilter(year);
}

/** The value of a layer's opacity property at `strength`. */
export function opacityValue(layer: DivisionLayer, strength: number): DataDrivenPropertyValueSpecification<number> | undefined {
  if (!layer.opacity) return undefined;
  const scaled = Math.min(1, strength * layer.opacity.base);
  if (!layer.opacity.hover) return scaled;
  return ['case', ['boolean', ['feature-state', 'hover'], false], Math.min(1, scaled + layer.opacity.hover), scaled];
}

/**
 * Whether a layer shows: it has strength, and it isn't a tiled layer on a
 * flat map (see {@link isTiledLayer}).
 */
export function isLayerShown(division: DivisionDefinition, layer: DivisionLayer, strength: number, globe: boolean): boolean {
  return strength > 0 && (globe || !isTiledLayer(division, layer));
}

/** A division layer as drawn at `year` and `strength`. */
function styleLayer(division: DivisionDefinition, layer: DivisionLayer, year: number, strength: number, globe: boolean): LayerSpecification {
  const { spec } = layer;
  const shown = isLayerShown(division, layer, strength, globe);
  const styled: Record<string, unknown> = {
    ...spec,
    layout: { ...('layout' in spec ? spec.layout : {}), visibility: shown ? 'visible' : 'none' },
  };
  const filter = layerFilter(division, layer, year);
  if (filter) styled.filter = filter;
  if (layer.opacity) {
    styled.paint = { ...('paint' in spec ? spec.paint : {}), [layer.opacity.property]: opacityValue(layer, strength) };
  }
  return styled as LayerSpecification;
}

/**
 * Every division layer as drawn at `year` and `strengths`, on the globe or a
 * flat map: geometry bottom to top, then labels by `labelRank` (the highest
 * last, so it wins collisions).
 */
function styleLayers(year: number, strengths: Strengths, globe = true): LayerSpecification[] {
  const geometry: LayerSpecification[] = [];
  const labels: { rank: number; spec: LayerSpecification }[] = [];
  for (const division of DIVISIONS) {
    for (const layer of division.layers) {
      const spec = styleLayer(division, layer, year, strengths[division.key] ?? 0, globe);
      if (spec.type === 'symbol') labels.push({ rank: division.labelRank ?? 0, spec });
      else geometry.push(spec);
    }
  }
  labels.sort((a, b) => a.rank - b.rank);
  return [...geometry, ...labels.map(({ spec }) => spec)];
}

/**
 * The whole world as one polygon, for the ocean on a flat map, where the
 * background fills the square beyond the world's edge. The 180° meridians
 * get a point every degree so they curve as the projection does.
 */
function sphere(): Polygon {
  const latitudes = Array.from({ length: 181 }, (_, index) => index - 90);
  return {
    coordinates: [[
      ...latitudes.map((latitude) => [180, latitude]),
      ...latitudes.toReversed().map((latitude) => [-180, latitude]),
      [180, -90],
    ]],
    type: 'Polygon',
  };
}

/**
 * The ocean and land beneath the divisions. On a flat map the background
 * fills the whole tile square, so it is space and the ocean is a polygon of
 * the world.
 */
function baseLayers(globe: boolean): LayerSpecification[] {
  const land: LayerSpecification = { id: 'land', paint: { 'fill-color': PALETTE.land }, source: 'land', type: 'fill' };
  if (globe) return [{ id: 'ocean', paint: { 'background-color': PALETTE.ocean }, type: 'background' }, land];
  return [
    { id: 'space', paint: { 'background-color': PALETTE.space }, type: 'background' },
    { id: 'ocean', paint: { 'fill-color': PALETTE.ocean }, source: 'sphere', type: 'fill' },
    land,
  ];
}

/**
 * The full style in `projection` (MapLibre's name for it): ocean and land,
 * then the division layers (see {@link styleLayers}).
 */
export function createStyle(dataUrl: DataUrl, year: number, strengths: Strengths, projection = 'globe'): StyleSpecification {
  const sources: Record<string, SourceSpecification> = {
    land: { data: dataUrl('land.geojson'), type: 'geojson' },
  };
  for (const division of DIVISIONS) {
    for (const [id, source] of Object.entries(division.sources)) {
      sources[id] = sourceSpec(source, dataUrl);
    }
  }

  const globe = projection === 'globe';
  if (!globe) sources.sphere = { data: sphere(), type: 'geojson' };

  return {
    glyphs: '/fonts/{fontstack}/{range}.pbf',
    layers: [...baseLayers(globe), ...styleLayers(year, strengths, globe)],
    projection: { type: projection },
    sky: {
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
      'horizon-color': '#cfe3f2',
      'sky-color': PALETTE.space,
    },
    sources,
    version: 8,
  };
}
