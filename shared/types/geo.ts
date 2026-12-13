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
  /** Label points: the part's area in km². */
  area?: number
  /** Derived from the suzerain in the build, so an empire's subjects match. */
  hue: number
  /** Label points: the polity's largest part. */
  main?: true
  name?: string
  /** Corrected rows: what was corrected, or the situation. */
  note?: string
  /** `label`: a label point for each large part of a named row. */
  part?: 'label'
  partOf?: string
  precision?: number
  /** Corrected rows: what the row rests on (absent: the upstream snapshot). */
  source?: string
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

/**
 * Properties of `modern.geojson`: states as the UN defines them, and
 * disputed areas drawn over them (`scripts/divisions/un-positions.mjs`).
 */
export interface ModernProperties extends RowProperties {
  /** States: ISO-like admin-0 code. */
  a3?: string
  /** Disputed areas: e.g. `occupied`, `breakaway`, `non-self-governing`. */
  kind?: string
  name: string
  /** Disputed areas: the UN position, or who administers and who claims it. */
  note?: string
  part: 'disputed' | 'state'
  /** Disputed areas: the UN source the position rests on. */
  source?: string
  /** States: the sovereign state. */
  sovereign?: string
}

/** Shape of a release's `manifest.json`: per division, the years it changes. */
export type DataManifest = Partial<Record<string, { timeline: number[] }>>;

/**
 * Shape of `release.json` at the top of the data bucket, written by
 * ournations-data when it publishes: the current release.
 */
export interface DataRelease {
  /** The ournations-data commit the release was built from. */
  commit: string
  /** Content hash; files live under `v/<hash>/` in the data bucket. */
  hash: string
  manifest: DataManifest
  publishedAt: string
}
