# Our Nations

An interactive 3D globe that centres **cultural, linguistic and Indigenous
nations** rather than modern nation-states. Physical geography grounds the
map, historical polities drift with a timeline scrubber, and modern state
borders are a removable, ghosted overlay — the "imperial lens".

Live at <https://ournations.earth> (`ournations.eu` redirects there).

## Sources

The map's sources, present and planned, and what each feeds:

* [x] [ournations-data](https://github.com/amery/ournations-data), our data
  repository: it builds the map's data from the sources it pins, and
  publishes it at `data.ournations.earth`
  * [x] [our curation][curation]
    * [x] the cultural nations
    * [x] UN positions on disputed areas
    * [x] corrections to historical-basemaps
* [x] [Natural Earth](https://www.naturalearthdata.com/)
  * [x] land: the land mask and the coastline
  * [x] rivers and named physical regions
  * [x] Admin 0 and 1: the cultural nations' shapes
  * [x] Admin 0 and disputed areas: modern state borders, and the shapes
    of the West Bank and Gaza for corrections to historical polities
* [x] [Mapzen/AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)
  * [x] hillshade
* [x] [historical-basemaps](https://github.com/aourednik/historical-basemaps)
  * [x] historical polities: 18 snapshots, 1500–2010
* [ ] [GREG](https://icr.ethz.ch/data/greg/)
  * [ ] its own division (in ournations-data), rows marked
    `recorded: 1964` (Atlas Narodov Mira)
* [ ] [Native Land](https://native-land.ca/)
  * [ ] its own division
* [ ] [CShapes 2.0](https://icr.ethz.ch/data/cshapes/) (1886–2019; check the
  licence)
  * [ ] a states layer with real dated borders beside today's ghosted
    borders
* [ ] [HydroBASINS](https://www.hydrosheds.org/products/hydrobasins) (check
  the licence)
  * [ ] watersheds as natural borders

[curation]: https://github.com/amery/ournations-data/tree/main/curation

## Layer stack (bottom → top)

| # | Layer | Treatment |
| - | ----- | --------- |
| 1 | Physical Earth & relief | Land mask, hillshade, rivers, named physical regions |
| 2 | Cultural & Indigenous homelands | Soft 45 % colour washes by language family, blurred borders, zoom-gated labels |
| 3 | Historical polities | Tinted by suzerain so empires read as one colour; time slices from snapshots, plus documented corrections |
| 4 | Modern state borders | A reference, drawn as the UN defines them: dashed wireframe at 40 % opacity; disputed areas (e.g. occupied Crimea) hatched, with the UN position and its source; optional auto-lens fades it in 1815 → 1884 |

All cultural and historical polygons are cut to the Natural Earth
coastline when the data is built, so coarse historical coastlines never
spill into the ocean.

## Features

* Independent visibility toggle and opacity slider per layer
* Time-drift scrubber with playback and era labels; dated divisions are
  filtered by year in place, with no download per step
* Auto imperial lens (modern borders fade in towards the Berlin Conference)
* Click anywhere: a stacked readout of physical region → cultural nation →
  historical polity (at the selected year) → modern state
* Every inspector card names its source: the division's data and licence,
  plus what the claim rests on (a UN resolution, a snapshot year, a correction)
* Hover highlight on cultural nations
* Globe or flat map (Equal Earth), from buttons on the map
* Share and download: a link that opens the same view (year, layers,
  projection and place; the address bar follows the view), a PNG of the
  view at twice the screen's resolution, or a whole-world Equal Earth
  poster

## Borders are a reference

The site is about peoples; state borders are only a reference, and UN
definitions supersede any government's. Natural Earth draws borders as
controlled on the ground, so ournations-data records the UN position on
each disputed area where it differs (Crimea in Ukraine, Golan in Syria,
Western Sahara in no state…), citing the resolution it rests on. Other
claims Natural Earth notes keep its state and are hatched with its note.

## Cultural layer: what it is and isn't

The cultural layer is a curated set of 137 nations
assembled from real Natural Earth Admin 0 and 1 geometry
(`curation/cultural-nations.mjs` in ournations-data) across 23 language
families: from Breizh, Kernow, Euskal Herria and Sápmi to Circassia, Sakha,
Shan, Bangsamoro, Darfur, Kongo, Guna Yala and Wallmapu. These are
administrative stand-ins; each entry carries a note on what the
approximation gets wrong, and the inspector labels them as approximate.

## Roadmap

* [x] Core globe & layer stack
* [x] Time-drift engine
* [x] Multi-layer inspector & zoom typography
* [x] Globe or flat map (Equal Earth)
* [x] Share links; PNG of the view and an Equal Earth poster
* [ ] Dymaxion poster (Fuller's Airocean projection). It is interrupted, and
  MapLibre's `addProjection` takes one continuous projection, so it needs
  another renderer (e.g. d3-geo-polygon).
* [ ] Cultural eras: `eras: [{ from, to, select }]` per nation → dated rows
  (`entity` = nation, `id` = `nation@from`); selectors with `exclude`
  (e.g. Béarn) and hand-drawn polygons
* [ ] Continuous scrubber (any year, ticks at change years); links then
  keep any year, not only a stop
* [ ] PMTiles on R2 (range requests) for large layers; needs tippecanoe.
  Same rows and date filter.
* [ ] Terrain that shows natural borders more clearly. Try, in order:
  * [ ] hillshade above the cultural and historical fills, so relief shades
    through the colours
  * [ ] stronger hillshade exaggeration and shadow contrast; multidirectional
    shading if our MapLibre supports it
  * [ ] optional 3D terrain (`map.setTerrain()` on the AWS elevation tiles),
    checking the GPU cost
  * [ ] an elevation colour ramp (`color-relief`, if our MapLibre has it)
  * [ ] natural borders as lines: more prominent rivers (Natural Earth 10m,
    weighted by size), HydroBASINS watersheds, contours in the browser
    (`maplibre-contour`), stronger outlines on the mountain-range polygons
* [ ] Hillshade on the flat map and the poster (a shaded-relief raster cut
  in Equal Earth, as tiles in its grid)
* [ ] Self-host the AWS terrain tiles on R2
* [ ] Light and dark mode: swap the colour variables in `main.css`, and drop
  the filter on MapLibre's icons for the light theme
* [ ] Link previews: canonical URL, Open Graph tags and a share image
* [ ] Links that also name the place shown in the inspector
* [ ] The poster's footer carries the link to its view

## Licences

* Data — by directory, see ournations-data's
  [`LICENSE.md`](https://github.com/amery/ournations-data/blob/main/LICENSE.md):
  Natural Earth public domain; historical-basemaps GPL-3.0 (the historical
  rows too); our curation and the other rows CC BY-SA 4.0
* Terrain tiles — Mapzen/AWS Terrain Tiles (see their attribution terms)
* Noto Sans glyphs — SIL OFL, via protomaps/basemaps-assets

## Data

[ournations-data](https://github.com/amery/ournations-data) holds the
upstream sources (unchanged, pinned, with their licences), our own
curation (the nations, the UN positions, corrections to upstream errors),
the dataset built from them, and the publishing. It publishes to a public
R2 bucket at `data.ournations.earth`, and the app reads it from there:
`release.json` names the current release, whose files live under
`v/<hash>/` and never change. New data reaches the site within minutes of
being published, without an app deploy.

A row is one thing over one span of time:

```json
{"type":"Feature","properties":{"id":"france@1815","entity":"france","from":1815,"to":1880,…},"geometry":{…}}
```

`id` is unique within the division; `entity` groups the time slices of one
thing; `from` is the first year the row is valid and `to` the first year it
no longer is (either may be absent: open-ended).

### Trying other data

`NUXT_PUBLIC_DATA_BASE` pins a release instead of the current one:
`https://data.ournations.earth/v/<hash>`
([ournations-data](https://github.com/amery/ournations-data)'s
`pnpm publish:r2` prints it), or `/data` for files in `public/data/`, for
local development. `data/` is ournations-data as a git submodule, for
working on both together; the app doesn't read it.
`git submodule update --init --recursive --checkout data` fetches it with
its sources, about 4.7 GB checked out.

## Development

Built with Nuxt 4, Vue 3 (`<script setup lang="ts">`), TypeScript (strict) and
MapLibre GL: its native globe projection, and Equal Earth for the flat map
through its experimental `addProjection`. Deployed to Cloudflare Workers.

```sh
pnpm install
pnpm dev              # http://localhost:3000
pnpm lint             # @poupe/eslint-config via @nuxt/eslint, with fixes
pnpm lint:check       # reports without fixing
pnpm typecheck
pnpm precommit        # lint, typecheck, then build
pnpm glyphs           # label glyphs → public/fonts/ (committed)
pnpm clean            # remove .nuxt, .output, .wrangler and node_modules
```

`packageManager` in `package.json` pins the pnpm version, and pnpm
switches to it when started with another. Node 24 and earlier include
corepack: `corepack enable` puts `pnpm` on your path.

ournations-data's commands run with pnpm too: see
[its README](https://github.com/amery/ournations-data#commands).

## Divisions

Each kind of division (physical regions, cultural nations, historical
polities, modern states…) is one file in `app/divisions/`, registered in
`app/divisions/index.ts`. A definition holds its sources, MapLibre layers,
opacity mapping, default state, panel label, inspector card and optional
hover, attribution and time behaviour; the style, layer panel, inspector and
time scrubber are all derived from the registry. A source marked `dated`
follows the time scrubber: its layers show only rows valid at the year.

## Deploy (Cloudflare Workers)

Nitro preset `cloudflare_module`; configuration in `wrangler.jsonc`.

```sh
pnpm cf:preview       # wrangler dev: builds, then runs in workerd locally
pnpm cf:deploy        # wrangler deploy: builds, then publishes
```

`wrangler.jsonc` declares `build.command`, so `wrangler deploy` runs the
Nuxt build first. With Workers Builds the build-command field can stay
empty; the deploy command is `npx wrangler deploy` (non-production
branches: `npx wrangler preview`). Previews are named after the branch
and served at `<branch>-ournations.apptly.workers.dev`.
