import type { ModernProperties } from '#shared/types/geo';

import { BERLIN_CONFERENCE } from '~/utils/timeline';

import { hatch, NATURAL_EARTH, ourNations, zoomRamp } from './common';
import { defineDivision } from './types';

/** Year from which the auto-lens begins fading modern borders in. */
const AUTO_LENS_START = 1815;

const INK = '#1a1a2e';

/** Card headings by kind of disputed area. */
const HEADINGS: Partial<Record<string, string>> = {
  'breakaway': 'Breakaway region',
  'non-self-governing': 'Non-self-governing territory',
  'occupied': 'Occupied territory',
};

/** Contemporary sovereign borders: the "imperial lens", ghosted. */
export const modern = defineDivision<'modern', ModernProperties>({
  accent: '#9aa4b5',
  credits: [NATURAL_EARTH, ourNations('UN positions', 'scripts/divisions/un-positions.mjs')],
  defaults: { opacity: 0.4, visible: true },
  describe: (p) => p.part === 'disputed' ?
    {
      detail: p.note,
      heading: HEADINGS[p.kind ?? ''] ?? 'Disputed territory',
      source: p.source ?? 'Natural Earth disputed areas (de facto)',
      title: p.name,
    } :
    {
      detail: p.sovereign && p.sovereign !== p.name ? `Sovereign: ${p.sovereign}` : '',
      title: p.name,
    },
  description: 'State borders for reference, as the UN defines them; disputed areas hatched',
  heading: 'Modern state overlay',
  images: { 'modern-hatch': () => hatch([26, 26, 46, 140]) },
  key: 'modern',
  label: 'Modern borders',
  layers: [
    // Invisible fill so states are queryable by the inspector.
    {
      query: true,
      spec: {
        filter: ['==', ['get', 'part'], 'state'],
        id: 'modern-fill',
        paint: { 'fill-color': '#000', 'fill-opacity': 0 },
        source: 'modern',
        type: 'fill',
      },
    },
    // Disputed areas belong to no state's shape: hatched, and their own card.
    {
      opacity: { base: 1.5, property: 'fill-opacity' },
      query: true,
      spec: {
        filter: ['==', ['get', 'part'], 'disputed'],
        id: 'modern-disputed',
        paint: { 'fill-pattern': 'modern-hatch' },
        source: 'modern',
        type: 'fill',
      },
    },
    {
      opacity: { base: 1, property: 'line-opacity' },
      spec: {
        id: 'modern-line',
        paint: { 'line-color': INK, 'line-dasharray': [3, 2], 'line-width': zoomRamp(1, 0.6, 6, 1.4) },
        source: 'modern',
        type: 'line',
      },
    },
  ],
  sources: {
    modern: { path: 'modern.geojson' },
  },
  /**
   * With the auto-lens on, modern borders ramp from nothing (1815) to full
   * strength at the Berlin Conference, illustrating colonial partition.
   */
  strength: ({ autoLens, base, year }) => {
    if (!autoLens) return base;
    const t = (year - AUTO_LENS_START) / (BERLIN_CONFERENCE - AUTO_LENS_START);
    return base * Math.min(1, Math.max(0, t));
  },
});
