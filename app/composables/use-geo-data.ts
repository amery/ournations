import type { FeatureCollection, Geometry } from 'geojson';

import type { DataManifest, HistoricalProperties } from '#shared/types/geo';

import { hueFromString } from '~/utils/colour';

type Collection<P> = FeatureCollection<Geometry, P>;

const cache = new Map<string, Promise<unknown>>();

/** Fetch JSON once per URL; concurrent callers share the same promise. */
function cachedJson<T>(url: string): Promise<T> {
  let pending = cache.get(url) as Promise<T> | undefined;
  if (!pending) {
    pending = $fetch<T>(url, { responseType: 'json' });
    cache.set(url, pending);
    pending.catch(() => cache.delete(url));
  }
  return pending;
}

/** Load the data manifest written by `scripts/build-data.mjs`. */
function loadManifest() {
  return cachedJson<DataManifest>('/data/manifest.json');
}

/**
 * Load a historical snapshot and colour each polity by its suzerain, so
 * subject territories visibly belong to the same empire.
 */
async function loadHistorical(year: number) {
  const collection = await cachedJson<Collection<HistoricalProperties>>(`/data/historical/${year}.geojson`);
  for (const feature of collection.features) {
    const p = feature.properties;
    p.hue ??= hueFromString(p.suzerain || p.name);
  }
  return collection;
}

/** Warm the cache for neighbouring snapshots so scrubbing feels instant. */
function prefetchAround(years: number[], year: number) {
  const index = years.indexOf(year);
  for (const neighbour of [years[index - 1], years[index + 1]]) {
    if (neighbour !== undefined) void loadHistorical(neighbour);
  }
}

/**
 * GeoJSON fetching, caching and light normalisation. Files are produced by
 * `scripts/build-data.mjs` and served statically from `/data/`.
 */
export function useGeoData() {
  return { historical: loadHistorical, manifest: loadManifest, prefetchAround };
}
