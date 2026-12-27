import {
  packDashboardProduct,
  toDashboardProduct,
} from '../../../lib/dashboard-data';
import { loadProductVersion } from '../../../lib/load-product-version';

export const dynamic = 'force-static';

/** Kept for cached pages that still load the original tuple format. */
export function GET() {
  const dashboard = toDashboardProduct(loadProductVersion().product);
  return new Response(JSON.stringify(packDashboardProduct(dashboard)), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
