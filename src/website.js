export const WEBSITE_ORIGIN = 'https://ehekatl-ctf.polo1st2023.workers.dev';

const transientStatuses = new Set([502, 503, 504]);

export async function websiteGet(site, pathname, headers, timeoutMs) {
  const url = WEBSITE_ORIGIN + pathname;
  const signal = AbortSignal.timeout(timeoutMs);
  const request = { method: 'GET', headers, redirect: 'manual', signal };
  const response = await site.fetch(url, request);
  if (!transientStatuses.has(response.status)) return response;
  await response.body?.cancel();
  if (signal.aborted) return response;
  return site.fetch(url, request);
}
