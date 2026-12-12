<script setup lang="ts">
import type { FeatureCollection } from 'geojson';
import type {
  GeoJSONSource,
  MapGeoJSONFeature,
  MapLayerMouseEvent,
  MapMouseEvent,
} from 'maplibre-gl';

import type {
  CulturalProperties,
  HistoricalProperties,
  InspectorEntry,
  LayerKey,
} from '#shared/types/geo';

import * as maplibregl from 'maplibre-gl';
// MapLibre 6 loads its web worker from a sibling file; bundlers don't emit it
// on their own, so ship it as an asset and point MapLibre at it.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

import {
  createBaseStyle,
  LAYER_IDS,
  OPACITY_PAINT,
  QUERY_LAYERS,
} from '~/utils/map-style';

const props = defineProps<{
  /** Snapshot years available under /data/historical/, ascending. */
  years: number[]
}>();

const { inspection, layers, modernOpacity, projection, year } = useNationLayers();
const { historical, prefetchAround } = useGeoData();
const { register } = useGlobeSnapshot();

const container = useTemplateRef<HTMLDivElement>('map-root');
const loading = ref(true);
const failure = ref<string>();
let map: maplibregl.Map | undefined;
let hovered: number | string | undefined;
/**
 * Set once the style has loaded. Not `map.isStyleLoaded()`: that also waits
 * for every source (e.g. streaming terrain tiles), which silently dropped
 * layer toggles made while tiles were loading.
 */
let styleReady = false;

/** Effective opacity for a stratum, honouring visibility and auto-lens. */
function strength(key: LayerKey): number {
  if (key === 'modern') return modernOpacity.value;
  const state = layers.value[key];
  return state.visible ? state.opacity : 0;
}

function applyPaint() {
  if (!map || !styleReady) return;
  for (const [key, ids] of Object.entries(LAYER_IDS) as [LayerKey, readonly string[]][]) {
    const value = strength(key);
    for (const id of ids) {
      map.setLayoutProperty(id, 'visibility', value > 0 ? 'visible' : 'none');
      const paint = OPACITY_PAINT[id];
      if (!paint) continue;
      const [property, base] = paint;
      const scaled = Math.min(1, value * base);
      if (id === 'cultural-fill') {
        map.setPaintProperty(id, property, [
          'case',
          ['boolean', ['feature-state', 'hover'], false],
          Math.min(1, scaled + 0.25),
          scaled,
        ]);
      } else {
        map.setPaintProperty(id, property, scaled);
      }
    }
  }
}

function reportFailure(error: unknown) {
  failure.value = error instanceof Error ? error.message : String(error);
  loading.value = false;
}

async function loadYear(target: number) {
  const { years } = props;
  const snapshot = years.includes(target) ?
    target :
    years.findLast((candidate) => candidate <= target) ?? years[0];
  if (snapshot === undefined) return;
  const collection = await historical(snapshot);
  // The map may have unmounted, or a newer year been requested, meanwhile.
  if (!map || year.value !== target) return;
  (map.getSource('historical') as GeoJSONSource | undefined)?.setData(collection);
  prefetchAround(years, snapshot);
}

function describe(feature: MapGeoJSONFeature, key: LayerKey): InspectorEntry {
  const p = feature.properties;
  switch (key) {
    case 'physical':
      return { detail: [p.subregion, p.region].filter(Boolean).join(' · '), layer: key, subtitle: p.kind, title: p.name };
    case 'cultural': {
      const c = p as CulturalProperties;
      const source = c.source === 'admin-proxy' ? 'Approximate — assembled from administrative units' : c.familyLabel;
      return {
        detail: [c.note, source].filter(Boolean).join(' — '),
        layer: key,
        subtitle: [c.endonym && c.endonym !== c.name ? c.endonym : '', c.source === 'admin-proxy' ? c.familyLabel : ''].filter(Boolean).join(' · '),
        swatch: c.colorHint || `hsl(${c.hue}, 62%, 48%)`,
        title: c.name,
      };
    }
    case 'historical': {
      const h = p as HistoricalProperties;
      const parent = h.suzerain && h.suzerain !== h.name ? `under ${h.suzerain}` : '';
      return { layer: key, subtitle: parent, swatch: `hsl(${h.hue}, 55%, 55%)`, title: h.name };
    }
    case 'modern':
      return { detail: p.sovereign && p.sovereign !== p.name ? `Sovereign: ${p.sovereign}` : '', layer: key, title: p.name };
  }
}

function inspect(event: MapMouseEvent) {
  if (!map) return;
  const features = map.queryRenderedFeatures(event.point, { layers: Object.keys(QUERY_LAYERS) });
  const entries: InspectorEntry[] = [];
  const seen = new Set<string>();
  for (const feature of features) {
    const key = QUERY_LAYERS[feature.layer.id as keyof typeof QUERY_LAYERS];
    const entry = describe(feature, key);
    const identity = `${key}:${entry.title}`;
    if (!entry.title || seen.has(identity)) continue;
    seen.add(identity);
    entries.push(entry);
  }
  const order: LayerKey[] = ['physical', 'cultural', 'historical', 'modern'];
  entries.sort((a, b) => order.indexOf(a.layer) - order.indexOf(b.layer));
  inspection.value = { entries, lngLat: [event.lngLat.lng, event.lngLat.lat], year: year.value };
}

function setHover(id: number | string | undefined) {
  if (!map || id === hovered) return;
  if (hovered !== undefined) map.setFeatureState({ id: hovered, source: 'cultural' }, { hover: false });
  hovered = id;
  if (hovered !== undefined) map.setFeatureState({ id: hovered, source: 'cultural' }, { hover: true });
}

onMounted(async () => {
  if (!container.value) return;
  try {
    maplibregl.setWorkerUrl(workerUrl);
    map = new maplibregl.Map({
      attributionControl: {
        compact: true,
        customAttribution: [
          '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
          '<a href="https://github.com/aourednik/historical-basemaps">historical-basemaps</a> (GPL-3.0)',
        ],
      },
      center: [10, 30],
      container: container.value,
      maxPitch: 70,
      style: createBaseStyle(),
      zoom: 1.6,
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

    map.on('load', async () => {
      if (!map) return;
      styleReady = true;
      // Start the compact attribution collapsed (the ⓘ button still opens it).
      map.getContainer().querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');
      applyPaint();
      map.setProjection({ type: projection.value });
      try {
        const [cultural] = await Promise.all([
          $fetch<FeatureCollection>('/data/cultural.geojson', { responseType: 'json' }),
          loadYear(year.value),
        ]);
        (map?.getSource('cultural') as GeoJSONSource | undefined)?.setData(cultural);
        loading.value = false;
      } catch (error) {
        reportFailure(error);
      }
    });

    register(map);
    map.on('click', inspect);
    map.on('mousemove', 'cultural-fill', (event: MapLayerMouseEvent) => {
      setHover(event.features?.[0]?.id);
    });
    map.on('mouseleave', 'cultural-fill', () => setHover(undefined));
    map.on('mouseenter', 'cultural-fill', () => {
      if (map) map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'cultural-fill', () => {
      if (map) map.getCanvas().style.cursor = '';
    });
    map.on('error', (event) => console.warn('[globe]', event.error.message));
  } catch (error) {
    reportFailure(error);
  }
});

watch([layers, modernOpacity], applyPaint, { deep: true });
watch(year, (value) => {
  loadYear(value).catch((error: unknown) => {
    console.warn('[globe] could not load snapshot', value, error);
  });
});
watch(projection, (value) => map?.setProjection({ type: value }));

onBeforeUnmount(() => {
  register(undefined);
  styleReady = false;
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
