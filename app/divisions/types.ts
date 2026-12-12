import type {
  LayerSpecification,
  Map as MapLibreMap,
  SourceSpecification,
} from 'maplibre-gl';

/** Raw RGBA pixels for `Map#addImage`, drawn at `pixelRatio`. */
export interface PatternImage {
  data: Uint8Array
  height: number
  pixelRatio: number
  width: number
}

/** Any paint property name accepted by `Map#setPaintProperty`. */
export type PaintProperty = Parameters<MapLibreMap['setPaintProperty']>[1];

/**
 * A division's file in the data store (`public/data/<key>.geojson` or the R2
 * release), fetched by MapLibre's worker. Every row has an `id`, promoted to
 * the feature id for hover state and the inspector.
 */
export interface DataFile {
  /**
   * Rows carry `from`/`to` years: the division's layers show only the rows
   * valid at the scrubber's year.
   */
  dated?: boolean
  /** Path relative to the data base URL. */
  path: string
}

/** A data-store file, or any other MapLibre source (e.g. remote raster tiles). */
export type DivisionSource = DataFile | SourceSpecification;

export interface DivisionLayer {
  /**
   * Features highlight under the pointer (feature-state `hover`), and the
   * pointer becomes a hand.
   */
  hover?: boolean
  /**
   * Paint property that carries the division's strength: it is set to
   * `strength × base` (capped at 1), plus `hover` while the pointer is over
   * the feature. Leave the property out of `spec.paint`.
   */
  opacity?: { base: number; hover?: number; property: PaintProperty }
  /** Features are reported by the click inspector. */
  query?: boolean
  spec: LayerSpecification
}

export interface LayerState {
  opacity: number
  visible: boolean
}

/** Inputs to a division's effective strength. */
export interface StrengthContext {
  autoLens: boolean
  /** The opacity when visible, else 0. */
  base: number
  year: number
}

/** Where a division's data comes from. */
export interface Credit {
  licence: string
  name: string
  url: string
}

/** What a division says about a clicked feature. */
export interface InspectorCard {
  detail?: string
  /** Overrides the division's heading for this card. */
  heading?: string
  /**
   * What this card's claim rests on, when more specific than the division's
   * credits: a UN resolution, a snapshot year, a correction.
   */
  source?: string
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
  /**
   * Where the data comes from, primary first: shown on every inspector card
   * and in the map's attribution control.
   */
  credits: readonly Credit[]
  defaults: LayerState
  /** Inspector card for a feature of a `query` layer. */
  describe?: (properties: Record<string, unknown>) => InspectorCard
  /** One-line description in the layer panel. */
  description: string
  /** Heading of the division's inspector cards. */
  heading: string
  /**
   * Images the division's layers use (e.g. `fill-pattern`), added to the
   * map when a layer first asks for them.
   */
  images?: Readonly<Record<string, () => PatternImage>>
  key: K
  /** Name in the layer panel. */
  label: string
  /** Symbol layers draw above all geometry; higher ranks win collisions. */
  labelRank?: number
  /** Geometry layers bottom to top; symbol layers are lifted above. */
  layers: readonly DivisionLayer[]
  sources: Readonly<Record<string, DivisionSource>>
  /** Effective strength, 0–1. Defaults to `base`. */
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

/** Whether a source is a data-store file. */
export function isDataFile(source: DivisionSource): source is DataFile {
  return 'path' in source && typeof source.path === 'string';
}

/** Whether a source's rows carry `from`/`to` years. */
export function isDated(source: DivisionSource | undefined): boolean {
  return source !== undefined && isDataFile(source) && source.dated === true;
}
