import { loadImage } from './canvasRenderer';

// Decode locally before accepting a file. Never send the selected image off-device.
export async function loadLocalImage(file: File) {
  if (file.type && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPG, PNG or WebP image.');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Empty image');
    return { url, width: image.naturalWidth, height: image.naturalHeight };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('This image could not be opened. Try another JPG, PNG or WebP.');
  }
}

export function reportImageError(error: unknown) {
  alert(error instanceof Error ? error.message : 'This image could not be opened.');
}
