<script setup lang="ts">
import type {
  GeoJSONSource,
  MapLayerMouseEvent,
  MapMouseEvent,
} from 'maplibre-gl';

import type { InspectorEntry } from '~/divisions';

import * as maplibregl from 'maplibre-gl';
// MapLibre 6 loads its web worker from a sibling file; bundlers don't emit it
// on their own, so ship it as an asset and point MapLibre at it.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

import {
  DIVISION_BY_KEY,
  DIVISIONS,
  isSnapshot,
  isStaticData,
  pickSnapshot,
} from '~/divisions';
import { createStyle } from '~/utils/map-style';

const { inspection, projection, strengths, year } = useNationLayers();
const { register } = useGlobeSnapshot();
const dataUrl = useDataUrl();

const container = useTemplateRef<HTMLDivElement>('map-root');
const loading = ref(true);
const failure = ref<string>();
let map: maplibregl.Map | undefined;
/** Hovered feature id per source. */
const hovered = new Map<string, number | string>();
/**
 * Set once the style has loaded. Not `map.isStyleLoaded()`: that also waits
 * for every source (e.g. streaming terrain tiles), which silently dropped
 * layer toggles made while tiles were loading.
 */
let styleReady = false;

/** Inspector layer → division. */
const QUERY_LAYERS = new Map(DIVISIONS.flatMap((division) =>
  division.queryLayer ? [[division.queryLayer, division.key] as const] : [],
));
/** Division order, for stacking inspector cards bottom to top. */
const ORDER = DIVISIONS.map((division) => division.key);
/** Data-store sources: the loading indicator waits for these. */
const DATA_SOURCES = DIVISIONS.flatMap((division) =>
  Object.entries(division.sources)
    .filter(([, source]) => isSnapshot(source) || isStaticData(source))
    .map(([id]) => id),
);
const ATTRIBUTION = [...new Set(DIVISIONS.flatMap((division) => division.attribution ?? []))];

function applyPaint() {
  if (!map || !styleReady) return;
  for (const division of DIVISIONS) {
    const value = strengths.value[division.key];
    for (const { opacity, spec } of division.layers) {
      map.setLayoutProperty(spec.id, 'visibility', value > 0 ? 'visible' : 'none');
      if (!opacity) continue;
      const scaled = Math.min(1, value * opacity.base);
      map.setPaintProperty(spec.id, opacity.property, opacity.hover ?
        ['case', ['boolean', ['feature-state', 'hover'], false], Math.min(1, scaled + opacity.hover), scaled] :
        scaled);
    }
  }
}

function reportFailure(error: unknown) {
  failure.value = error instanceof Error ? error.message : String(error);
  loading.value = false;
}

/** Resolve once every source in `ids` has loaded; reject on a source error. */
function whenSourcesLoaded(target: maplibregl.Map, ids: readonly string[]) {
  return new Promise<void>((resolve, reject) => {
    const done = () => {
      target.off('sourcedata', check);
      target.off('error', fail);
    };
    const check = () => {
      if (!ids.every((id) => target.isSourceLoaded(id))) return;
      done();
      resolve();
    };
    const fail = (event: maplibregl.ErrorEvent & { sourceId?: string }) => {
      if (!event.sourceId || !ids.includes(event.sourceId)) return;
      done();
      reject(event.error);
    };
    target.on('sourcedata', check);
    target.on('error', fail);
    check();
  });
}

/** Warm the HTTP cache with a file MapLibre will fetch later. */
const prefetched = new Set<string>();
function prefetch(url: string) {
  if (prefetched.has(url)) return;
  prefetched.add(url);
  fetch(url).catch(() => prefetched.delete(url));
}

/** Snapshot year each snapshot source currently shows. */
const shown = new Map<string, number>();

/** Point every snapshot source at `target`'s snapshot; prefetch neighbours. */
function showYear(target: number) {
  if (!map || !styleReady) return;
  for (const division of DIVISIONS) {
    for (const [id, source] of Object.entries(division.sources)) {
      if (!isSnapshot(source)) continue;
      const snapshot = pickSnapshot(source.years, target);
      if (snapshot === undefined) continue;
      if (shown.get(id) !== snapshot) {
        (map.getSource(id) as GeoJSONSource | undefined)?.setData(dataUrl(source.path(snapshot)));
        shown.set(id, snapshot);
      }
      const index = source.years.indexOf(snapshot);
      for (const neighbour of [source.years[index - 1], source.years[index + 1]]) {
        if (neighbour !== undefined) prefetch(dataUrl(source.path(neighbour)));
      }
    }
  }
}

