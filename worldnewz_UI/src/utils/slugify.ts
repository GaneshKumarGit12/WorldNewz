/**
 * Generates a clean, canonical, URL-safe slug from an article or entity title.
 * Collapses repeated hyphens, trims leading/trailing hyphens, and avoids mid-word truncation where possible.
 */
export function slugify(input?: string | null, maxLength: number = 60): string {
  const cleaned = (input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!cleaned) return 'article';
  if (cleaned.length <= maxLength) return cleaned;

  const sliced = cleaned.slice(0, maxLength);
  const lastHyphen = sliced.lastIndexOf('-');
  const result = lastHyphen > maxLength * 0.5 ? sliced.slice(0, lastHyphen) : sliced;
  return result.replace(/-+$/g, '') || 'article';
}
