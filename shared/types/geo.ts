/** Which cartographic stratum a feature belongs to. */
export type LayerType = 'cultural' | 'historical_polity' | 'modern_state' | 'physical';

/** Where a cultural feature came from. */
export type CulturalSource = 'admin-proxy' | 'greg' | 'native-land';

/** Properties shared by every normalised feature, regardless of upstream schema. */
export interface NormalizedNationFeature {
  /** Deterministic HSL hash or curated regional palette. */
  colorHint?: string
  id: string
  layerType: LayerType
  name: string
  /** From GROUP2 / GROUP3 (GREG) or overlapping Native Land slugs. */
  secondaryGroups?: string[]
  /** From SUBJECTO (historical-basemaps). */
  suzerain?: string
  /** Snapshot year for time-drift layers. */
  validYear?: number
}

/** Raw properties of `public/data/cultural.geojson`. */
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

/** Raw properties of `public/data/historical/<year>.geojson`. */
export interface HistoricalProperties {
  hue?: number
  name: string
  partOf?: string
  precision?: number
  suzerain?: string
}

/** Shape of `public/data/manifest.json`. */
export interface DataManifest {
  builtAt: string
  culturalSources: CulturalSource[]
  families: Record<string, { hue: number; label: string }>
  historicalYears: number[]
}

/** The four user-controllable strata, bottom to top. */
export type LayerKey = 'cultural' | 'historical' | 'modern' | 'physical';

export interface LayerState {
  opacity: number
  visible: boolean
}

/** One row of the stacked click inspector. */
export interface InspectorEntry {
  detail?: string
  layer: LayerKey
  subtitle?: string
  swatch?: string
  title: string
}

export interface InspectorResult {
  entries: InspectorEntry[]
  lngLat: [number, number]
  year: number
}
