import { llmsTxt } from '../../lib/agent-surfaces';
import { loadPresetProjections } from '../../lib/load-preset-projections';
import { loadProductVersion } from '../../lib/load-product-version';

export const dynamic = 'force-static';

export function GET() {
  const { product } = loadProductVersion();
  return new Response(llmsTxt(product, loadPresetProjections()), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
