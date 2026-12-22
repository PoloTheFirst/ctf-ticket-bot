import { updateInteractionReply } from './discord.js';
import { websiteGet } from './website.js';

const PAGE_SIZE = 25;
const CATALOG_PATH = '/api/ticket-challenges';
export const EDIT_PREFIX = 'modal_modify_challenge:';

// Each picker value must round-trip through one Discord custom ID.
export function isCatalogId(id) {
  return typeof id === 'string' && id.length > 0 && EDIT_PREFIX.length + id.length <= 100 &&
    !/[:\s]/u.test(id);
}

/** @typedef {'OK'|'CREDENTIALS'|'STALE'|'UNAVAILABLE'|'INVALID'} CatalogCode */
/** @typedef {{version: 1, target: string, observedAt: string, code: CatalogCode, nextAction: string, count: number|null}} CatalogReceipt */

const remedies = {
  OK: 'Open the private challenge picker.',
  CREDENTIALS: 'Check the catalog credential and its website digest.',
  STALE: 'Refresh the catalog without a cache.',
  UNAVAILABLE: 'Check the website binding and retry.',
  INVALID: 'Check the website catalog schema.',
};

class CatalogError extends Error {
  /** @param {CatalogCode} code */
  constructor(code) {
    super('Ticket catalog is unavailable.');
    this.code = code;
  }
}

/** Produce a redacted local diagnostic. No public Worker route is added.
 * @returns {Promise<CatalogReceipt>}
 */
export async function catalogStatus(env) {
  let count = null;
  let code = 'OK';
  try {
    count = (await publishedChallenges(env)).length;
  } catch (error) {
    code = error instanceof CatalogError ? error.code : 'UNAVAILABLE';
  }
  return {
    version: 1, target: 'CTF_SITE' + CATALOG_PATH, observedAt: new Date().toISOString(),
    code, nextAction: remedies[code], count,
  };
}

export async function publishedChallenges(env) {
  if (!env.TICKET_CATALOG_TOKEN) throw new CatalogError('CREDENTIALS');
  const response = await websiteGet(env.CTF_SITE, CATALOG_PATH, {
    Authorization: 'Bearer ' + env.TICKET_CATALOG_TOKEN,
  }, 8000);
  if ([401, 403].includes(response.status)) throw new CatalogError('CREDENTIALS');
  if (!response.ok) throw new CatalogError('UNAVAILABLE');
  // The producer sends private, no-store. Never offer cached challenges for modification.
  const version = response.headers.get('X-Ehekatl-API');
  if (version !== null && version !== '1') throw new CatalogError('INVALID');
  const age = response.headers.get('Age');
  if (age !== null && !/^\d+$/u.test(age)) throw new CatalogError('INVALID');
  if (Number(age) > 0) throw new CatalogError('STALE');
  const data = await response.json().catch(() => null);
  if (!Array.isArray(data?.challenges)) throw new CatalogError('INVALID');
  const ids = new Set();
  return data.challenges.map(row => {
    if (!isCatalogId(row?.id) || ids.has(row.id) || typeof row.title !== 'string' || !row.title.trim() ||
        (row.category != null && typeof row.category !== 'string')) throw new CatalogError('INVALID');
    ids.add(row.id);
    return { id: row.id, title: row.title, category: row.category };
  });
}

export function challengePicker(challenges, requestedPage) {
  if (!challenges.length) return { content: 'There are no published challenges to select.', components: [] };
  const pages = Math.ceil(challenges.length / PAGE_SIZE);
  const page = Math.max(0, Math.min(requestedPage, pages - 1));
  const options = challenges.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(c => ({
    label: c.title.slice(0, 100), value: c.id, ...(c.category && { description: c.category.slice(0, 100) }),
  }));
  const components = [{ type: 1, components: [{
    type: 3, custom_id: 'published_challenge', placeholder: 'Choose a published challenge', options,
  }] }];
  if (pages > 1) {
    components.push({ type: 1, components: [
      { type: 2, style: 2, label: 'Previous', custom_id: 'catalog_page:' + (page - 1), disabled: page === 0 },
      { type: 2, style: 2, label: 'Next', custom_id: 'catalog_page:' + (page + 1), disabled: page === pages - 1 },
    ] });
  }
  return { content: pages === 1 ? 'Which published challenge would you like to modify?'
    : `Which published challenge would you like to modify? (Page ${page + 1} of ${pages})`, components };
}

export async function showPicker(env, interaction, page) {
  let message;
  try {
    message = challengePicker(await publishedChallenges(env), page);
  } catch {
    message = { content: 'The challenge list is unavailable. Run /ticket to try again.', components: [] };
  }
  await updateInteractionReply(env, interaction, message);
}
