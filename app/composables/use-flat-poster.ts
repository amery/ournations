import { DIVISIONS } from '~/divisions';
import { PALETTE } from '~/utils/map-style';
import { eraOf } from '~/utils/timeline';

/** Poster width in CSS pixels; drawn at {@link PIXEL_RATIO}. */
const WIDTH = 2400;
/**
 * 4800 × ~2600 pixels: under the 16.7 megapixel canvas limit of iOS Safari.
 */
const PIXEL_RATIO = 2;
const MARGIN = 64;
const HEADER = 120;
const FOOTER = 96;

const INK = '#e8eef5';
const MUTED = '#94a3b8';
const FONT = 'Inter, system-ui, -apple-system, \'Segoe UI\', Roboto, \'Noto Sans\', sans-serif';

/** Write `text` from `x`, wrapping at spaces to `width`; returns the next line's y. */
function writeWrapped(context: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, lineHeight: number): number {
  let line = '';
  for (const word of text.split(' ')) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > width) {
      context.fillText(line, x, y);
      line = word;
      y += lineHeight;
    } else {
      line = candidate;
    }
  }
  context.fillText(line, x, y);
  return y + lineHeight;
}

/**
 * A whole-world poster of the current view (year, layers and strengths) in
 * the Equal Earth projection, with a title and the sources it draws on.
 */
export function useFlatPoster() {
  const { strengths, year } = useNationLayers();
  const { dataUrl, release } = useDataRelease();

  async function render(): Promise<Blob | undefined> {
    const shown = year.value;
    const levels = { ...strengths.value };
    // Loaded on the first export; MapLibre itself is already loaded by the globe.
    const { drawWorld, WORLD_ASPECT } = await import('~/utils/world-map');

    const mapWidth = WIDTH - 2 * MARGIN;
    const mapHeight = Math.round(mapWidth * WORLD_ASPECT);
    const height = HEADER + mapHeight + FOOTER;

    const canvas = document.createElement('canvas');
    canvas.width = WIDTH * PIXEL_RATIO;
    canvas.height = height * PIXEL_RATIO;
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    context.scale(PIXEL_RATIO, PIXEL_RATIO);
    context.fillStyle = PALETTE.space;
    context.fillRect(0, 0, WIDTH, height);

    await drawWorld(context, {
      dataUrl,
      left: MARGIN,
      pixelRatio: PIXEL_RATIO,
      strengths: levels,
      top: HEADER,
      width: mapWidth,
      year: shown,
    });

    // Title and era, top left; projection, top right.
    context.textBaseline = 'alphabetic';
    context.fillStyle = INK;
    context.font = `700 44px ${FONT}`;
    context.textAlign = 'left';
    context.fillText('Our Nations', MARGIN, 72);
    const titleWidth = context.measureText('Our Nations').width;
    context.font = `400 30px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(`${shown} · ${eraOf(shown)}`, MARGIN + titleWidth + 24, 72);
    context.textAlign = 'right';
    context.font = `400 20px ${FONT}`;
    context.fillText('Equal Earth projection', WIDTH - MARGIN, 72);

    // Sources of the divisions shown, and where to find the live map.
    const credits = [...new Set(DIVISIONS
      .filter((division) => (levels[division.key] ?? 0) > 0)
      .flatMap((division) => division.credits.map((credit) => `${credit.name} (${credit.licence})`)))];
    const commit = release.value?.commit;
    context.textAlign = 'left';
    context.font = `400 16px ${FONT}`;
    context.fillStyle = MUTED;
    const footerTop = HEADER + mapHeight + 36;
    writeWrapped(context, `Sources: ${credits.join(' · ')}`, MARGIN, footerTop, mapWidth * 0.75, 22);
    context.textAlign = 'right';
    context.fillStyle = INK;
    context.fillText('ournations.earth', WIDTH - MARGIN, footerTop);
    if (commit) {
      context.fillStyle = MUTED;
      context.fillText(`data ${commit.slice(0, 7)}`, WIDTH - MARGIN, footerTop + 22);
    }

    return await new Promise<Blob | undefined>((resolve) => canvas.toBlob((blob) => resolve(blob ?? undefined), 'image/png'));
  }

  return { render };
}
