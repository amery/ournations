# CLAUDE.md — Our Nations

3D globe of cultural, linguistic and Indigenous nations. Live at
<https://ournations.earth> (Cloudflare Workers; `ournations.eu` redirects
there). Repo: `amery/ournations`, branch `main`. Pushing to `main`
deploys production via Workers Builds; other branches get preview URLs at
`<version>-ournations.apptly.workers.dev`. The cloud session can't reach
`ournations.earth` itself, only `data.ournations.earth`.

The data lives in its own repository, `amery/ournations-data` (sources,
curation, rows, publishing; see its CLAUDE.md). It publishes to R2 at
`data.ournations.earth`; the app reads `release.json` there and nothing
else. `data/` here is that repository as a git submodule, for working on
both together; the app never reads it, and normal clones and Workers
Builds don't fetch it (`update = none`). To fetch it:
`git submodule update --init --checkout data`.

## Editorial principles

* The site is about nations and peoples. State borders are only a
  reference, and **UN definitions supersede any government's**: record the
  UN position in ournations-data's `curation/un-positions.mjs`, citing its
  source.
* Every claim names its source. Divisions declare `credits` (name, licence,
  URL); inspector cards add `source` for what a specific claim rests on (a
  UN resolution, a snapshot year, a correction). Fix upstream errors in a
  committed table with the reason, never silently.
* Write British English and plain words in the interface, docs, comments
  and commit messages (licence, colour, recognise; no jargon).

## Stack

Nuxt 4 (`app/` dir), Vue 3 `<script setup lang="ts">`, strict TypeScript,
MapLibre GL 6 (globe, and Equal Earth added with its experimental
`addProjection`), Nitro preset `cloudflare_module`,
Wrangler 4.

## Commands

```sh
npm run dev           # nuxt dev
npm run lint          # eslint . (must pass)
npm run typecheck     # nuxt typecheck (must pass)
npm run build         # nuxt build
npm run cf:preview    # wrangler dev (runs build first via build.command)
npm run deploy        # wrangler deploy (runs build first)
npm run glyphs        # label glyphs → public/fonts/ (committed)
```

To try data that isn't the current release: `NUXT_PUBLIC_DATA_BASE` set to
`https://data.ournations.earth/v/<hash>` (from ournations-data's
`npm run publish:r2`), or to `/data` with `public/data` linked to the
submodule's build (`ln -s ../data/dist public/data` after `npm run build`
in `data/`).

Run lint + typecheck + build before every commit.

## Pull requests and commits

* Work on a branch and open a pull request into `main`; the owner merges
  it with a merge commit. Don't push to `main` directly. Each branch gets
  a Preview (`<branch>-ournations.apptly.workers.dev`): test it and link it
  in the pull request.
* Every commit must build and deploy on its own (lint + typecheck + build).
  Workers Builds builds only the newest commit of each push (production
  for `main`, a Preview per branch), so check the others locally.
  Fold fixes into the commit they fix; rewrite the branch (force-push with
  a lease) if a commit turns out broken, as long as it isn't merged.
* Commit messages end with the `Co-Authored-By` line only: no
  `Claude-Session:` trailer or other session links.
* Check a pushed commit's build:
  `gh api repos/amery/ournations/commits/<sha>/check-runs`.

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
  types.ts                   DivisionDefinition, defineDivision, DataFile
app/components/
  globe-canvas.vue           MapLibre map, inside <ClientOnly> in app.vue
  layer-control.vue          toggles, opacity, auto-lens
  share-dialog.vue           link to the view, PNG downloads
  time-scrubber.vue          timeline stops, playback
  nation-inspector.vue       stacked click readout
app/composables/
  use-nation-layers.ts       useState: layers, year, autoLens, projection
  use-shared-view.ts         camera, link to the view, address bar
  use-data-release.ts        current release from R2: base URL, timeline
  use-globe-snapshot.ts      PNG export of the globe view
  use-flat-poster.ts         Equal Earth poster of the whole world
