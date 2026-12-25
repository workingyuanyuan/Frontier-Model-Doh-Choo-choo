/** Astro's island prop encoding. */
export const encodeAstro = (value: unknown): unknown => {
  if (Array.isArray(value)) return [1, value.map(encodeAstro)];
  if (value !== null && typeof value === 'object') {
    return [
      0,
      Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, encodeAstro(item)]),
      ),
    ];
  }
  return [0, value];
};
