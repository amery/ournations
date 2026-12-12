/**
 * Schemas of the data files. Each division's rows live in
 * `data/divisions/<key>.geojsonl` (one row per line, committed);
 * `npm run data:build` serves them as `public/data/<key>.geojson` with
 * derived fields added. The client-side model of a division lives in
 * `app/divisions/`.
 */

/** Properties every row has. */
export interface RowProperties {
  /** The thing across its time slices (e.g. `france`); absent if undated. */
  entity?: string
  /** First year the row is valid; absent = always has been. */
  from?: number
  /** Unique within the division, e.g. `france@1815`. */
  id: string
  /** First year the row is no longer valid; absent = still is. */
  to?: number
}

/** Properties of `cultural.geojson`: nation areas and their label points. */
export interface CulturalProperties extends RowProperties {
  endonym?: string
  family: string
  /** Derived from `family` in the build. */
  familyLabel: string
  /** Derived from `family` in the build. */
  hue: number
  name: string
  note?: string
  /** `label`: the nation's single label point. */
  part?: 'label'
  tier: 1 | 2 | 3
}

/** Properties of `historical.geojson`. */
export interface HistoricalProperties extends RowProperties {
  /** Derived from the suzerain in the build, so an empire's subjects match. */
  hue: number
  name?: string
  partOf?: string
  precision?: number
  suzerain?: string
}

/** Properties of `physical.geojson`: named regions and rivers. */
export interface PhysicalProperties extends RowProperties {
  kind?: string
  minLabel?: number
  name?: string
  part: 'region' | 'river'
  rank: number
  region?: string
  subregion?: string
}

/** Properties of `modern.geojson`. */
export interface ModernProperties extends RowProperties {
  a3: string
  name: string
  sovereign: string
}

/** Shape of `data/manifest.json`: per division, the years it changes. */
export type DataManifest = Partial<Record<string, { timeline: number[] }>>;

/** Shape of `data/release.json`, written by `npm run data:publish`. */
export interface DataRelease {
  /** Content hash; files live under `v/<hash>/` in the data bucket. */
  hash: string
  publishedAt: string
}