app/utils/map-style.ts       createStyle(), date filter, opacity
app/utils/maplibre-setup.ts  worker, Equal Earth, pattern images
app/utils/equal-earth.mjs    Equal Earth for MapLibre (page and workers)
app/utils/world-map.ts       the whole world drawn off screen, for the poster
app/utils/map-events.ts      whenSourcesLoaded
app/utils/map-buttons.ts     buttons on the map: projection, share
app/utils/shared-view.ts     the view to and from a link's query
app/utils/timeline.ts        BERLIN_CONFERENCE, DEFAULT_YEAR, eraOf
shared/types/geo.ts          row schemas (#shared/types/geo)
data/                        ournations-data (submodule, development only)
scripts/fetch-glyphs.mjs     label glyphs
public/fonts                 generated; committed (same-origin glyphs)
```

## Divisions

Adding a kind of division = one file in `app/divisions/` + one entry in
`DIVISIONS` (array order = bottom to top; object-key order is meaningless
because perfectionist sorts keys), plus `scripts/divisions/<key>.mjs` in
ournations-data for its rows. Nothing else should name a division: the style, panel,
inspector, hover and scrubber iterate the registry. Put derived values
(colours, labels) in the data build, not the client.

* Rows: every row has a unique `id` (promoted to the feature id); time
  slices share an `entity` and carry `from` (inclusive) / `to` (exclusive)
  years, either open. One entity may have several simultaneous rows
  (multi-part polities); the inspector shows one card per entity.
* A source `{ dated: true, path }` follows the scrubber: `createStyle` and
  `applyYear` add `dateFilter(year)` to its layers (`setFilter`, no
  refetch). Scrubber stops = union of dated divisions' `timeline` in the
  release's manifest (`timelineOf`).
* Layer flags: `query` (inspector), `hover` (feature-state highlight),
  `opacity` (paint property driven by strength; keep it out of
  `spec.paint`).
* One served file per division; tell parts apart with a `part` property
  (`physical`: region/river; `cultural`: label points; `modern`:
  state/disputed overlay) and layer filters.
* `images` on a division: pattern images (e.g. `hatch()` for
  `fill-pattern`) drawn on demand. `describe` may set a card `heading`
  and `source`; `credits` are required.

## Data

* `app.vue` loads the release once per page (`callOnce`, on the server
  when rendering): `release.json` from `dataOrigin` gives the hash, the
  data commit and the manifest; files come from `v/<hash>/` (immutable).
  `release.json` is cached for a minute, so new data shows within minutes
  of ournations-data publishing, with no app deploy.
* If the release can't load, the globe says so instead of drawing.
* Shapes of the served files: `shared/types/geo.ts`. Change them together
  with ournations-data.

## Gotchas (learned the hard way)

* **SSR must not `$fetch('/data/…')`** on Workers: static assets are
  served by the ASSETS binding, not Nitro, so the internal request recurses
  into the renderer (OOM). `loadDataRelease` uses `fetch` with an absolute
  URL; a relative `NUXT_PUBLIC_DATA_BASE` is for local development only.
* GeoJSON sources are URLs fetched by MapLibre's worker.
* **MapLibre worker**: import `maplibre-gl/dist/maplibre-gl-worker.mjs?url`
  and call `setWorkerUrl` — Vite does not emit it otherwise.
* **Don't use `.client.vue`** for the map: `onMounted` fires before the
  real template exists. Use a plain component inside `<ClientOnly>`.
* **Don't gate paint updates on `map.isStyleLoaded()`** — it is false while
  any source loads; use the component's own `styleReady` flag.
* Zoom expressions inside `filter` are evaluated at integer zooms.
* **Flat view = Equal Earth** through MapLibre's experimental
  `addProjection` (6.15+; the API may change in a minor release):
  * The projection is fixed when a map is made (GeoJSON is tiled for it in
    the workers), so Globe / Flat builds a new map in the same place.
  * The workers need the same maths: `equal-earth.mjs` has no imports and
    is loaded into them by URL (`importScriptInWorkers`), where it calls
    `setProjectionHandler`. `prewarm()` keeps the workers between maps;
    replacements would start tiling before the script had loaded again.
  * Tiles from servers (the terrain) are cut for the globe and aren't
    reprojected: `isTiledLayer` hides them on the flat map.
  * The flat map's background fills the whole tile square, so the ocean is
    a polygon of the world (`sphere()` in map-style.ts).
* **The poster** is a second MapLibre map, out of sight, in Equal Earth:
  zoom `log2(width / 512)` makes the world exactly as wide as the map
  (the tile square is the world's width). `preserveDrawingBuffer` keeps
  the picture to copy; `maxCanvasSize` is raised from 4096, which would
  lower the resolution.
* **The link** (`shared-view.ts`): `year`, `view` (`globe` or
  `equal-earth`), `map=zoom/lat/lng[/bearing/pitch]`,
  `layers=key:percent,…` (divisions not listed are hidden), `lens=auto`.
  * Missing or malformed parts keep their defaults, so a link may set only
    some (`?map=3.1/49/14` opens on Europe). Links the app writes name every
    setting, so they still show the same map when the defaults change.
  * The state starts from the link on the server (the `useState`
    initialisers read `useRequestURL()`), so the first render matches.
  * The address bar follows the view with `history.replaceState` once the
    view changes, not on load.
* MapLibre 6 has no `styleimagemissing` event: images on demand go through
  `map.setMissingStyleImageResolver`.
* Wrangler `build.command` runs `npm run build` before deploy/dev. A running
  `wrangler dev` rebuilds on change and holds Nuxt's build lock — stop it
  before running `nuxt build` manually.
* ESLint 10 resolves configs per directory: `.nuxt/**` must stay ignored.
* Workers Builds deploys non-production branches with `npx wrangler
  preview` (Previews, open beta; one per branch, named after it). It fails
  instantly unless `wrangler.jsonc` has a `previews` block (empty is fine).
  Build status per commit: `gh api repos/amery/ournations/commits/<sha>/check-runs`.

## Testing locally (cloud container)

Headless Chromium needs `--enable-unsafe-swiftshader --use-angle=swiftshader
--ignore-gpu-blocklist`; route through `HTTPS_PROXY` (bypass 127.0.0.1) for
terrain tiles. Wait for `.globe__status` to detach before screenshots.

## Open ideas

Next refactor phases (agreed direction):

* GREG as its own division (in ournations-data), rows marked
  `recorded: 1964` (Atlas Narodov Mira); shapefile from icr.ethz.ch, which
  this session's network can't reach (upload or allow the host)
* Native Land as its own division (needs `NATIVE_LAND_API_KEY`); the old
  merge into `cultural` was removed
* Cultural eras: `eras: [{ from, to, select }]` per nation → dated rows
  (`entity` = nation, `id` = `nation@from`); selectors with `exclude`
  (e.g. Béarn) and hand-drawn polygons
* States layer with real dated borders (CShapes 2.0, 1886–2019; check the
  licence) beside today's ghosted borders
* Continuous scrubber (any year, ticks at change years); the link would
  then keep any year, not only a stop
* PMTiles on R2 (range requests) for large layers; needs tippecanoe. Same
  rows and date filter.
* Terrain that shows natural borders more clearly. Try, in order:
  1. hillshade above the cultural and historical fills, so relief shades
     through the colours;
  2. stronger hillshade exaggeration and shadow contrast; multidirectional
     shading if our MapLibre supports it;
  3. optional 3D terrain (`map.setTerrain()` on the AWS elevation tiles) as
     a toggle, checking the GPU cost;
  4. an elevation colour ramp (`color-relief`, if our MapLibre has it);
  5. natural borders as lines: more prominent rivers (Natural Earth 10m,
     weighted by size), HydroBASINS watersheds (check the licence), contours
     in the browser (`maplibre-contour`), stronger outlines on the
     mountain-range polygons.

Other ideas:

* Link previews: canonical URL, Open Graph tags and a share image
* The link could also name the place shown in the inspector
* Dymaxion poster (Fuller's Airocean projection; interrupted:
  `addProjection` takes one continuous projection, so it needs another
  renderer, e.g. d3-geo-polygon)
* Flat view and poster: hillshade (a shaded-relief raster cut in Equal
  Earth, as tiles in its grid)
* Historical labels still repeat per polygon part
* Self-host the AWS terrain tiles on R2
