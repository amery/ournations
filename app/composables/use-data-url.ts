/**
 * Resolve a data-store path (e.g. `cultural.geojson`) to a URL: the published
 * R2 release when `data/release.json` exists, else the local `/data`.
 */
export function useDataUrl() {
  const base = useRuntimeConfig().public.dataBase.replace(/\/$/, '');
  return (path: string) => `${base}/${path}`;
}
