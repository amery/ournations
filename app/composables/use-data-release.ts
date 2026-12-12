import type { DataManifest, DataRelease } from '#shared/types/geo';

import { timelineOf } from '~/divisions';

/** The data release the app shows. */
export interface LoadedRelease {
  /** Base URL of the release's files. */
  base: string
  /** The ournations-data commit it was built from (absent for a fixed base). */
  commit?: string
  manifest: DataManifest
}

const trim = (url: string) => url.replace(/\/$/, '');

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return await response.json() as T;
}

/**
 * Load the current data release: `release.json` at the data origin, or a
 * fixed base from `NUXT_PUBLIC_DATA_BASE`. A relative base (`/data`) is
 * resolved against the page's own origin, for local development only.
 */
export async function loadDataRelease(): Promise<LoadedRelease> {
  const { dataBase, dataOrigin } = useRuntimeConfig().public;
  if (dataBase) {
    const base = trim(dataBase);
    const absolute = base.startsWith('/') ? `${useRequestURL().origin}${base}` : base;
    return { base, manifest: await fetchJson<DataManifest>(`${absolute}/manifest.json`) };
  }
  const origin = trim(dataOrigin);
  const release = await fetchJson<DataRelease>(`${origin}/release.json`);
  return { base: `${origin}/v/${release.hash}`, commit: release.commit, manifest: release.manifest };
}

/**
 * The loaded release (set once in `app.vue`, on the server when rendering),
 * the reason it failed to load, and the time scrubber's stops.
 */
export function useDataRelease() {
  const release = useState<LoadedRelease | undefined>('data-release', () => undefined);
  const failure = useState<string | undefined>('data-release-failure', () => undefined);
  const timeline = computed(() => timelineOf(release.value?.manifest ?? {}));
  /** Resolve a data path (e.g. `cultural.geojson`) to its URL in the release. */
  const dataUrl = (path: string) => `${release.value?.base ?? ''}/${path}`;
  return { dataUrl, failure, release, timeline };
}
