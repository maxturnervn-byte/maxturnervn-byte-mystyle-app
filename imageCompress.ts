/**
 * Compresses an uploaded image file in-browser to a lightweight WebP/JPEG data URL
 * (max 520px width, <= ~75KB) so pages load instantaneously on slow 2G/3G connections
 * and stay strictly within Firestore document limits.
 */
export async function compressImageFile(file: File, maxDim = 520, quality = 0.72): Promise<string> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    let result = canvas.toDataURL('image/webp', quality);
    if (!result.startsWith('data:image/webp') || result.length > 95000) {
      result = canvas.toDataURL('image/jpeg', 0.68);
    }
    if (result.length > 115000) {
      result = canvas.toDataURL('image/jpeg', 0.52);
    }
    return result;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function formatTmt(amount: number): string {
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} TMT`;
}

export function normalizeInstagramHandle(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}
