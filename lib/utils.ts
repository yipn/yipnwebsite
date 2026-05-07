/**
 * Formats a date string or Date object to YYYY-MM-DD format for HTML date inputs.
 */
export function formatDateForInput(date: string | Date | null | undefined): string {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0] || '';
}

/**
 * Converts a string to a URL-friendly slug.
 */
export function toSlug(v: string): string {
  return v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
