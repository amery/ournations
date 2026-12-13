import type { Map as MapLibreMap } from 'maplibre-gl';

import * as maplibregl from 'maplibre-gl';
// MapLibre 6 loads its web worker from a sibling file; bundlers don't emit it
// on their own, so ship it as an asset and point MapLibre at it.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

import type { Projection } from '~/composables/use-nation-layers';

import { DIVISIONS } from '~/divisions';
import { EQUAL_EARTH, equalEarthCrs } from '~/utils/equal-earth.mjs';
// The same file again, loaded into MapLibre's workers (see `setUpMapLibre`).
// `no-inline` keeps it a file even though it's small: inlined, it would
// reach the workers as a data URL, by another route than in development.
import equalEarthUrl from '~/utils/equal-earth.mjs?url&no-inline';

/** MapLibre's name for each projection. */
export const PROJECTIONS: Record<Projection, string> = { 'equal-earth': EQUAL_EARTH, 'globe': 'globe' };

/** Images divisions' layers use, by id. */
const IMAGES = new Map(DIVISIONS.flatMap((division) => Object.entries(division.images ?? {})));

let ready: Promise<void> | undefined;

/**
 * Prepare MapLibre, once per page, before the first map: its worker, and
 * Equal Earth, both for drawing and in the workers, which tile the GeoJSON
 * sources. `prewarm` keeps the workers when a map is removed: replacements
 * would start tiling before the script had loaded in them again.
 */
export function setUpMapLibre(): Promise<void> {
  ready ??= (async () => {
    maplibregl.setWorkerUrl(workerUrl);
    maplibregl.addProjection(equalEarthCrs);
    maplibregl.prewarm();
    await maplibregl.importScriptInWorkers(equalEarthUrl);
  })();
  return ready;
}

/** Draw a division's image the first time one of `map`'s layers asks for it. */
export function drawImagesOnDemand(map: MapLibreMap) {
  map.setMissingStyleImageResolver((id) => {
    const draw = IMAGES.get(id);
    if (!draw || map.hasImage(id)) return;
    const { pixelRatio, ...image } = draw();
    map.addImage(id, image, { pixelRatio });
  });
}
