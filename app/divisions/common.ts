import type { ExpressionSpecification } from 'maplibre-gl';

export const FONT = ['Noto Sans Medium'];
export const FONT_ITALIC = ['Noto Sans Italic'];

export const NATURAL_EARTH = '<a href="https://www.naturalearthdata.com/">Natural Earth</a>';

/** `hsl()` colour from each feature's `hue` property. */
export const hsl = (saturation: number, lightness: number): ExpressionSpecification => [
  'concat', 'hsl(', ['to-string', ['get', 'hue']], `, ${saturation}%, ${lightness}%)`,
];

/** Linear zoom ramp from `low` at `fromZoom` to `high` at `toZoom`. */
export const zoomRamp = (fromZoom: number, low: number, toZoom: number, high: number): ExpressionSpecification => [
  'interpolate', ['linear'], ['zoom'], fromZoom, low, toZoom, high,
];
