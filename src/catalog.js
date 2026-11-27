import { WEBSITE_ORIGIN } from './website.js';

const CATALOG_URL = WEBSITE_ORIGIN + '/api/ticket-challenges';
const PAGE_SIZE = 25;

export async function publishedChallenges(env) {
  if (!env.TICKET_CATALOG_TOKEN) throw new Error('Ticket catalog is not configured.');
  const response = await env.CTF_SITE.fetch(CATALOG_URL, {
    headers: { Authorization: 'Bearer ' + env.TICKET_CATALOG_TOKEN },
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Ticket catalog is unavailable.');
  return (await response.json()).challenges;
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
  const url = `https://discord.com/api/v10/webhooks/${env.DISCORD_APPLICATION_ID}/${interaction.token}/messages/@original`;
  const response = await fetch(url, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message),
  });
  if (!response.ok) throw new Error('Discord could not display the challenge list (' + response.status + ').');
}
