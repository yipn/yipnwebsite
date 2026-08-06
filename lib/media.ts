/**
 * Normalizes an image URL to ensure it is absolute and points to the correct storage.
 * Handles local paths, Firebase Storage URLs (gs:// and https://), and fallbacks.
 */
export const normalizeImageUrl = (url: string | undefined | null): string => {
  if (!url) return '/images/fallback.webp';
  
  // Handle gs:// URLs
  if (url.startsWith('gs://')) {
    const withoutGs = url.substring(5);
    const slashIndex = withoutGs.indexOf('/');
    if (slashIndex === -1) return url;
    const bucket = withoutGs.substring(0, slashIndex);
    const path = withoutGs.substring(slashIndex + 1);
    return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`;
  }

  // Handle absolute URLs (http, https, data:, etc.)
  if (url.includes('://') || url.startsWith('data:')) {
    // If it's a storage.googleapis.com URL (but NOT already firebasestorage.googleapis.com),
    // convert to firebasestorage.googleapis.com API format
    if (url.includes('storage.googleapis.com') && !url.includes('firebasestorage.googleapis.com')) {
      try {
        const parsed = new URL(url);
        const parts = parsed.pathname.replace(/^\//, '').split('/');
        if (parts.length >= 2) {
          const bucket = parts[0];
          const rawPath = parts.slice(1).join('/');
          return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(rawPath)}?alt=media`;
        }
      } catch {
        // Fallback to original string if URL parsing fails
      }
    }

    // If it's a firebasestorage.googleapis.com URL with any query params, strip them so it uses alt=media.
    // This avoids expired or revoked signed URLs from breaking image loading.
    if (url.includes('firebasestorage.googleapis.com') && url.includes('?')) {
      return url.split('?')[0] + '?alt=media';
    }

    return url;
  }
  
  // Handle absolute local paths
  if (url.startsWith('/')) return url;
  
  // Fallback: prepend slash for relative paths
  return `/${url}`;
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
