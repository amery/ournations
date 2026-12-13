/**
 * The Equal Earth projection (Šavrič, Patterson and Jenny, 2018) in metres,
 * for MapLibre's `addProjection`.
 *
 * Plain JavaScript with no imports, because the same file runs in two
 * places: the page imports it, and MapLibre's workers load it by URL
 * (`importScriptInWorkers`, see `globe-canvas.vue`), where it registers
 * itself so the workers tile GeoJSON sources in Equal Earth. Types are in
 * `equal-earth.d.mts`.
 */

const A1 = 1.340_264;
const A2 = -0.081_106;
const A3 = 0.000_893;
const A4 = 0.003_796;
const M = Math.sqrt(3) / 2;
/** Radius of a sphere with the Earth's area, in metres. */
const RADIUS = 6_371_007;
const DEGREES = 180 / Math.PI;

/** Half the width of the map: 180° east along the equator. */
const HALF_WIDTH = (RADIUS * Math.PI) / (M * A1);

/** The name the style's `projection.type` uses. */
export const EQUAL_EARTH = 'custom:equal-earth';

/** Longitude and latitude in degrees to metres east and north of 0°, 0°. */
function forward([longitude = 0, latitude = 0]) {
  const lambda = Math.max(-180, Math.min(180, longitude)) / DEGREES;
  const theta = Math.asin(M * Math.sin(Math.max(-90, Math.min(90, latitude)) / DEGREES));
  const t2 = theta * theta;
  const t6 = t2 * t2 * t2;
  return [
    (RADIUS * lambda * Math.cos(theta)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))),
    RADIUS * theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)),
  ];
}

/**
 * Metres back to degrees; `null` outside the map, as MapLibre's CRS
 * contract (and proj4) has it.
 */
function inverse([x = 0, y = 0]) {
  const target = y / RADIUS;
  let theta = target;
  let t2 = theta * theta;
  let t6 = t2 * t2 * t2;
  // Newton's method on the latitude; a few steps reach full precision.
  for (let step = 0; step < 12; step++) {
    const delta = (theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - target) / (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2));
    theta -= delta;
    t2 = theta * theta;
    t6 = t2 * t2 * t2;
    if (Math.abs(delta) < 1e-12) break;
  }
  const sine = Math.sin(theta) / M;
  // eslint-disable-next-line unicorn/no-null -- MapLibre's contract
  if (Math.abs(sine) > 1) return null;
  const lambda = (M * (x / RADIUS) * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))) / Math.cos(theta);
  // eslint-disable-next-line unicorn/no-null -- MapLibre's contract
  if (Math.abs(lambda) > Math.PI + 1e-9) return null;
  return [lambda * DEGREES, Math.asin(sine) * DEGREES];
}

/** The converter MapLibre's projection and workers use. */
export const equalEarth = { forward, inverse };

/** The CRS for `addProjection`: one square tile at zoom 0, the map centred in it. */
export const equalEarthCrs = {
  /** Ours, not a PROJ string: the workers' handler only checks for it. */
  definition: EQUAL_EARTH,
  name: EQUAL_EARTH,
  projection: equalEarth,
  tileMatrixSet: { extentAtZoom0: 2 * HALF_WIDTH, origin: [-HALF_WIDTH, HALF_WIDTH] },
};

// In a MapLibre worker: tile GeoJSON in Equal Earth. In the page: nothing.
globalThis.setProjectionHandler?.((definition) => {
  if (definition !== EQUAL_EARTH) throw new Error(`Unknown projection: ${definition}`);
  return equalEarth;
});
