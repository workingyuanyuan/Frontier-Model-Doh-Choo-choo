import { dataIndexJson } from '../../../lib/agent-surfaces';
import { loadProductVersion } from '../../../lib/load-product-version';
import { presetProjections } from '../../../lib/preset-projections';

export const dynamic = 'force-static';

const headers = { 'content-type': 'application/json; charset=utf-8' };

export function GET() {
  const loaded = loadProductVersion();
  return new Response(
    dataIndexJson(loaded.product, presetProjections(loaded)),
    {
      headers,
    },
  );
}
