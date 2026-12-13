<script setup lang="ts">
import type { MapLayerMouseEvent, MapMouseEvent } from 'maplibre-gl';

import type { DivisionKey, InspectorEntry } from '~/divisions';

import * as maplibregl from 'maplibre-gl';

import type { Projection } from '~/composables/use-nation-layers';
import type { Camera } from '~/utils/shared-view';

import { DIVISION_BY_KEY, DIVISIONS, isDataFile } from '~/divisions';
import { ICONS, MapButtons } from '~/utils/map-buttons';
import { whenSourcesLoaded } from '~/utils/map-events';
import {
  createStyle,
  isDatedLayer,
  isLayerShown,
  layerFilter,
  opacityValue,
} from '~/utils/map-style';
import { drawImagesOnDemand, PROJECTIONS, setUpMapLibre } from '~/utils/maplibre-setup';

const { inspection, projection, strengths, year } = useNationLayers();
const sharing = useState('share-open', () => false);
const { register } = useGlobeSnapshot();
const { camera } = useSharedView();
const { dataUrl, failure: dataFailure, release } = useDataRelease();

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

const LAYERS = DIVISIONS.flatMap((division) => division.layers.map((layer) => ({ division, layer })));
/** Inspector layer → division. */
const QUERY_LAYERS = new Map<string, DivisionKey>(LAYERS.flatMap(({ division, layer }) =>
  layer.query ? [[layer.spec.id, division.key]] : [],
));
/** Layers that follow the time scrubber. */
const DATED_LAYERS = LAYERS.filter(({ division, layer }) => isDatedLayer(division, layer));
/** Division order, for stacking inspector cards bottom to top. */
const ORDER = DIVISIONS.map((division) => division.key);
/** Data-store sources: the loading indicator waits for these. */
const DATA_SOURCES = DIVISIONS.flatMap((division) =>
  Object.entries(division.sources).filter(([, source]) => isDataFile(source)).map(([id]) => id),
);
const ATTRIBUTION = [...new Set(DIVISIONS.flatMap((division) => division.credits.map(
  (credit) => `<a href="${credit.url}">${credit.name}</a> (${credit.licence})`,
)))];
function applyPaint() {
  if (!map || !styleReady) return;
  const globe = projection.value === 'globe';
  for (const { division, layer } of LAYERS) {
    const strength = strengths.value[division.key];
    const shown = isLayerShown(division, layer, strength, globe);
    map.setLayoutProperty(layer.spec.id, 'visibility', shown ? 'visible' : 'none');
    if (layer.opacity) map.setPaintProperty(layer.spec.id, layer.opacity.property, opacityValue(layer, strength));
  }
}

/** Show the rows of dated divisions that are valid at `target`. */
function applyYear(target: number) {
  if (!map || !styleReady) return;
  for (const { division, layer } of DATED_LAYERS) {
    map.setFilter(layer.spec.id, layerFilter(division, layer, target));
  }
}

function reportFailure(error: unknown) {
  failure.value = error instanceof Error ? error.message : String(error);
  loading.value = false;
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
    // Time slices and parts of one thing share an entity: one card for them.
    const identity = `${key}:${feature.properties.entity ?? feature.id ?? card.title}`;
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

function wireHover(target: maplibregl.Map, layerId: string, source: string) {
  target.on('mousemove', layerId, (event: MapLayerMouseEvent) => setHover(source, event.features?.[0]?.id));
  target.on('mouseenter', layerId, () => {
    target.getCanvas().style.cursor = 'pointer';
  });
  target.on('mouseleave', layerId, () => {
    setHover(source, undefined);
    target.getCanvas().style.cursor = '';
  });
}

/** Where `target` looks now. */
function cameraOf(target: maplibregl.Map): Camera {
  const { lat, lng } = target.getCenter();
  return { bearing: target.getBearing(), center: [lng, lat], pitch: target.getPitch(), zoom: target.getZoom() };
}

/**
 * Build the map in `projection`. MapLibre tiles GeoJSON for one projection
 * when the sources load, so a map can't change between the globe and Equal
 * Earth: switching builds a new one (see the `projection` watcher).
 */
function createMap(target: HTMLDivElement, chosen: Projection, view: Camera) {
  const created = new maplibregl.Map({
    attributionControl: { compact: true, customAttribution: ATTRIBUTION },
    bearing: view.bearing,
    center: view.center,
    container: target,
    maxPitch: 70,
    pitch: view.pitch,
    style: createStyle(dataUrl, year.value, strengths.value, PROJECTIONS[chosen]),
    zoom: view.zoom,
  });
  map = created;
  drawImagesOnDemand(created);
  // Bottom corners stack upwards: share above the views above the zoom.
  created.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  created.addControl(new MapButtons((['globe', 'equal-earth'] as const).map((choice) => ({
    icon: choice === 'globe' ? ICONS.globe : ICONS.flat,
    label: PROJECTION_LABELS[choice],
    onClick: () => {
      projection.value = choice;
    },
    pressed: choice === chosen,
  }))), 'bottom-right');
  created.addControl(new MapButtons([{
    icon: ICONS.share,
    label: 'Share or download this view',
    onClick: () => {
      sharing.value = true;
    },
  }]), 'bottom-right');
  created.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

  created.on('load', () => {
    styleReady = true;
    // Start the compact attribution collapsed (the ⓘ button still opens it).
    created.getContainer().querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show');
    // Catch up with changes made while the style was loading.
    applyPaint();
    applyYear(year.value);
  });
  // A replaced map's outcome no longer shows.
  whenSourcesLoaded(created, DATA_SOURCES).then(() => {
    if (map === created) loading.value = false;
  }, (error: unknown) => {
    if (map === created) reportFailure(error);
  });

  register(created);
  created.on('moveend', () => {
    camera.value = cameraOf(created);
  });
  created.on('click', inspect);
  for (const { layer } of LAYERS) {
    if (layer.hover && 'source' in layer.spec && typeof layer.spec.source === 'string') {
      wireHover(created, layer.spec.id, layer.spec.source);
    }
  }
  created.on('error', (event) => console.warn('[globe]', event.error.message));
}

function removeMap() {
  register(undefined);
  styleReady = false;
  hovered.clear();
  map?.remove();
  map = undefined;
}

onMounted(async () => {
  if (!container.value) return;
  if (!release.value) {
    reportFailure(`no data (${dataFailure.value ?? 'release not loaded'})`);
    return;
  }
  try {
    await setUpMapLibre();
    createMap(container.value, projection.value, camera.value);
  } catch (error) {
    reportFailure(error);
  }
});

watch(strengths, applyPaint);
watch(year, applyYear);
watch(projection, (chosen) => {
  if (!map || !container.value) return;
  const view = cameraOf(map);
  removeMap();
  failure.value = undefined;
  loading.value = true;
  try {
    createMap(container.value, chosen, view);
  } catch (error) {
    reportFailure(error);
  }
});

onBeforeUnmount(removeMap);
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
