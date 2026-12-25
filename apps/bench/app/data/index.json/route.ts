import { dataIndexJson } from '../../../lib/agent-surfaces';
import { loadPresetProjections } from '../../../lib/load-preset-projections';
import { loadProductVersion } from '../../../lib/load-product-version';

export const dynamic = 'force-static';

const headers = { 'content-type': 'application/json; charset=utf-8' };

export function GET() {
  const { product } = loadProductVersion();
  return new Response(dataIndexJson(product, loadPresetProjections()), {
    headers,
  });
}
