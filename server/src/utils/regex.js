/**
 * Escape user input so it can be safely embedded in a RegExp.
 * Without this, values like "(" or "a{2,1}" throw a SyntaxError and turn
 * every search/filter endpoint into a 500.
 */
export const escapeRegex = (value) => String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Build a case-insensitive, literal-match RegExp from untrusted user input. */
export const safeRegex = (value, flags = 'i') => new RegExp(escapeRegex(value), flags);

/** Exact (anchored) case-insensitive literal match. */
export const safeExactRegex = (value, flags = 'i') => new RegExp(`^${escapeRegex(value)}$`, flags);
