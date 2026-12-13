/** Converts between degrees (longitude, latitude) and metres. */
export interface Converter {
  forward: (position: number[]) => number[]
  inverse: (position: number[]) => null | number[]
}

/** The name the style's `projection.type` uses. */
export declare const EQUAL_EARTH: 'custom:equal-earth';

export declare const equalEarth: Converter;

/** The CRS for MapLibre's `addProjection`. */
export declare const equalEarthCrs: {
  definition: string
  name: string
  projection: Converter
  tileMatrixSet: { extentAtZoom0: number; origin: [number, number] }
};
