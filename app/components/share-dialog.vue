<script setup lang="ts">
import { DIVISIONS } from '~/divisions';
import { eraOf } from '~/utils/timeline';

const open = useState('share-open', () => false);
const playing = useState('playing', () => false);
const { layers, projection, year } = useNationLayers();
const { link } = useSharedView();
const { capture } = useGlobeSnapshot();
const { render: renderPoster } = useFlatPoster();

const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const linkField = useTemplateRef<HTMLInputElement>('link-field');

/** Top of the stack first, as the layer panel lists them. */
const shown = computed(() => DIVISIONS.toReversed()
  .filter((division) => layers.value[division.key].visible)
  .map((division) => division.label));

const copied = ref(false);
const canShare = ref(false);
type Download = 'poster' | 'view';
const busy = ref<Download>();
const problem = ref<string>();

onMounted(() => {
  canShare.value = typeof navigator.share === 'function';
});

watch(open, (value) => {
  if (value && !dialog.value?.open) {
    // Hold the year: what is shared or downloaded is what was on screen.
    playing.value = false;
    problem.value = undefined;
    copied.value = false;
    dialog.value?.showModal();
  }
  if (!value) dialog.value?.close();
});

/** Not while a download reads the map: the map must stay as it is. */
function onCancel(event: Event) {
  if (busy.value) event.preventDefault();
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(link.value);
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    // No clipboard (e.g. permission refused): select it to copy by hand.
    linkField.value?.select();
  }
}

async function shareLink() {
  try {
    await navigator.share({ title: 'Our Nations', url: link.value });
  } catch (error) {
    // Closing the share sheet is not a failure.
    if (!(error instanceof DOMException && error.name === 'AbortError')) linkField.value?.select();
  }
}

function save(url: string, name: string) {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
}

async function download(kind: Download) {
  busy.value = kind;
  problem.value = undefined;
  const date = new Date().toISOString().slice(0, 10);
  try {
    if (kind === 'view') {
      const url = await capture(2);
      if (!url) throw new Error('the map is not ready');
      save(url, `ournations-${date}.png`);
      return;
    }
    const blob = await renderPoster();
    if (!blob) throw new Error('the poster could not be drawn');
    const url = URL.createObjectURL(blob);
    save(url, `ournations-equal-earth-${date}.png`);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    console.warn('[download]', error);
    problem.value = `The download failed: ${error instanceof Error ? error.message : String(error)}.`;
  } finally {
    busy.value = undefined;
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="panel share"
    aria-labelledby="share-heading"
    @cancel="onCancel"
    @close="open = false"
  >
    <header class="panel__header">
      <h2 id="share-heading">
        Share and download
      </h2>
      <button
        type="button"
        class="link"
        :disabled="busy !== undefined"
        @click="open = false"
      >
        Close
      </button>
    </header>

    <p class="share__summary">
      <strong>{{ year }}</strong> · {{ eraOf(year) }} · {{ PROJECTION_LABELS[projection] }}<br>
      <small>{{ shown.length > 0 ? shown.join(', ') : 'No layers shown' }}</small>
    </p>

    <section
      class="share__section"
      aria-labelledby="share-link-heading"
    >
      <h3 id="share-link-heading">
        Link to this view
      </h3>
      <div class="share__link">
        <input
          ref="link-field"
          :value="link"
          type="text"
          readonly
          aria-label="Link"
          @focus="linkField?.select()"
        >
        <button
          type="button"
          class="button"
          @click="copyLink"
        >
          {{ copied ? 'Copied' : 'Copy' }}
        </button>
        <button
          v-if="canShare"
          type="button"
          class="button"
          @click="shareLink"
        >
          Share…
        </button>
      </div>
      <small>Opens the same year, layers, projection and place.</small>
    </section>

    <section
      class="share__section"
      aria-labelledby="share-download-heading"
    >
      <h3 id="share-download-heading">
        Download a picture
      </h3>
      <button
        type="button"
        class="button share__choice"
        :disabled="busy !== undefined"
        @click="download('view')"
      >
        <strong>{{ busy === 'view' ? 'Drawing…' : 'This view' }}</strong>
        <small>What's on screen, at twice the resolution (PNG)</small>
      </button>
      <button
        type="button"
        class="button share__choice"
        :disabled="busy !== undefined"
        @click="download('poster')"
      >
        <strong>{{ busy === 'poster' ? 'Drawing the whole world…' : 'World poster, Equal Earth' }}</strong>
        <small>The whole world on one sheet, with title and sources (PNG, 4800 × 2644)</small>
      </button>
      <p
        v-if="problem"
        class="share__problem"
        role="alert"
      >
        {{ problem }}
      </p>
    </section>
  </dialog>
</template>

<style scoped>
.share {
  width: min(30rem, calc(100% - 2rem));
  color: var(--fg);
}

.share::backdrop {
  background: rgb(0 0 0 / 45%);
}

h3 {
  margin: 0 0 0.4rem;
  font-size: 0.8rem;
}

small {
  color: var(--muted);
  font-size: 0.75rem;
}

.share__summary {
  margin: 0 0 0.9rem;
}

.share__section {
  display: grid;
  gap: 0.4rem;
  margin-top: 0.9rem;
}

.share__link {
  display: flex;
  gap: 0.4rem;
}

.share__link input {
  flex: 1;
  min-width: 0;
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: rgb(0 0 0 / 25%);
  color: var(--fg);
  font: inherit;
  font-size: 0.78rem;
}

.share__choice {
  display: grid;
  gap: 0.1rem;
  padding: 0.55rem 0.7rem;
  text-align: left;
}

.share__problem {
  margin: 0;
  color: #ffb4a8;
}
</style>
