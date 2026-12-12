import type {
  LayerSpecification,
  SourceSpecification,
  StyleSpecification,
} from 'maplibre-gl';

import type { DivisionSource } from '~/divisions';

import {
  DIVISIONS,
  isSnapshot,
  isStaticData,
  pickSnapshot,
} from '~/divisions';

const PALETTE = {
  land: '#e9e4d8',
  ocean: '#a9c4d6',
  space: '#05070d',
};

/** Resolves a data-store path to a URL (see `useDataUrl`). */
export type DataUrl = (path: string) => string;

/** The MapLibre source for a division source, at the given year. */
export function sourceSpec(source: DivisionSource, dataUrl: DataUrl, year: number): SourceSpecification {
  if (!isSnapshot(source) && !isStaticData(source)) return source;
  const promote = source.promoteId ? { promoteId: source.promoteId } : {};
  if (isStaticData(source)) return { data: dataUrl(source.path), type: 'geojson', ...promote };
  const snapshot = pickSnapshot(source.years, year);
  const data = snapshot === undefined ?
    { features: [], type: 'FeatureCollection' as const } :
    dataUrl(source.path(snapshot));
  return { data, type: 'geojson', ...promote };
}

/**
 * The full style: ocean and land, then every division's geometry bottom to
 * top, then every division's labels by `labelRank`.
 */
export function createStyle(dataUrl: DataUrl, year: number): StyleSpecification {
  const sources: Record<string, SourceSpecification> = {
    land: { data: dataUrl('land.geojson'), type: 'geojson' },
  };
  const geometry: LayerSpecification[] = [];
  const labels: { rank: number; spec: LayerSpecification }[] = [];

  for (const division of DIVISIONS) {
    for (const [id, source] of Object.entries(division.sources)) {
      sources[id] = sourceSpec(source, dataUrl, year);
    }
    for (const { spec } of division.layers) {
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
