/**
 * Schemas of the generated data files (see `scripts/build-data.mjs`). The
 * client-side model of a division lives in `app/divisions/`.
 */

/** Where a cultural feature came from. */
export type CulturalSource = 'admin-proxy' | 'greg' | 'native-land';

/** Properties of `cultural.geojson`. */
export interface CulturalProperties {
  colorHint?: string
  endonym: string
  family: string
  familyLabel: string
  hue: number
  id: string
  name: string
  note: string
  secondaryGroups?: string
  source: CulturalSource
  tier: 1 | 2 | 3
}

/** Properties of `historical/<year>.geojson`. */
export interface HistoricalProperties {
  /** Derived from the suzerain, so an empire's subjects share a colour. */
  hue: number
  name: string
  partOf?: string
  precision?: number
  suzerain?: string
}

/** Properties of `physical-regions.geojson`. */
export interface PhysicalProperties {
  kind: string
  minLabel?: number
  name: string
  rank: number
  region?: string
  subregion?: string
}

/** Properties of `modern-states.geojson`. */
export interface ModernProperties {
  a3: string
  name: string
  sovereign: string
}

/** Shape of `data/manifest.json`. */
export interface DataManifest {
  culturalSources: CulturalSource[]
  families: Record<string, { hue: number; label: string }>
  historicalYears: number[]
}

/** Shape of `data/release.json`, written by `npm run data:publish`. */
export interface DataRelease {
  /** Content hash; files live under `v/<hash>/` in the data bucket. */
  hash: string
  publishedAt: string
}
