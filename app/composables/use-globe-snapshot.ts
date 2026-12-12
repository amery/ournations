import type { Map as MapLibreMap } from 'maplibre-gl';

let current: MapLibreMap | undefined;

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
  const original = window.devicePixelRatio;
  map.setPixelRatio(original * scale);
  await new Promise<void>((resolve) => map.once('idle', () => resolve()));
  const url = await new Promise<string>((resolve) => {
    map.once('render', () => resolve(map.getCanvas().toDataURL('image/png')));
    map.triggerRepaint();
  });
  map.setPixelRatio(original);
  return url;
}

/** High-DPI PNG export of the live globe (Phase 4). */
export function useGlobeSnapshot() {
  return { capture: captureGlobe, register: registerGlobe };
}
