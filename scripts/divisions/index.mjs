// Every data module, in import order (land first: others clip to it). Each
// exports `key`, `attribution`, `downloads`, `importRows()` (data-raw/ →
// rows) and optionally `build(rows)` (rows → served features).
import * as cultural from './cultural.mjs';
import * as historical from './historical.mjs';
import * as land from './land.mjs';
import * as modern from './modern.mjs';
import * as physical from './physical.mjs';

export const MODULES = [land, physical, cultural, historical, modern];
