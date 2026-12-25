import { llmsTxt } from '../../lib/agent-surfaces';
import { loadProductVersion } from '../../lib/load-product-version';
import { presetProjections } from '../../lib/preset-projections';

export const dynamic = 'force-static';

export function GET() {
  const loaded = loadProductVersion();
  return new Response(llmsTxt(loaded.product, presetProjections(loaded)), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
}
