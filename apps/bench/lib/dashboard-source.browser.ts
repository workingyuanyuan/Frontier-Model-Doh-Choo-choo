import { use } from 'react';

import type { DashboardPayload } from './dashboard-transport';
import { dashboardDataUrl } from './site-paths';
import { UI_DIMENSION_NAMES } from './ui-contract';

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
): payload is DashboardPayload => {
  const data = payload as DashboardPayload | null;
  if (
    data?.schemaVersion !== 'dashboard-payload-v2' ||
    data.product?.versionId !== versionId
  )
    return false;
  const { product, evidence, strings, metrics, comparison } = data;
  if (
    product.schemaVersion !== 'product-version-v5' ||
    typeof product.generatedAt !== 'string' ||
    !Number.isFinite(Date.parse(product.generatedAt)) ||
    typeof product.defaultPresetId !== 'string' ||
    !Array.isArray(product.sourceSnapshotIds) ||
    !Array.isArray(product.frontier) ||
    !product.frontier.every((row) => typeof row?.modelId === 'string') ||
    !Array.isArray(product.profiles) ||
    !product.profiles.every(
      (row) =>
        typeof row?.id === 'string' &&
        row.attributes &&
        Array.isArray(row.pricing),
    ) ||
    !Array.isArray(product.costs) ||
    !product.costs.every((row) => typeof row?.profileId === 'string') ||
    (product.decisionWindow !== undefined &&
      (!Array.isArray(product.decisionWindow) ||
        !product.decisionWindow.every(
          (row) => typeof row?.profileId === 'string',
        ))) ||
    (product.benchmarkQuality !== undefined &&
      (!Array.isArray(product.benchmarkQuality?.excludedBenchmarkIds) ||
        !Array.isArray(product.benchmarkQuality.limitedBenchmarkIds))) ||
    !Array.isArray(product.presets) ||
    !product.presets.some((preset) => preset?.id === product.defaultPresetId) ||
    !product.presets.every(
      (preset) =>
        Array.isArray(preset?.leaderboard) &&
        preset.leaderboard.every(
          (row) =>
            Array.isArray(row?.dimensions) &&
            row.dimensions.every(
              (entry) =>
                typeof entry?.dimension === 'string' &&
                Object.hasOwn(UI_DIMENSION_NAMES, entry.dimension) &&
                (entry.score === null ||
                  (Number.isFinite(entry.score) &&
                    entry.score >= 0 &&
                    entry.score <= 100)) &&
                Number.isInteger(entry.componentCount) &&
                entry.componentCount >= 0,
            ) &&
            Array.isArray(row.evidenceResultIds),
        ) &&
        Array.isArray(preset.benchmarkIds),
    ) ||
    !Array.isArray(strings) ||
    !strings.every((value) => typeof value === 'string') ||
    !Array.isArray(metrics) ||
    !metrics.every((metric) => typeof metric?.id === 'string') ||
    !Array.isArray(evidence?.ids)
  )
    return false;

  const count = evidence.ids.length;
  const column = <T>(values: T[], valid: (value: T) => boolean) =>
    Array.isArray(values) && values.length === count && values.every(valid);
  const inRange = (value: number, length: number) =>
    Number.isInteger(value) && value >= 0 && value < length;
  const ref = (value: number) => inRange(value, strings.length);
  const optionalRef = (value: number | null) => value === null || ref(value);
  let index = 0;
  return (
    evidence.ids.every((id) => typeof id === 'string') &&
    column(evidence.source, ref) &&
    column(evidence.benchmark, ref) &&
    column(evidence.version, optionalRef) &&
    column(evidence.raw, Number.isFinite) &&
    column(
      evidence.normalized,
      (value) => value === false || value === null || Number.isFinite(value),
    ) &&
    column(evidence.included, (value) => value === 0 || value === 1) &&
    column(evidence.metric, (value) => inRange(value, metrics.length)) &&
    column(evidence.profile, optionalRef) &&
    column(evidence.model, optionalRef) &&
    column(evidence.effort, optionalRef) &&
    column(evidence.url, ref) &&
    (comparison === undefined ||
      (Array.isArray(comparison) &&
        comparison.every((delta) => {
          if (typeof delta === 'string') return true;
          if (!Number.isInteger(delta)) return false;
          index += delta;
          return inRange(index, count);
        })))
  );
};

// A disconnect can reject either fetch or the body read. Invalid JSON
// (SyntaxError), mismatched releases and permanent HTTP errors are final.
export const fetchPayload = async (url: string): Promise<unknown> => {
  const delays = [500, 1500];
  for (let attempt = 0; ; attempt++) {
    // Give slow connections a full idle interval between chunks, including
    // the wait for headers. A stalled body must not suspend hydration forever.
    const controller = new AbortController();
    const abort = () => controller.abort();
    const idleMs = 30_000;
    let timer = setTimeout(abort, idleMs);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: attempt ? 'reload' : 'default',
      });
      if (response.ok) {
        if (typeof TransformStream !== 'function') return await response.json();
        if (!response.body) throw new Error('Missing dashboard data.');
        const stream = response.body.pipeThrough(
          new TransformStream({
            transform(chunk, output) {
              clearTimeout(timer);
              timer = setTimeout(abort, idleMs);
              output.enqueue(chunk);
            },
          }),
          { signal: controller.signal },
        );
        return await new Response(stream).json();
      }
      if (![408, 502, 503, 504].includes(response.status)) {
        throw new Error('Could not load dashboard data.');
      }
    } catch (error) {
      if (!controller.signal.aborted && !(error instanceof TypeError))
        throw error;
    } finally {
      clearTimeout(timer);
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
