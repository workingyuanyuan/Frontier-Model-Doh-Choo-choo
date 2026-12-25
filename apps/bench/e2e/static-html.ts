/**
 * Reads tables out of an exported page's HTML without a browser. The pages
 * are written by React, so tags are well formed and `<!-- -->` separates
 * adjacent text nodes.
 */
const ENTITIES: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#x27;': "'",
  '&amp;': '&',
};

/** Text content of an HTML fragment. */
export const htmlText = (html: string): string =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:lt|gt|quot|#x27|amp);/g, (entity) => ENTITIES[entity]!)
    .trim();

/** Inner HTML of the first element matched by an opening-tag pattern. */
export const innerHtml = (html: string, tag: string, attribute = ''): string =>
  new RegExp(`<${tag}\\b[^>]*${attribute}[^>]*>([\\s\\S]*?)</${tag}>`).exec(
    html,
  )?.[1] ?? '';

/** Inner HTML of every body cell of a static table, row by row. */
export const staticTable = (html: string, name: string): string[][] => {
  const table = innerHtml(html, 'table', `data-static-table="${name}"`);
  return [
    ...innerHtml(table, 'tbody').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g),
  ].map((row) =>
    [...row[1]!.matchAll(/<(t[hd])\b[^>]*>([\s\S]*?)<\/\1>/g)].map(
      (cell) => cell[2]!,
    ),
  );
};
