import type { IControl } from 'maplibre-gl';

/** A button in a {@link MapButtons} group. */
export interface MapButton {
  /** Inline SVG, drawn in `currentColor`. */
  icon: string
  /** Tooltip and accessible name. */
  label: string
  onClick: () => void
  /** For a choice between buttons: whether this one is chosen. */
  pressed?: boolean
}

/** A group of buttons on the map, styled like MapLibre's zoom buttons. */
export class MapButtons implements IControl {
  readonly #buttons: readonly MapButton[];
  #container: HTMLDivElement | undefined;

  constructor(buttons: readonly MapButton[]) {
    this.#buttons = buttons;
  }

  onAdd(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'maplibregl-ctrl maplibregl-ctrl-group map-buttons';
    for (const button of this.#buttons) {
      const element = document.createElement('button');
      element.type = 'button';
      element.title = button.label;
      element.setAttribute('aria-label', button.label);
      if (button.pressed !== undefined) element.setAttribute('aria-pressed', String(button.pressed));
      // Our own constant markup, never text from data or the address bar.
      element.innerHTML = button.icon;
      element.addEventListener('click', button.onClick);
      container.append(element);
    }
    this.#container = container;
    return container;
  }

  onRemove() {
    this.#container?.remove();
    this.#container = undefined;
  }
}

const svg = (body: string) =>
  `<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

/** Icons for the map's own buttons. */
export const ICONS = {
  /** A flat world map with rounded sides, as Equal Earth draws it. */
  flat: svg('<path d="M5.5 4.5h9c2.4 0 3.5 2.6 3.5 5.5s-1.1 5.5-3.5 5.5h-9C3.1 15.5 2 12.9 2 10s1.1-5.5 3.5-5.5z"/><path d="M2 10h16M10 4.5v11"/>'),
  globe: svg('<circle cx="10" cy="10" r="7.5"/><ellipse cx="10" cy="10" rx="3.2" ry="7.5"/><path d="M2.5 10h15"/>'),
  /** An arrow out of a tray: share or download. */
  share: svg('<path d="M10 3v9.5M6.5 6.5 10 3l3.5 3.5"/><path d="M4.5 10.5v5h11v-5"/>'),
};
