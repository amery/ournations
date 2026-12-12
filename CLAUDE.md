# CLAUDE.md — Our Nations

3D globe of cultural, linguistic and Indigenous nations. Live at
<https://ournations.earth> (Cloudflare Workers; `ournations.eu` not yet
registered). Repo: `amery/ournations`, branch `main`. Pushing to `main`
deploys production via Workers Builds; other branches get preview URLs at
`<version>-ournations.apptly.workers.dev`. GeoJSON is served from R2 at
`data.ournations.earth` (edge-cached via a Cache Rule); the cloud session
can't reach `ournations.earth` itself, only `data.ournations.earth`.

## Stack

Nuxt 4 (`app/` dir), Vue 3 `<script setup lang="ts">`, strict TypeScript,
MapLibre GL 6 (native globe projection), Nitro preset `cloudflare_module`,
Wrangler 4. Data pipeline: Node scripts + mapshaper.

## Commands

```sh
npm run dev           # nuxt dev
npm run lint          # eslint . (must pass)
npm run typecheck     # nuxt typecheck (must pass)
npm run build         # nuxt build
npm run cf:preview    # wrangler dev (runs build first via build.command)
npm run deploy        # wrangler deploy (runs build first)
npm run data          # data:fetch (data-raw/, git-ignored) + data:build (public/data/)
npm run data:publish  # upload public/data/ to R2 as v/<hash>/, write data/release.json
```

Run lint + typecheck + build before every commit.

## Style (@poupe/eslint-config via @nuxt/eslint)

* Single quotes, semicolons, 2-space indent, 1tbs, `(arg) =>` always parenthesised
* Multiline interface members: no delimiters
* **Kebab-case filenames everywhere**, including components (`globe-canvas.vue`)
* Perfectionist sorts imports, object keys, interface members, union types,
  and `package.json` keys — run `npm run lint:fix`
* unicorn: no abbreviations (`event` not `e`, `response` not `res`), no
  `forEach`, `consistent-function-scoping` (hoist helpers to module scope),
  default import for `node:path`
* tsdoc comments (`/** … */`)
* Poupe pins TypeScript `>=6.0.3 <6.1`

## Layout

```text
app/app.vue                  shell: brand, docks
app/divisions/               one file per kind of division + index.ts registry
  types.ts                   DivisionDefinition, defineDivision, snapshots
app/components/
  globe-canvas.vue           MapLibre map, inside <ClientOnly> in app.vue
  layer-control.vue          toggles, opacity, auto-lens, projection, PNG
  time-scrubber.vue          SNAPSHOT_YEARS, playback
  nation-inspector.vue       stacked click readout
app/composables/
  use-nation-layers.ts       useState: layers, year, autoLens, strengths
  use-data-url.ts            data path → URL (/data or R2 release)
  use-globe-snapshot.ts      PNG export
app/utils/map-style.ts       createStyle(): style assembled from DIVISIONS
shared/types/geo.ts          data-file schemas (#shared/types/geo)
data/manifest.json           build output, bundled (years, families)
data/release.json            published R2 release (absent → /data)
scripts/cultural-nations.mjs FAMILIES + NATIONS (admin-1/0 selectors)
scripts/fetch-data.mjs       Natural Earth, historical-basemaps, glyphs
scripts/build-data.mjs       mapshaper: simplify, clip, dissolve, labels, hues
scripts/publish-data.mjs     wrangler r2 object put, content-hash prefix
public/data                  generated, git-ignored; published to R2
public/fonts                 generated; committed (same-origin glyphs)
```

## Divisions

Adding a kind of division = one file in `app/divisions/` + one entry in
`DIVISIONS` (array order = bottom to top; object-key order is meaningless
because perfectionist sorts keys). Nothing else should name a division:
the style, panel, inspector, hover and scrubber iterate the registry. Put
derived values (colours, ids) in the data build, not the client.

