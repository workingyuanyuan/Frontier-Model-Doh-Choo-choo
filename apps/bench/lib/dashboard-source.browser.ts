import { use } from 'react';

import type { DashboardPayload } from './dashboard-transport';
import { dashboardDataUrl } from './site-paths';

/**
 * The browser side of `#dashboard-source`: the payload the page was
 * prerendered from. All renders share the request started by the preload.
 */
let request: Promise<DashboardPayload> | undefined;

/**
 * Says why the controls do not respond. React has not taken over the page
 * while the data is missing, so the notice is a plain element; it carries no
 * button because React drops clicks on a page it has yet to hydrate.
 */
const showNotice = (failed: boolean): HTMLElement => {
  const notice = document.createElement('p');
  notice.className = 'load-notice';
  notice.setAttribute('role', failed ? 'alert' : 'status');
  notice.textContent = failed
    ? 'The interactive controls could not load, so this page is read-only. Reload to try again.'
    : 'Loading interactive controls…';
  document.body.append(notice);
  return notice;
};

/**
 * Whether fetched data belongs to this page. A page cached from an older
 * release can be served newer data, so the version must match, not only the
 * format.
 */
export const isPayloadForPage = (
  payload: unknown,
  versionId: string,
): payload is DashboardPayload =>
  (payload as Partial<DashboardPayload> | null | undefined)?.schemaVersion ===
    'dashboard-payload-v2' &&
  (payload as Partial<DashboardPayload>).product?.versionId === versionId;

// A disconnect can reject either fetch or the body read. Invalid JSON
// (SyntaxError), mismatched releases and permanent HTTP errors are final.
const fetchPayload = async (url: string): Promise<unknown> => {
  const delays = [500, 1500];
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(
        url,
        attempt ? { cache: 'reload' } : undefined,
      );
      if (response.ok) return await response.json();
      if (![408, 502, 503, 504].includes(response.status)) {
        throw new Error('Could not load dashboard data.');
      }
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
    }
    const delay = delays[attempt];
    if (delay === undefined) throw new Error('Dashboard data unavailable.');
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
};

const load = (versionId: string): Promise<DashboardPayload> => {
  let notice: HTMLElement | undefined;
  // A load that finishes quickly never shows the notice.
  const pending = setTimeout(() => {
    notice = showNotice(false);
  }, 600);
  const settle = () => {
    clearTimeout(pending);
    notice?.remove();
  };
  return fetchPayload(dashboardDataUrl(versionId))
    .then((payload) => {
      if (!isPayloadForPage(payload, versionId)) {
        throw new Error('Dashboard data does not match this page.');
      }
      settle();
      return payload;
    })
    .catch(() => {
      settle();
      showNotice(true);
      // Left pending on purpose: React then keeps the prerendered page on
      // screen, which is complete as a read-only view.
      return new Promise<never>(() => {});
    });
};

/** Suspends until the data has arrived. */
export const useDashboardPayload = (versionId: string): DashboardPayload =>
  use((request ??= load(versionId)));