function inspect(event: MapMouseEvent) {
  if (!map) return;
  const features = map.queryRenderedFeatures(event.point, { layers: [...QUERY_LAYERS.keys()] });
  const entries: InspectorEntry[] = [];
  const seen = new Set<string>();
  for (const feature of features) {
    const key = QUERY_LAYERS.get(feature.layer.id);
    const card = key && DIVISION_BY_KEY[key].describe?.(feature.properties);
    if (!key || !card?.title) continue;
    const identity = `${key}:${feature.id ?? card.title}`;
    if (seen.has(identity)) continue;
    seen.add(identity);
    entries.push({ card, division: key, identity });
  }
  entries.sort((a, b) => ORDER.indexOf(a.division) - ORDER.indexOf(b.division));
  inspection.value = { entries, lngLat: [event.lngLat.lng, event.lngLat.lat], year: year.value };
}

function setHover(source: string, id: number | string | undefined) {
  if (!map || hovered.get(source) === id) return;
  const previous = hovered.get(source);
  if (previous !== undefined) map.setFeatureState({ id: previous, source }, { hover: false });
  if (id === undefined) {
    hovered.delete(source);
    return;
  }
  hovered.set(source, id);
  map.setFeatureState({ id, source }, { hover: true });
}

function wireHover(target: maplibregl.Map, layerId: string) {
  const spec = DIVISIONS.flatMap((division) => division.layers).find((layer) => layer.spec.id === layerId)?.spec;
  if (!spec || !('source' in spec) || typeof spec.source !== 'string') return;
  const { source } = spec;
  target.on('mousemove', layerId, (event: MapLayerMouseEvent) => setHover(source, event.features?.[0]?.id));
  target.on('mouseenter', layerId, () => {
    target.getCanvas().style.cursor = 'pointer';
  });
  target.on('mouseleave', layerId, () => {
    setHover(source, undefined);
    target.getCanvas().style.cursor = '';
  });
}

onMounted(() => {
  if (!container.value) return;
  try {
    maplibregl.setWorkerUrl(workerUrl);
    // The style starts on the current year's snapshots.
    for (const division of DIVISIONS) {
      for (const [id, source] of Object.entries(division.sources)) {
        const snapshot = isSnapshot(source) ? pickSnapshot(source.years, year.value) : undefined;
        if (snapshot !== undefined) shown.set(id, snapshot);
      }
    }
    const created = new maplibregl.Map({
      attributionControl: { compact: true, customAttribution: ATTRIBUTION },
      center: [10, 30],
      container: container.value,
      maxPitch: 70,
      style: createStyle(dataUrl, year.value),
      zoom: 1.6,
    });
    map = created;
    created.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    created.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    created.on('load', () => {
      styleReady = true;
      // Start the compact attribution collapsed (the ⓘ button still opens it).
      created.getContainer().querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');
      applyPaint();
      created.setProjection({ type: projection.value });
      // Catch up with any year change made while the style was loading.
      showYear(year.value);
    });
    whenSourcesLoaded(created, DATA_SOURCES).then(() => {
      loading.value = false;
    }, reportFailure);

    register(created);
    created.on('click', inspect);
    for (const division of DIVISIONS) {
      if (division.hoverLayer) wireHover(created, division.hoverLayer);
    }
    created.on('error', (event) => console.warn('[globe]', event.error.message));
  } catch (error) {
    reportFailure(error);
  }
});

watch(strengths, applyPaint, { deep: true });
watch(year, showYear);
watch(projection, (value) => map?.setProjection({ type: value }));

onBeforeUnmount(() => {
  register(undefined);
  styleReady = false;
  shown.clear();
  map?.remove();
  map = undefined;
});
</script>

<template>
  <div class="globe">
    <div
      ref="map-root"
      class="globe__map"
    />
    <div
      v-if="failure"
      class="globe__status globe__status--error"
      role="alert"
    >
      The globe could not load: {{ failure }}
    </div>
    <div
      v-else-if="loading"
      class="globe__status"
    >
      Loading the world…
    </div>
  </div>
</template>

<style scoped>
.globe {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 45%, #13243a 0%, #05070d 70%);
}

.globe__map {
  position: absolute;
  inset: 0;
}

.globe__status {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  padding: 0.6rem 1rem;
  border-radius: 999px;
  background: rgb(11 18 32 / 80%);
  color: var(--fg);
  font-size: 0.9rem;
  pointer-events: none;
}

.globe__status--error {
  color: #ffb4a8;
}
</style>
