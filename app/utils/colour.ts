/** Deterministic 0–359 hue from any string (FNV-1a). */
export function hueFromString(value: string): number {
  let hash = 0x81_1C_9D_C5;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.codePointAt(index) ?? 0;
    hash = Math.imul(hash, 0x01_00_01_93);
  }
  return (hash >>> 0) % 360;
}
