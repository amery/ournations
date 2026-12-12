import type { DataManifest } from '#shared/types/geo';

import type { DivisionDefinition, InspectorCard } from './types';

import manifest from '~~/data/manifest.json';

import { cultural } from './cultural';
import { historical } from './historical';
import { modern } from './modern';
import { physical } from './physical';
import { isDated } from './types';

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
  return Object.values(division.sources).some((source) => isDated(source));
}

/**
 * Every year at which some dated division changes, ascending: the time
 * scrubber's stops. Written by `npm run data:build`.
 */
export const TIMELINE: readonly number[] = [
  ...new Set(DIVISIONS.filter((division) => isTemporal(division))
    .flatMap((division) => (manifest as DataManifest)[division.key]?.timeline ?? [])),
].toSorted((a, b) => a - b);

/** One stacked card of the click inspector. */
export interface InspectorEntry {
  card: InspectorCard
  division: DivisionKey
  /** Entity, else feature id, else the title. */
  identity: string
}

export interface InspectorResult {
  entries: InspectorEntry[]
  lngLat: [number, number]
  year: number
}
