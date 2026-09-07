/**
 * Normalizes an image URL to ensure it is absolute and points to the correct storage.
 * Handles local paths, Firebase Storage URLs (gs:// and https://), and fallbacks.
 */
export const normalizeImageUrl = (url: string | undefined | null): string => {
  if (!url || typeof url !== 'string' || !url.trim()) return '/images/fallback.webp';
  const trimmed = url.trim();

  // Handle gs:// URLs
  if (trimmed.startsWith('gs://')) {
    const withoutGs = trimmed.substring(5);
    const slashIndex = withoutGs.indexOf('/');
    if (slashIndex === -1) return trimmed;
    const bucket = withoutGs.substring(0, slashIndex);
    const path = withoutGs.substring(slashIndex + 1);
    return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`;
  }

  // Handle absolute URLs (http, https, data:, etc.)
  if (trimmed.includes('://') || trimmed.startsWith('data:')) {
    // If it's a firebasestorage.googleapis.com URL
    if (trimmed.includes('firebasestorage.googleapis.com')) {
      // Ensure alt=media is present
      if (!trimmed.includes('alt=media')) {
        const separator = trimmed.includes('?') ? '&' : '?';
        return `${trimmed}${separator}alt=media`;
      }
      // Return URL with tokens and parameters intact
      return trimmed;
    }

    // If it's a storage.googleapis.com URL (standard GCS URL format)
    if (trimmed.includes('storage.googleapis.com')) {
      try {
        const parsed = new URL(trimmed);
        const parts = parsed.pathname.replace(/^\//, '').split('/');
        if (parts.length >= 2) {
          const bucket = parts[0];
          const rawPath = parts.slice(1).join('/');
          // If it had a token in search params, retain it
          const token = parsed.searchParams.get('token');
          const tokenParam = token ? `&token=${token}` : '';
          return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(rawPath)}?alt=media${tokenParam}`;
        }
      } catch {
        // Fallback to original string if URL parsing fails
      }
      return trimmed;
    }

    return trimmed;
  }
  
  // Handle absolute local paths
  if (trimmed.startsWith('/')) return trimmed;
  
  // Fallback: prepend slash for relative paths
  return `/${trimmed}`;
};

/**
 * Compresses an image file using Canvas.
 * Note: This only works in the browser.
 */
export async function compressImage(file: File, maxWidth = 1600, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxWidth / img.width);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context failed'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Compression failed'))),
        'image/webp',
        quality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image loading failed'));
    };
    img.src = objectUrl;
  });
}
