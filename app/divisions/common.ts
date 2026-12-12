import type { ExpressionSpecification } from 'maplibre-gl';

import type { Credit, PatternImage } from './types';

export const FONT = ['Noto Sans Medium'];
export const FONT_ITALIC = ['Noto Sans Italic'];

export const NATURAL_EARTH: Credit = { licence: 'public domain', name: 'Natural Earth', url: 'https://www.naturalearthdata.com/' };

/** A file of ours in ournations-data (`curation/…`), CC BY-SA 4.0. */
export const ourNations = (name: string, path: string): Credit => ({
  licence: 'CC BY-SA 4.0',
  name,
  url: `https://github.com/amery/ournations-data/blob/main/${path}`,
});

/** `hsl()` colour from each feature's `hue` property. */
export const hsl = (saturation: number, lightness: number): ExpressionSpecification => [
  'concat', 'hsl(', ['to-string', ['get', 'hue']], `, ${saturation}%, ${lightness}%)`,
];

/**
 * Diagonal stripes for `fill-pattern`: `rgba` lines `width` px wide every
 * `spacing` px (at 2× pixel ratio). Tiles seamlessly.
 */
export function hatch(rgba: readonly [number, number, number, number], spacing = 12, width = 2): PatternImage {
  const size = spacing * 2;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if ((x + y) % spacing >= width * 2) continue;
      data.set(rgba, (y * size + x) * 4);
    }
  }
  return { data, height: size, pixelRatio: 2, width: size };
}

/** Linear zoom ramp from `low` at `fromZoom` to `high` at `toZoom`. */
export const zoomRamp = (fromZoom: number, low: number, toZoom: number, high: number): ExpressionSpecification => [
  'interpolate', ['linear'], ['zoom'], fromZoom, low, toZoom, high,
];
