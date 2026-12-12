import type {
  LayerSpecification,
  Map as MapLibreMap,
  SourceSpecification,
} from 'maplibre-gl';

/** Any paint property name accepted by `Map#setPaintProperty`. */
export type PaintProperty = Parameters<MapLibreMap['setPaintProperty']>[1];

/** A GeoJSON file in the data store, fetched by MapLibre's worker. */
export interface StaticData {
  /** Path relative to the data base URL (`/data` or the R2 release). */
  path: string
  promoteId?: string
}

/** One GeoJSON file per snapshot year; the source follows the time scrubber. */
export interface SnapshotData {
  path: (year: number) => string
  promoteId?: string
  /** Available snapshot years, ascending. */
  years: readonly number[]
}

/** Data-store files, or any other MapLibre source (e.g. remote raster tiles). */
export type DivisionSource = SnapshotData | SourceSpecification | StaticData;

export interface DivisionLayer {
  /**
   * Paint property that carries the stratum's strength: it is set to
   * `strength × base` (capped at 1), plus `hover` while the pointer is over a
   * feature of the division's hover layer.
   */
  opacity?: { base: number; hover?: number; property: PaintProperty }
  spec: LayerSpecification
}

export interface LayerState {
  opacity: number
  visible: boolean
}

/** Inputs to a stratum's effective strength. */
export interface StrengthContext {
  autoLens: boolean
  state: LayerState
  year: number
}

/** What a division says about a clicked feature. */
export interface InspectorCard {
  detail?: string
  subtitle?: string
  swatch?: string
  title: string
}

/**
 * One kind of division of the world (cultural nations, historical polities…)
 * and everything the globe, the layer panel and the inspector need to show it.
 * Register it in `app/divisions/index.ts`.
 */
export interface DivisionDefinition<K extends string = string> {
  /** Accent colour of the division's inspector cards. */
  accent: string
  /** Credits for the map's attribution control. */
  attribution?: readonly string[]
  defaults: LayerState
  /** Inspector card for a feature of `queryLayer`. */
  describe?: (properties: Record<string, unknown>) => InspectorCard
  /** One-line description in the layer panel. */
  description: string
  /** Heading of the division's inspector cards. */
  heading: string
  /**
   * Layer whose features highlight under the pointer (feature-state
   * `hover`). Its source must give features an id (`promoteId`).
   */
  hoverLayer?: string
  key: K
  /** Name in the layer panel. */
  label: string
  /** Symbol layers draw above all geometry; higher ranks win collisions. */
  labelRank?: number
  /** Geometry layers bottom to top; symbol layers are lifted above. */
  layers: readonly DivisionLayer[]
  /** Layer whose features the click inspector reports. */
  queryLayer?: string
  sources: Readonly<Record<string, DivisionSource>>
  /** Effective strength, 0–1. Defaults to the opacity when visible. */
  strength?: (context: StrengthContext) => number
}

/**
 * Declare a division with typed feature properties for `describe`, keeping
 * `key` as a literal type.
 */
export function defineDivision<K extends string, P = Record<string, unknown>>(
  definition: Omit<DivisionDefinition<K>, 'describe'> & {
    describe?: (properties: P) => InspectorCard
  },
): DivisionDefinition<K> {
  return definition as DivisionDefinition<K>;
}

/** Whether a source is a per-year snapshot series. */
export function isSnapshot(source: DivisionSource): source is SnapshotData {
  return 'years' in source;
}

/** Whether a source is a single data-store file. */
export function isStaticData(source: DivisionSource): source is StaticData {
  return 'path' in source && typeof source.path === 'string';
}

/** The latest snapshot at or before `year`, else the earliest. */
export function pickSnapshot(years: readonly number[], year: number): number | undefined {
  return years.findLast((candidate) => candidate <= year) ?? years[0];
}
