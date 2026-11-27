import { websiteCategories } from './categories.js';
import { updateInteractionReply } from './discord.js';
import { draftMessage } from './new-challenge.js';

export async function showCategoryPicker(env, interaction, userId, draft) {
  const message = draft ? draftMessage(draft, userId) : { components: [] };
  try {
    const categories = await websiteCategories(env);
    message.content = 'Choose a category to open the challenge form.';
    message.components.push({ type: 1, components: [{
      type: 3, custom_id: 'new_category:' + userId, placeholder: 'Choose a category',
      options: categories.map(category => ({ label: category, value: category })),
    }] });
  } catch {
    message.content = draft
      ? 'The website categories are unavailable. Select Edit details to try again.'
      : 'The website categories are unavailable. Select Retry to try again.';
    if (!draft) message.components.push({ type: 1, components: [{
      type: 2, style: 1, label: 'Retry', custom_id: 'new_retry:' + userId,
    }] });
  }
  await updateInteractionReply(env, interaction, message);
}


// The picker message accompanies the modal submit. A fingerprint fits Discord's
// custom ID limit and still resolves the same category if the menu is reordered.
export async function categoryFingerprint(category) {
  const bytes = new TextEncoder().encode(category);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function readCategoryOptions(message, userId) {
  if (!(message?.flags & 64)) return [];
  const menu = message.components?.flatMap(row => row.components)
    .find(component => component?.type === 3 && component.custom_id === 'new_category:' + userId);
  return menu?.options?.map(option => option.value) || [];
}

export async function resolvePickedCategory(message, userId, fingerprint) {
  const categories = readCategoryOptions(message, userId);
  const fingerprints = await Promise.all(categories.map(categoryFingerprint));
  return categories[fingerprints.indexOf(fingerprint)];
}
