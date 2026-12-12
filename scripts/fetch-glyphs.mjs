// Downloads the map label glyphs into public/fonts/ (committed, served from
// the same origin). Re-runnable; skips files already present.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

let failures = 0;

// Protomaps basemaps-assets, SIL Open Font Licence.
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
