import type { DivisionDefinition, InspectorCard } from './types';

import { cultural } from './cultural';
import { historical } from './historical';
import { modern } from './modern';
import { physical } from './physical';
import { isSnapshot } from './types';

export * from './types';

/**
 * Every kind of division on the globe, bottom to top. The style, the layer
 * panel, the inspector and the time scrubber are all derived from this list.
 */
export const DIVISIONS = [physical, cultural, historical, modern];

export type DivisionKey = (typeof DIVISIONS)[number]['key'];

export const DIVISION_BY_KEY = Object.fromEntries(
  DIVISIONS.map((division) => [division.key, division]),
) as Record<DivisionKey, DivisionDefinition<DivisionKey>>;

/** Whether a division changes with the time scrubber. */
export function isTemporal(division: DivisionDefinition): boolean {
  return Object.values(division.sources).some((source) => isSnapshot(source));
}

/** Every snapshot year offered by any division, ascending. */
export const SNAPSHOT_YEARS: readonly number[] = [
  ...new Set(DIVISIONS.flatMap((division) =>
    Object.values(division.sources).flatMap((source) => isSnapshot(source) ? source.years : []),
  )),
].toSorted((a, b) => a - b);

/** One stacked card of the click inspector. */
export interface InspectorEntry {
  card: InspectorCard
  division: DivisionKey
  /** Feature id, or the title when the source has none. */
  identity: string
}

export interface InspectorResult {
  entries: InspectorEntry[]
  lngLat: [number, number]
  year: number
}
