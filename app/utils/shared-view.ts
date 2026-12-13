/**
 * The view as a link: year, layers, projection and camera in the query
 * string, e.g. `?year=1914&view=globe&map=2.5/48.9/2.3&layers=cultural:45`.
 * The address bar follows the view, and the share dialog copies it.
 */
import type { DivisionKey, LayerState } from '~/divisions';

import type { Projection } from '~/composables/use-nation-layers';

import { DIVISIONS } from '~/divisions';

/** Where the camera is and how it looks. */
export interface Camera {
  bearing: number
  /** Longitude, latitude. */
  center: [number, number]
  pitch: number
  zoom: number
}

/** Everything a link restores. */
export interface SharedView {
  autoLens: boolean
  camera: Camera
  layers: Record<DivisionKey, LayerState>
  projection: Projection
  year: number
}

/** The opening view: Europe, Africa and Asia. */
export const DEFAULT_CAMERA: Camera = { bearing: 0, center: [10, 30], pitch: 0, zoom: 1.6 };

const PROJECTIONS: readonly Projection[] = ['globe', 'equal-earth'];

/** Each division's layer as it is when the page opens. */
export function defaultLayers() {
  return Object.fromEntries(
    DIVISIONS.map((division) => [division.key, { ...division.defaults }]),
  ) as Record<DivisionKey, LayerState>;
}

/** The scrubber's stop for `year`: the last at or before it, else the first. */
function snapToTimeline(year: number, timeline: readonly number[]): number {
  return timeline.findLast((tick) => tick <= year) ?? timeline[0] ?? year;
}

/** Like `Number()`, but empty text is not a number. */
function toNumber(text: string | undefined): number {
  return text?.trim() ? Number(text) : Number.NaN;
}

/**
 * `zoom/lat/lng[/bearing/pitch]`. MapLibre keeps zoom and pitch in range,
 * but refuses a latitude beyond a pole.
 */
function readCamera(text: string): Camera | undefined {
  const [zoom, lat, lng, bearing = 0, pitch = 0] = text.split('/').map((part) => toNumber(part));
  const valid = [zoom, lat, lng, bearing, pitch].every((value) => Number.isFinite(value));
  if (!valid || zoom === undefined || lat === undefined || lng === undefined) return undefined;
  return { bearing, center: [lng, Math.min(90, Math.max(-90, lat))], pitch, zoom };
}

/** `key:percent` per shown division; the divisions not listed are hidden. */
function readLayers(text: string): Record<DivisionKey, LayerState> {
  const layers = defaultLayers();
  for (const state of Object.values(layers)) state.visible = false;
  for (const entry of text.split(',')) {
    const [key = '', percent] = entry.split(':');
    // Own keys only: `__proto__` or `constructor` would reach built-ins.
    if (!Object.hasOwn(layers, key)) continue;
    const state = layers[key as DivisionKey];
    state.visible = true;
    const opacity = toNumber(percent) / 100;
    if (Number.isFinite(opacity)) state.opacity = Math.min(1, Math.max(0, opacity));
  }
  return layers;
}

/**
 * What a link's query sets. Anything missing or malformed is left out, so
 * the default stays; a year between the scrubber's stops snaps to one.
 */
export function readView(query: URLSearchParams, timeline: readonly number[]): Partial<SharedView> {
  const view: Partial<SharedView> = {};
  const year = toNumber(query.get('year') ?? undefined);
  if (Number.isInteger(year)) view.year = snapToTimeline(year, timeline);
  const projection = PROJECTIONS.find((name) => name === query.get('view'));
  if (projection) view.projection = projection;
  const camera = readCamera(query.get('map') ?? '');
  if (camera) view.camera = camera;
  const layers = query.get('layers');
  if (layers !== null) view.layers = readLayers(layers);
  if (query.has('lens')) view.autoLens = query.get('lens') === 'auto';
  return view;
}

/** Rounded as MapLibre's own map hash: finer as the map zooms in. */
function cameraText({ bearing, center: [lng, lat], pitch, zoom }: Camera): string {
  const digits = Math.max(0, Math.ceil((zoom * Math.LN2 + Math.log(512 / 360 / 0.5)) / Math.LN10));
  const round = (value: number, places: number) => {
    const scale = 10 ** places;
    return Math.round(value * scale) / scale;
  };
  const parts = [round(zoom, 2), round(lat, digits), round(lng, digits)];
  const angles = [round(bearing, 1), Math.round(pitch)];
  if (angles.some((angle) => angle !== 0)) parts.push(...angles);
  return parts.join('/');
}

/**
 * The query that restores `view`. It names every setting, not only those
 * changed, so a link shows the same map after the defaults change.
 */
export function viewQuery(view: SharedView): string {
  const layers = DIVISIONS
    .filter((division) => view.layers[division.key].visible)
    .map((division) => `${division.key}:${Math.round(view.layers[division.key].opacity * 100)}`);
  const parts = [
    `year=${view.year}`,
    `view=${view.projection}`,
    `map=${cameraText(view.camera)}`,
    `layers=${layers.join(',')}`,
  ];
  if (view.autoLens) parts.push('lens=auto');
  return parts.join('&');
}
