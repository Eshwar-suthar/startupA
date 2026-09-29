/**
 * Build a URL/key-safe slug that keeps letters and numbers from *any* script.
 *
 * The previous implementation stripped everything outside [a-z0-9], which meant
 * Devanagari names (e.g. "प्लंबर") produced an empty slug and every
 * Category.create failed with "slug is required". Slugs are only used as an
 * internal lookup key, so preserving Unicode is safe and keeps ASCII output
 * byte-identical to before.
 */
const slugify = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}\p{M}-]+/gu, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');

export default slugify;
