import { methodologyMarkdown } from '../../lib/agent-surfaces';
import { loadProductVersion } from '../../lib/load-product-version';
import { presetProjections } from '../../lib/preset-projections';

export const dynamic = 'force-static';

export function GET() {
  const loaded = loadProductVersion();
  const markdown = methodologyMarkdown(
    loaded.product,
    loaded.benchmarkDimensions,
    presetProjections(loaded),
  );
  return new Response(markdown, {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
}
