import type { Camera, SharedView } from '~/utils/shared-view';

import { DEFAULT_CAMERA, readView, viewQuery } from '~/utils/shared-view';

/** How long the view must rest before the address bar follows it. */
const SETTLE_MS = 300;

/**
 * The camera, and a link to the whole view: year, layers, projection and
 * camera. The camera starts where the page's own link says.
 */
export function useSharedView() {
  const { autoLens, layers, projection, year } = useNationLayers();
  const { timeline } = useDataRelease();
  const camera = useState<Camera>('camera', () =>
    readView(useRequestURL().searchParams, timeline.value).camera ?? DEFAULT_CAMERA);

  const view = computed<SharedView>(() => ({
    autoLens: autoLens.value,
    camera: camera.value,
    layers: layers.value,
    projection: projection.value,
    year: year.value,
  }));
  const query = computed(() => viewQuery(view.value));
  const link = computed(() => {
    const url = useRequestURL();
    return `${url.origin}${url.pathname}?${query.value}`;
  });

  /**
   * Keep the address bar on the current view once it changes, so a copied
   * address or a reload shows the same map. Client only.
   */
  function followInAddressBar() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    watch(query, (next) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const url = new URL(globalThis.location.href);
        url.search = next;
        // Keep the router's own history state.
        history.replaceState(history.state, '', url);
      }, SETTLE_MS);
    });
  }

  return { camera, followInAddressBar, link };
}
