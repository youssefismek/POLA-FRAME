import { DEFAULT_FILTER_SETTINGS, DEFAULT_FRAME_SETTINGS, FILTER_PRESETS } from './data/filters';
import { renderPolaroidToCanvas } from './utils/canvasRenderer';

async function showPreview(canvas: HTMLCanvasElement) {
  const preset = FILTER_PRESETS.find(item => item.id === canvas.dataset.preset);
  const imageUrl = canvas.dataset.photo;
  const status = canvas.parentElement?.querySelector<HTMLElement>('.preview-status');
  try {
    if (!preset || !imageUrl) throw new Error('Filter preview is unavailable');
    if (status) status.textContent = 'Preparing filter preview…';
    const result = await renderPolaroidToCanvas({
      id: preset.id, imageUrl, originalWidth: canvas.width, originalHeight: canvas.height,
      filter: { ...DEFAULT_FILTER_SETTINGS, ...preset.settings },
      frame: { ...DEFAULT_FRAME_SETTINGS, caption: '', showDate: false },
    }, canvas.width, canvas.width / canvas.height, true);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.drawImage(result, 0, 0);
    result.width = 1; result.height = 1;
    canvas.hidden = false;
    if (status) status.hidden = true;
  } catch {
    if (status) status.textContent = 'Open in the editor to see this filter.';
  }
}

// These are only four small samples. Render them immediately instead of
// observing hidden canvases, which never intersect the viewport.
const previews = document.querySelectorAll<HTMLCanvasElement>('canvas[data-preset]');
previews.forEach(canvas => void showPreview(canvas));
