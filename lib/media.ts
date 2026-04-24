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
  if (url.includes('://') || url.startsWith('data:')) return url;
  
  // Handle absolute local paths
  if (url.startsWith('/')) return url;
  
  // Fallback: prepend slash for relative paths
  return `/${url}`;
};
