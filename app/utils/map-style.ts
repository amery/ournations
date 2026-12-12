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

const PALETTE = {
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

/** A division layer as drawn at `year` and `strength`. */
function styleLayer(division: DivisionDefinition, layer: DivisionLayer, year: number, strength: number): LayerSpecification {
  const { spec } = layer;
  const styled: Record<string, unknown> = {
    ...spec,
    layout: { ...('layout' in spec ? spec.layout : {}), visibility: strength > 0 ? 'visible' : 'none' },
  };
  const filter = layerFilter(division, layer, year);
  if (filter) styled.filter = filter;
  if (layer.opacity) {
    styled.paint = { ...('paint' in spec ? spec.paint : {}), [layer.opacity.property]: opacityValue(layer, strength) };
  }
  return styled as LayerSpecification;
}

/**
 * The full style: ocean and land, then every division's geometry bottom to
 * top, then every division's labels by `labelRank`; filtered to `year` and
 * painted at `strengths`.
 */
export function createStyle(dataUrl: DataUrl, year: number, strengths: Strengths): StyleSpecification {
  const sources: Record<string, SourceSpecification> = {
    land: { data: dataUrl('land.geojson'), type: 'geojson' },
  };
  const geometry: LayerSpecification[] = [];
  const labels: { rank: number; spec: LayerSpecification }[] = [];

  for (const division of DIVISIONS) {
    for (const [id, source] of Object.entries(division.sources)) {
      sources[id] = sourceSpec(source, dataUrl);
    }
    for (const layer of division.layers) {
      const spec = styleLayer(division, layer, year, strengths[division.key] ?? 0);
      if (spec.type === 'symbol') labels.push({ rank: division.labelRank ?? 0, spec });
      else geometry.push(spec);
    }
  }
  labels.sort((a, b) => a.rank - b.rank);

  return {
    glyphs: '/fonts/{fontstack}/{range}.pbf',
    layers: [
      { id: 'ocean', paint: { 'background-color': PALETTE.ocean }, type: 'background' },
      { id: 'land', paint: { 'fill-color': PALETTE.land }, source: 'land', type: 'fill' },
      ...geometry,
      ...labels.map(({ spec }) => spec),
    ],
    projection: { type: 'globe' },
    sky: {
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
      'horizon-color': '#cfe3f2',
      'sky-color': PALETTE.space,
    },
    sources,
    version: 8,
  };
}
