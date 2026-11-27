export const previousChallengeId = 'modal_new_challenge_v2';
export const challengeDetailsId = 'modal_new_challenge_details';
export const pickedChallengeDetailsId = 'modal_picked_challenge_details';
export const newChallengeId = 'modal_new_challenge_v3';

export const difficultyChoices = [
  '1 star / 50 pts',
  '2 stars / 100 pts',
  '3 stars / 200 pts',
  '4 stars / 300 pts',
  '5 stars / 500 pts',
];
export const hintChoices = ['Guided Hints', 'Independent Hints'];

function menu(custom_id, choices, placeholder, selected) {
  return {
    type: 3, custom_id, placeholder, required: true, min_values: 1, max_values: 1,
    options: choices.map(choice => ({
      label: choice, value: choice, ...(choice === selected && { default: true }),
    })),
  };
}

export function challengeDetailsModal(category, fingerprint, draft = {}) {
  return {
    custom_id: pickedChallengeDetailsId + ':' + fingerprint,
    title: 'New CTF Challenge (1 of 2)',
    components: [
      {
        type: 18, label: 'Challenge Title',
        component: { type: 4, custom_id: 'title', style: 1, required: true, max_length: 80,
          placeholder: 'e.g. Sample Challenge', ...(draft.title && { value: draft.title }) },
      },
      { type: 10, content: '**Category**\n' + category },
      {
        type: 18, label: 'Custom Tags',
        description: 'Separate tags with commas. Use up to 4 tags, or 5 for Misc. Each tag can have 40 characters.',
        component: { type: 4, custom_id: 'custom_tags', style: 1, required: false, max_length: 600,
          placeholder: 'e.g. maps, images', ...(draft.custom_tags && { value: draft.custom_tags }) },
      },
      { type: 18, label: 'Difficulty', component: menu('difficulty', difficultyChoices, 'Select a difficulty', draft.difficulty) },
      { type: 18, label: 'Hints', component: menu('hint_mode', hintChoices, 'Select a hint mode', draft.hint_mode) },
    ],
  };
}

export function submissionModal(userId) {
  return {
    custom_id: newChallengeId + ':' + userId,
    title: 'New CTF Challenge (2 of 2)',
    components: [
      {
        type: 18, label: 'Attachment Folder Link (Google Drive)',
        component: { type: 4, custom_id: 'attachment_folder', style: 1, required: false,
          placeholder: 'Paste a Google Drive folder link', max_length: 250 },
      },
      {
        type: 18, label: 'Flag Format',
        description: 'Enter N/A if you prefer to leave the flag format undisclosed.',
        component: { type: 4, custom_id: 'flag_format', style: 1, required: true,
          placeholder: 'Format: ehekatl{}', max_length: 600 },
      },
    ],
  };
}

function parseTags(category, input) {
  const seen = new Set([category.toLowerCase()]);
  const tags = [];
  for (const item of input.split(',')) {
    const tag = item.normalize('NFC').trim().replace(/\s+/gu, ' ');
    const key = tag.toLowerCase();
    if (!key || seen.has(key)) continue;
    if (/\p{Cc}/u.test(tag) || Array.from(tag).length > 40) {
      return { error: 'Use up to 40 characters per tag and remove control characters.' };
    }
    tags.push(tag);
    seen.add(key);
  }
  const limit = category === 'Misc' ? 5 : 4;
  if (tags.length > limit) return { error: `Choose up to ${limit} custom tags for ${category}.` };
  return { value: tags.join(', ') };
}

const draftLabels = {
  title: 'Challenge Title', category: 'Category', custom_tags: 'Custom Tags',
  difficulty: 'Difficulty / Points', hint_mode: 'Hints',
};

export function draftMessage(fields, userId) {
  const tags = parseTags(fields.category, fields.custom_tags || '');
  const values = { ...fields, custom_tags: tags.error ? fields.custom_tags : tags.value };
  const buttons = [{ type: 2, style: 2, label: 'Edit details', custom_id: 'new_edit:' + userId }];
  if (!tags.error) buttons.push({ type: 2, style: 1, label: 'Continue', custom_id: 'new_continue:' + userId });
  return {
    content: tags.error || 'Continue to enter the attachment folder and flag format.',
    embeds: [{ title: 'New challenge draft', fields: Object.entries(draftLabels)
      .filter(([key]) => values[key]).map(([key, name]) => ({ name, value: values[key] })) }],
    components: [{ type: 1, components: buttons }],
    allowed_mentions: { parse: [] },
  };
}

// Discord includes the original ephemeral message when a button opens a modal.
export function readDraft(message, userId) {
  if (!(message?.flags & 64) || !message.components?.[0]?.components?.some(b => b.custom_id === 'new_edit:' + userId)) return null;
  const fields = message.embeds?.[0]?.fields || [];
  const data = Object.fromEntries(Object.entries(draftLabels)
    .map(([key, label]) => [key, fields.find(field => field.name === label)?.value || '']));
  return data.title && data.category && difficultyChoices.includes(data.difficulty) && hintChoices.includes(data.hint_mode) ? data : null;
}