## Data

* Cultural layer = 137 nations assembled from Natural Earth admin units
  (`admin-proxy`). Add a nation in `scripts/cultural-nations.mjs`, run
  `npm run data:build`; unmatched selectors are printed. Check exact NE
  names first (e.g. `Haute-Rhin`, `Mariy-El`, `Northern Areas`).
* `cultural-labels.geojson`: one interior point per nation (labels would
  otherwise repeat per polygon part).
* Native Land (`NATIVE_LAND_API_KEY`) and GREG (`data-raw/greg/GREG.shp`)
  merge automatically when present — not yet used.
* Builds are reproducible (no timestamps), so the publish hash only changes
  when the data does. Historical `hue` is computed in the build.
* R2 (live, release `e19c8f135978`): public bucket `ournations-data` at
  `data.ournations.earth` with a Cache Rule (eligible for cache) (account
  `4a808e2cfd76cb70894c4c7de65db88d`), CORS from `scripts/r2-cors.json`.
  Files are immutable under `v/<hash>/`. To change data: `npm run
  data:build`, `npm run data:publish`, commit `data/release.json`. In a
  cloud session the API token is a network secret for api.cloudflare.com:
  run Wrangler with `CLOUDFLARE_API_TOKEN=proxy-injected` and
  `CLOUDFLARE_ACCOUNT_ID` set.
* Historical: aourednik/historical-basemaps (GPL-3.0), 18 snapshots 1500–2010.

## Gotchas (learned the hard way)

* **SSR must not fetch `/data/*`** on Workers: static assets are served by
  the ASSETS binding, not Nitro, so the request recurses into the renderer
  (OOM). Import small JSON at build time instead (`data/manifest.json`).
* GeoJSON sources are URLs fetched by MapLibre's worker; snapshot changes
  call `setData(url)` and neighbours are prefetched into the HTTP cache.
* **MapLibre worker**: import `maplibre-gl/dist/maplibre-gl-worker.mjs?url`
  and call `setWorkerUrl` — Vite does not emit it otherwise.
* **Don't use `.client.vue`** for the map: `onMounted` fires before the
  real template exists. Use a plain component inside `<ClientOnly>`.
* **Don't gate paint updates on `map.isStyleLoaded()`** — it is false while
  any source loads; use the component's own `styleReady` flag.
* Zoom expressions inside `filter` are evaluated at integer zooms.
* Wrangler `build.command` runs `npm run build` before deploy/dev. A running
  `wrangler dev` rebuilds on change and holds Nuxt's build lock — stop it
  before running `nuxt build` manually.
* ESLint 10 resolves configs per directory: `.nuxt/**` must stay ignored.
* mapshaper `-rename-fields new=old`; field names are case-sensitive.

## Testing locally (cloud container)

Headless Chromium needs `--enable-unsafe-swiftshader --use-angle=swiftshader
--ignore-gpu-blocklist`; route through `HTTPS_PROXY` (bypass 127.0.0.1) for
terrain tiles. Wait for `.globe__status` to detach before screenshots.

## Open ideas

Next refactor phases (agreed direction):

* Native Land and GREG as their own divisions (own sources, attribution,
  outline/hatch style for overlapping territories) instead of being merged
  into `cultural`
* Shared feature schema: `kind`, `source`, `group: { scheme, value }`,
  `validFrom`/`validTo` so any division can follow the scrubber
* Nation selectors as objects with `exclude` (e.g. Béarn) and hand-drawn
  polygons; per-division build modules under `scripts/divisions/`
* PMTiles on R2 (range requests) for large layers; needs tippecanoe

Other ideas:

* Link previews: canonical URL, Open Graph tags and a share image
* Shareable views: year, layers and camera position in the URL
* Equal Earth / Airocean poster export (d3-geo; MapLibre can't)
* Historical labels still repeat per polygon part
* Self-host the AWS terrain tiles on R2
