import type { ErrorEvent, Map as MapLibreMap } from 'maplibre-gl';

/** Resolve once every source in `ids` has loaded; reject on a source error. */
export function whenSourcesLoaded(map: MapLibreMap, ids: readonly string[]) {
  return new Promise<void>((resolve, reject) => {
    const done = () => {
      map.off('sourcedata', check);
      map.off('error', fail);
    };
    const check = () => {
      if (!ids.every((id) => map.isSourceLoaded(id))) return;
      done();
      resolve();
    };
    const fail = (event: ErrorEvent & { sourceId?: string }) => {
      if (!event.sourceId || !ids.includes(event.sourceId)) return;
      done();
      reject(event.error);
    };
    map.on('sourcedata', check);
    map.on('error', fail);
    check();
  });
}
