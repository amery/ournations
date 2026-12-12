// Downloads upstream data for every division into data-raw/, plus the label
// glyphs. Re-runnable; skips files already present.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { RAW } from './common.mjs';
import { MODULES } from './divisions/index.mjs';

let failures = 0;

for (const [name, url] of MODULES.flatMap((module) => module.downloads ?? [])) {
  const out = path.join(RAW, `${name}.geojson`);
  if (existsSync(out)) {
    console.log(`skip  ${name}`);
    continue;
  }
  mkdirSync(path.dirname(out), { recursive: true });
  const response = await fetch(url);
  if (!response.ok) {
    console.warn(`FAIL  ${name} (${response.status})`);
    failures++;
    continue;
  }
  writeFileSync(out, Buffer.from(await response.arrayBuffer()));
  console.log(`ok    ${name}`);
}

// ── Map label glyphs (self-hosted; Protomaps basemaps-assets, OFL) ─────────
const GLYPHS = 'https://raw.githubusercontent.com/protomaps/basemaps-assets/main/fonts';
const FONTS = ['Noto Sans Medium', 'Noto Sans Italic'];
// Latin, Latin Extended, IPA/modifiers (ʻ), combining marks, Cyrillic,
// Latin Extended Additional (ẹ) and general punctuation (– ’).
const RANGES = ['0-255', '256-511', '512-767', '768-1023', '1024-1279', '7680-7935', '8192-8447'];
for (const font of FONTS) {
  const directory = path.join('public', 'fonts', font);
  mkdirSync(directory, { recursive: true });
  for (const range of RANGES) {
    const out = path.join(directory, `${range}.pbf`);
    if (existsSync(out)) continue;
    const response = await fetch(`${GLYPHS}/${encodeURIComponent(font)}/${range}.pbf`);
    if (!response.ok) {
      console.warn(`FAIL  glyphs ${font} ${range} (${response.status})`);
      failures++;
      continue;
    }
    writeFileSync(out, Buffer.from(await response.arrayBuffer()));
  }
  console.log(`done  glyphs ${font}`);
}

if (failures > 0) {
  console.error(`${failures} download(s) failed`);
  process.exitCode = 1;
}
