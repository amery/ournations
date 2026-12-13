import type { DataUrl, Strengths } from '~/utils/map-style';

import * as maplibregl from 'maplibre-gl';

import { EQUAL_EARTH, equalEarth } from '~/utils/equal-earth.mjs';
import { whenSourcesLoaded } from '~/utils/map-events';
import { createStyle } from '~/utils/map-style';
import { drawImagesOnDemand, setUpMapLibre } from '~/utils/maplibre-setup';

/** MapLibre's width of the world at zoom 0, in CSS pixels. */
const WORLD_AT_ZOOM_0 = 512;

/** Longest wait for the map to finish drawing. */
const TIMEOUT = 60_000;

/** Height of the world over its width in Equal Earth (about 0.49). */
export const WORLD_ASPECT = (equalEarth.forward([0, 90])[1] ?? 0) / (equalEarth.forward([180, 0])[0] ?? 1);

export interface WorldOptions {
  dataUrl: DataUrl
  /** Where to draw the map, in the context's units (CSS pixels). */
  left: number
  /** Resolution of the map: canvas pixels per CSS pixel. */
  pixelRatio: number
  strengths: Strengths
  top: number
  /** Width of the world; its height is `width × WORLD_ASPECT`. */
  width: number
  year: number
}

/**
 * Resolve once `map` has loaded `sources` and drawn them. Reject if one
 * fails to load, rather than give a poster without its layer, or if it all
 * takes longer than {@link TIMEOUT}.
 */
async function whenDrawn(map: maplibregl.Map, sources: readonly string[]): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('the map took too long to draw')), TIMEOUT);
  });
  const drawn = (async () => {
    await whenSourcesLoaded(map, sources);
    await map.once('idle');
  })();
  try {
    await Promise.race([drawn, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Draw the whole world in Equal Earth onto `context`, as the flat view
 * shows it at `year` and `strengths`: a MapLibre map out of sight, sized so
 * the world fills it, copied once it has drawn and then removed.
 */
export async function drawWorld(context: CanvasRenderingContext2D, options: WorldOptions): Promise<void> {
  await setUpMapLibre();
  const height = Math.round(options.width * WORLD_ASPECT);
  const holder = document.createElement('div');
  Object.assign(holder.style, {
    height: `${height}px`,
    left: '-100000px',
    position: 'absolute',
    top: '0',
    width: `${options.width}px`,
  });
  document.body.append(holder);
  const style = createStyle(options.dataUrl, options.year, options.strengths, EQUAL_EARTH);
  const sources = Object.entries(style.sources).filter(([, source]) => source.type === 'geojson').map(([id]) => id);
  let map: maplibregl.Map | undefined;
  try {
    map = new maplibregl.Map({
      attributionControl: false,
      // Keep the picture after drawing, to copy it.
      canvasContextAttributes: { preserveDrawingBuffer: true },
      center: [0, 0],
      container: holder,
      fadeDuration: 0,
      interactive: false,
      // Up from 4096, which would lower the resolution; most graphics chips
      // allow 8192 or more.
      maxCanvasSize: [8192, 8192],
      pixelRatio: options.pixelRatio,
      style,
      // The tile square is as wide as the world, and centred on it.
      zoom: Math.log2(options.width / WORLD_AT_ZOOM_0),
    });
    drawImagesOnDemand(map);
    await whenDrawn(map, sources);
    context.drawImage(map.getCanvas(), options.left, options.top, options.width, height);
  } finally {
    map?.remove();
    holder.remove();
  }
}
