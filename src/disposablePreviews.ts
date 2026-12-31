import { DEFAULT_FILTER_SETTINGS, DEFAULT_FRAME_SETTINGS, FILTER_PRESETS } from './data/filters';
import { renderPolaroidToCanvas } from './utils/canvasRenderer';

async function showPreview(canvas: HTMLCanvasElement) {
  const preset = FILTER_PRESETS.find(item => item.id === canvas.dataset.preset);
  const imageUrl = canvas.dataset.photo;
  if (!preset || !imageUrl) return;
  const status = canvas.parentElement?.querySelector<HTMLElement>('.preview-status');
  try {
    const result = await renderPolaroidToCanvas({
      id: preset.id, imageUrl, originalWidth: canvas.width, originalHeight: canvas.height,
      filter: { ...DEFAULT_FILTER_SETTINGS, ...preset.settings },
      frame: { ...DEFAULT_FRAME_SETTINGS, caption: '', showDate: false },
    }, canvas.width, canvas.width / canvas.height, true);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    context.drawImage(result, 0, 0);
    canvas.hidden = false;
    if (status) status.hidden = true;
  } catch {
    if (status) status.textContent = 'Open in the editor to see this filter.';
  }
}

const previews = document.querySelectorAll<HTMLCanvasElement>('canvas[data-preset]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      void showPreview(entry.target as HTMLCanvasElement);
    }
  }, { rootMargin: '200px' });
  previews.forEach(canvas => observer.observe(canvas));
} else {
  previews.forEach(canvas => void showPreview(canvas));
}
