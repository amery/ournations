import type { Map as MapLibreMap } from 'maplibre-gl';

let current: MapLibreMap | undefined;

/** How long to wait for the map's tiles before giving up. */
const IDLE_TIMEOUT_MS = 30_000;

/** Resolve when `map` has drawn every tile it asked for, or fail after a while. */
function whenIdle(map: MapLibreMap): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      map.off('idle', done);
      reject(new Error('the map did not finish loading'));
    }, IDLE_TIMEOUT_MS);
    function done() {
      clearTimeout(timer);
      resolve();
    }
    map.once('idle', done);
  });
}

/** Make `map` the globe that {@link captureGlobe} renders. */
function registerGlobe(map: MapLibreMap | undefined) {
  current = map;
}

/**
 * Render the live globe to a PNG data URL at `scale` × device pixel ratio.
 * The canvas is read inside the `render` event, so `preserveDrawingBuffer`
 * is not needed.
 */
async function captureGlobe(scale = 2): Promise<string | undefined> {
  const map = current;
  if (!map) return undefined;
  // Restore the previous *override* (usually unset), not the current ratio,
  // so the map keeps following devicePixelRatio afterwards.
  const previous = map._overridePixelRatio;
  try {
    map.setPixelRatio(map.getPixelRatio() * scale);
    await whenIdle(map);
    return await new Promise<string>((resolve) => {
      map.once('render', () => resolve(map.getCanvas().toDataURL('image/png')));
      map.triggerRepaint();
    });
  } finally {
    map.setPixelRatio(previous as number);
  }
}

/** High-DPI PNG export of the live globe. */
export function useGlobeSnapshot() {
  return { capture: captureGlobe, register: registerGlobe };
}
