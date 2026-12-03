/**
 * Client-side image compression helper so uploaded receipts and CMS media
 * stay safely within Vercel's 4.5 MB serverless request payload limit.
 */
export async function fileToCompressedDataUrl(
  file: File,
  options?: { maxDimension?: number; maxDataUrlLength?: number }
): Promise<string> {
  const maxDimension = options?.maxDimension ?? 1600;
  const maxDataUrlLength = options?.maxDataUrlLength ?? 2_400_000; // ~1.8 MB decoded binary

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/gif' || rawDataUrl.length <= 1_000_000) {
    return rawDataUrl;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image dimensions.'));
      el.src = rawDataUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const targetWidth = Math.max(1, Math.round((img.width || 1) * scale));
    const targetHeight = Math.max(1, Math.round((img.height || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const targetMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    const qualities = [0.85, 0.72, 0.58, 0.45];

    for (const q of qualities) {
      const candidate = canvas.toDataURL(targetMime, q);
      if (candidate.length <= maxDataUrlLength) {
        return candidate;
      }
    }

    return canvas.toDataURL('image/jpeg', 0.42);
  } catch {
    return rawDataUrl;
  }
}
