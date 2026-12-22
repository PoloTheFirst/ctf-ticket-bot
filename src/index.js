import {
  InteractionResponseFlags,
  InteractionResponseType,
  InteractionType,
  verifyKey,
} from 'discord-interactions';

import { EDIT_PREFIX, isCatalogId, publishedChallenges, showPicker } from './catalog.js';
import { DISCORD_API, updateInteractionReply } from './discord.js';
import { categoryFingerprint, readCategoryOptions, resolvePickedCategory, showCategoryPicker } from './category-picker.js';
import { challengeDetailsId, challengeDetailsModal, draftMessage, newChallengeId, pickedChallengeDetailsId, previousChallengeId, readDraft, submissionModal } from './new-challenge.js';
import { precheckField } from './precheck.js';


// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function discordApi(env, path, method = 'GET', body = undefined) {
  const res = await fetch(`${DISCORD_API}${path}`, {
    method,
    headers: {
      Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    throw new Error(`Discord API ${method} ${path} failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

function getModalFields(interaction) {
  const fields = {};
  for (const row of interaction.data.components || []) {
    for (const comp of row.component ? [row.component] : row.components || []) {
      fields[comp.custom_id] = (comp.values?.[0] ?? comp.value ?? '').trim();
    }
  }
  return fields;
}

function getUserId(interaction) {
  return interaction.member?.user?.id || interaction.user?.id;
}

function getUsername(interaction) {
  const user = interaction.member?.user || interaction.user;
  return user?.global_name || user?.username || 'Member';
}

function buildTicketTypeMenu() {
  return {
    type: 1, // Action Row
    components: [
      {
        type: 3, // String Select
        custom_id: 'ticket_type_select',
        placeholder: 'Choose what you need help with...',
        options: [
          {
            label: 'New CTF Challenge',
            value: 'new_challenge',
            description: 'Submit a new challenge for review (Private Thread)',
          },
          {
            label: 'Modify Existing Challenge',
            value: 'modify_challenge',
            description: 'Update flag, prompt, hints, or files (Private Thread)',
          },
          {
            label: 'Platform Feature Q&A',
            value: 'platform_qa',
            description: 'Ask how a CTF platform feature works (FAQ + Forum)',
          },
          {
            label: 'Platform Bug / Feature Request',
            value: 'platform_bug',
            description: 'Report a bug or suggest a platform improvement (Forum)',
          },
        ],
      },
    ],
  };
}

function buildReviewerButtons(authorId, isChallenge) {
  const buttons = [
    {
      type: 2,
      style: 1, // Primary (Blurple)
      label: 'Claim Review',
      custom_id: `btn_claim:${authorId}`,
    },
    {
      type: 2,
      style: 2, // Secondary (Grey)
      label: 'Request Changes',
      custom_id: `btn_changes:${authorId}`,
    },
  ];

  if (isChallenge) {
    buttons.push({
      type: 2,
      style: 3, // Success (Green)
      label: 'Approve',
      custom_id: `btn_approve:${authorId}`,
    });
  }

  buttons.push({
    type: 2,
    style: 4, // Danger (Red)
    label: 'Close & Archive',
    custom_id: `btn_close:${authorId}`,
  });

  return [{ type: 1, components: buttons }];
}

// ---------------------------------------------------------------------------
// Modals (Up to five top-level components)
// ---------------------------------------------------------------------------

function buildModal(ticketType) {
  const modals = {
    modify_challenge: {
      custom_id: 'modal_modify_challenge',
      title: 'Modify Existing Challenge',
      components: [
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'change_scope',
              label: 'What is changing? (Flag/Prompt/Files/Hints)',
              style: 1,
              placeholder: 'e.g. Updated hint #2 and re-uploaded archive',
              required: true,
              max_length: 120,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'repo_link',
              label: 'Updated PR / Commit / File Link',
              style: 1,
              placeholder: 'https://github.com/...',
              required: true,
              max_length: 250,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'reason',
              label: 'Reason & Breaking-Change Check',
              style: 2,
              placeholder: 'Why is this needed? Does it affect active solves?',
              required: true,
              max_length: 800,
            },
          ],
        },
      ],
    },

    platform_qa: {
      custom_id: 'modal_platform_qa',
      title: 'Platform Feature Question',
      components: [
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'feature_name',
              label: 'Feature / Area',
              style: 1,
              placeholder: 'e.g. Dynamic scoring, Hints, Docker deploy',
              required: true,
              max_length: 80,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'question',
              label: 'Your Question',
              style: 2,
              placeholder: 'What behavior are you trying to confirm?',
              required: true,
              max_length: 800,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'tried',
              label: 'What you already checked / Screenshot link',
              style: 2,
              placeholder: 'Optional context or link',
              required: false,
              max_length: 400,
            },
          ],
        },
      ],
    },

    platform_bug: {
      custom_id: 'modal_platform_bug',
      title: 'Platform Bug or Feature Request',
      components: [
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'summary',
              label: 'Short Title',
              style: 1,
              placeholder: 'e.g. Hint unlock button returns 500 error',
              required: true,
              max_length: 80,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'area',
              label: 'Affected Page / Endpoint & Severity',
              style: 1,
              placeholder: 'e.g. /challenges/12 — Blocker / Minor / Idea',
              required: true,
              max_length: 120,
            },
          ],
        },
        {
          type: 1,
          components: [
            {
              type: 4,
              custom_id: 'details',
              label: 'Steps to Reproduce (or Proposal Details)',
              style: 2,
              placeholder: '1. ...\n2. ...\nExpected vs. Actual behavior',
              required: true,
              max_length: 900,
            },
          ],
        },
      ],
    },
  };

  return modals[ticketType];
}

// ---------------------------------------------------------------------------
// Async Ticket Creation (runs inside ctx.waitUntil after immediate ACK)
// ---------------------------------------------------------------------------

async function handleTicketSubmission(env, interaction, draft = null) {
  const [modalId, challengeId] = interaction.data.custom_id.split(':');
  const fields = getModalFields(interaction);
  const userId = getUserId(interaction);
  const username = getUsername(interaction);
  const reviewerPing = env.REVIEWER_ROLE_ID ? `<@&${env.REVIEWER_ROLE_ID}>` : '';

  const structuredForm = modalId === newChallengeId || modalId === previousChallengeId;
  const isNew = structuredForm || modalId === 'modal_new_challenge';
  if (draft) Object.assign(fields, draft);
  const isChallenge = isNew || modalId === 'modal_modify_challenge';
  let thread;

  try {
    if (modalId === 'modal_modify_challenge' && challengeId) {
      let challenges;
      try {
        challenges = await publishedChallenges(env);
      } catch {
        await updateInteractionReply(env, interaction, {
          content: 'The challenge list is unavailable. Run /ticket to try again.',
        });
        return;
      }
      const match = challenges.find(c => c.id === challengeId);
      if (!match) throw new Error('That challenge is no longer published. Run /ticket to choose another.');
      fields.title_cat = match.title;
    }
    if (isChallenge) {
      const prefix = isNew ? '[New]' : '[Edit]';
      const threadName = `${prefix} ${draft ? draft.title : fields.title_cat}`.slice(0, 100);

      // 1. Create a Private Thread (type 12) in #challenge-review to prevent flag spoilers
      thread = await discordApi(env, `/channels/${env.CHALLENGE_REVIEW_CHANNEL_ID}/threads`, 'POST', {
        name: threadName,
        type: 12,
        auto_archive_duration: 4320, // 3 days
        invitable: false,
      });

      const embedFields = [{ name: 'Author', value: `<@${userId}>`, inline: true }];
      if (draft) {
        embedFields.push({ name: 'Category', value: draft.category, inline: true });
        if (draft.custom_tags) embedFields.push({ name: 'Custom Tags', value: draft.custom_tags });
      }
      if (isNew) {
        embedFields.push({ name: 'Difficulty / Points', value: fields.difficulty, inline: true });
        if (structuredForm) {
          embedFields.push(
            { name: 'Attachment Folder Link (Google Drive)', value: fields.attachment_folder || 'Not provided' },
            { name: 'Flag Format', value: fields.flag_format },
            { name: 'Hints', value: fields.hint_mode },
          );
        } else {
          // A creator can submit the previous modal if it was open during deployment.
          embedFields.push(
            { name: 'Repo / Archive Link', value: fields.repo_link },
            { name: 'Flag Format & Decoy Notes', value: fields.flag_notes },
            { name: 'Hints', value: fields.hints || 'None provided' },
          );
        }
      } else {
        if (challengeId) embedFields.push({ name: 'Challenge ID', value: challengeId });
        embedFields.push(
          { name: 'Change Scope', value: fields.change_scope, inline: true },
          { name: 'Updated Link', value: fields.repo_link },
          { name: 'Reason & Breaking-Change Check', value: fields.reason },
        );
      }

      // 2. Post summary + Reviewer Action Bar; mentioning author & reviewer role invites them automatically
      await discordApi(env, `/channels/${thread.id}/messages`, 'POST', {
        content: `Ticket opened by <@${userId}> ${reviewerPing}`,
        embeds: [
          {
            title: threadName,
            color: isNew ? 0x2563eb : 0x0d9488,
            fields: [...embedFields, precheckField(modalId, fields)],
            footer: { text: `Status: Needs Review • Submitted by ${username}` },
            timestamp: new Date().toISOString(),
          },
        ],
        components: buildReviewerButtons(userId, true),
      });

    } else {
      const isQA = modalId === 'modal_platform_qa';
      const prefix = isQA ? '[Q&A]' : '[Bug/Req]';
      const rawTitle = isQA ? fields.feature_name : fields.summary;
      const threadName = `${prefix} ${rawTitle}`.slice(0, 100);

      const embedFields = isQA
        ? [
            { name: 'Asked By', value: `<@${userId}>`, inline: true },
            { name: 'Feature / Area', value: fields.feature_name, inline: true },
            { name: 'Question', value: fields.question },
            { name: 'Checked / Link', value: fields.tried || 'None provided' },
          ]
        : [
            { name: 'Reported By', value: `<@${userId}>`, inline: true },
            { name: 'Area & Severity', value: fields.area, inline: true },
            { name: 'Details / Repro Steps', value: fields.details },
          ];

      // Create a public Forum Post in #platform-tickets
      thread = await discordApi(env, `/channels/${env.PLATFORM_FORUM_CHANNEL_ID}/threads`, 'POST', {
        name: threadName,
        auto_archive_duration: 4320,
        message: {
          content: `Opened by <@${userId}> ${reviewerPing}`,
          embeds: [
            {
              title: threadName,
              color: isQA ? 0x0d9488 : 0xd97706,
              fields: embedFields,
              footer: { text: `Status: Open • Submitted by ${username}` },
              timestamp: new Date().toISOString(),
            },
          ],
          components: buildReviewerButtons(userId, false),
        },
      });
    }

    // Update the user's deferred ephemeral response with a direct link to the ticket
    await fetch(`${DISCORD_API}/webhooks/${env.DISCORD_APPLICATION_ID}/${interaction.token}/messages/@original`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `Your ticket is live: <#${thread.id}>`,
        ...(draft && { embeds: [], components: [] }),
      }),
    });
  } catch (err) {
    console.error('Ticket creation failed:', err);
    await fetch(`${DISCORD_API}/webhooks/${env.DISCORD_APPLICATION_ID}/${interaction.token}/messages/@original`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: `Could not create the ticket thread. Check bot permissions and channel IDs.\n\`${err.message}\``,
      }),
    });
  }
}

// ---------------------------------------------------------------------------
// Main Cloudflare Worker Fetch Handler
// ---------------------------------------------------------------------------

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'GET') {
      return new Response('CTF Ticket Bot is online.', { status: 200 });
    }
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    const signature = request.headers.get('x-signature-ed25519');
    const timestamp = request.headers.get('x-signature-timestamp');
    const rawBody = await request.text();

    if (!signature || !timestamp) {
      return new Response('Missing signature headers', { status: 401 });
    }

    const isValid = await verifyKey(rawBody, signature, timestamp, env.DISCORD_PUBLIC_KEY);
    if (!isValid) {
      return new Response('Invalid request signature', { status: 401 });
    }

    const interaction = JSON.parse(rawBody);

    // 1. Discord Endpoint PING Handshake
    if (interaction.type === InteractionType.PING) {
      return jsonResponse({ type: InteractionResponseType.PONG });
    }

    // 2. Slash Commands (/ticket and /ticket-panel)
    if (interaction.type === InteractionType.APPLICATION_COMMAND) {
      const cmd = interaction.data.name;

      if (cmd === 'ticket') {
        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: {
            flags: InteractionResponseFlags.EPHEMERAL,
            content: 'Select a ticket category below to open the submission form:',
            components: [buildTicketTypeMenu()],
          },
        });
      }

      if (cmd === 'ticket-panel') {
        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: {
            embeds: [
              {
                title: 'CTF Challenge & Platform Tickets',
                description:
                  'Use the menu below to submit a new CTF challenge, request edits to an existing challenge, ask how a platform feature works, or report a platform bug.\n\n**Challenge tickets** open in a private thread to protect flags and spoilers. **Platform tickets** open in the public forum so everyone can search past answers.',
                color: 0x2563eb,
              },
            ],
            components: [buildTicketTypeMenu()],
          },
        });
      }
    }

    // Discord includes current guild roles on each signed interaction, including modal submissions.
    const customId = interaction.data?.custom_id || '';
    const reviewerAction =
      (interaction.type === InteractionType.MESSAGE_COMPONENT && customId.startsWith('btn_')) ||
      (interaction.type === InteractionType.MODAL_SUBMIT && customId.startsWith('modal_changes:'));
    if (reviewerAction) {
      const roles = interaction.member?.roles;
      if (!env.REVIEWER_ROLE_ID || !Array.isArray(roles) || !roles.includes(env.REVIEWER_ROLE_ID)) {
        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: {
            flags: InteractionResponseFlags.EPHEMERAL,
            content: 'You need the configured reviewer role to use this action.',
          },
        });
      }
    }

    const userId = getUserId(interaction);
    const [action, detail] = customId.split(':');
    const usesPickedCategory = action === pickedChallengeDetailsId;
    const owner = usesPickedCategory ? undefined : detail;
    const opensNew = customId === 'ticket_type_select' && interaction.data.values?.[0] === 'new_challenge';
    if (opensNew || [challengeDetailsId, pickedChallengeDetailsId, newChallengeId, 'new_edit', 'new_retry', 'new_category', 'new_continue'].includes(action)) {
      const privateReply = content => jsonResponse({ type: 4, data: { flags: 64, content } });
      if (!env.TICKET_GUILD_ID || interaction.guild_id !== env.TICKET_GUILD_ID || !userId || (owner && owner !== userId)) {
        return privateReply('Open your own ticket in the configured CTF server.');
      }
      const draft = readDraft(interaction.message, userId);
      if (interaction.type === InteractionType.MESSAGE_COMPONENT) {
        if (opensNew || action === 'new_retry' || (action === 'new_edit' && draft)) {
          ctx.waitUntil(showCategoryPicker(env, interaction, userId, draft));
          return jsonResponse(draft
            ? { type: InteractionResponseType.DEFERRED_UPDATE_MESSAGE }
            : { type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE, data: { flags: 64 } });
        }
        if (action === 'new_category') {
          const category = interaction.data.values?.[0];
          if (readCategoryOptions(interaction.message, userId).includes(category)) {
            const fingerprint = await categoryFingerprint(category);
            return jsonResponse({ type: 9, data: challengeDetailsModal(category, fingerprint, draft || {}) });
          }
        }
        if (action === 'new_continue' && draft) return jsonResponse({ type: 9, data: submissionModal(userId) });
      }
      if (interaction.type === InteractionType.MODAL_SUBMIT && (usesPickedCategory || action === challengeDetailsId)) {
        const fields = getModalFields(interaction);
        if (usesPickedCategory) {
          fields.category = await resolvePickedCategory(interaction.message, userId, detail);
          if (!fields.category) return privateReply('The selected category is unavailable. Open the category picker and choose again.');
        }
        if (!fields.title || !fields.category) return privateReply('Enter a title and choose a category to start your ticket.');
        const data = draftMessage(fields, userId);
        return jsonResponse(draft ? { type: 7, data } : { type: 4, data: { ...data, flags: 64 } });
      }
      if (interaction.type === InteractionType.MODAL_SUBMIT && action === newChallengeId && draft && owner === userId) {
        ctx.waitUntil(handleTicketSubmission(env, interaction, draft));
        return jsonResponse({ type: InteractionResponseType.DEFERRED_UPDATE_MESSAGE });
      }
      return privateReply('This draft is unavailable. Run /ticket to start a new challenge.');
    }

    const opensCatalog = customId === 'ticket_type_select' && interaction.data.values?.[0] === 'modify_challenge';
    const paging = /^catalog_page:(-?\d+)$/.exec(customId);
    const selectsChallenge = customId === 'published_challenge';
    const editsChallenge = customId.startsWith(EDIT_PREFIX);
    if (opensCatalog || paging || selectsChallenge || editsChallenge) {
      if (!env.TICKET_GUILD_ID || interaction.guild_id !== env.TICKET_GUILD_ID) {
        return jsonResponse({ type: 4, data: { flags: 64, content: 'Open this picker in the configured CTF server.' } });
      }
      const values = interaction.data.values;
      if ((selectsChallenge && (!Array.isArray(values) || values.length !== 1 || !isCatalogId(values[0]))) ||
          (editsChallenge && !isCatalogId(customId.slice(EDIT_PREFIX.length)))) {
        return jsonResponse({ type: 4, data: { flags: 64, content: 'Invalid selection. Run /ticket to choose again.' } });
      }
    }
    if (interaction.type === InteractionType.MESSAGE_COMPONENT && (opensCatalog || paging)) {
      ctx.waitUntil(showPicker(env, interaction, paging ? Number(paging[1]) : 0));
      return jsonResponse(paging
        ? { type: InteractionResponseType.DEFERRED_UPDATE_MESSAGE }
        : { type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE, data: { flags: 64 } });
    }
    if (interaction.type === InteractionType.MESSAGE_COMPONENT && selectsChallenge) {
      const id = interaction.data.values[0];
      const modal = buildModal('modify_challenge');
      modal.custom_id = EDIT_PREFIX + id;
      return jsonResponse({ type: InteractionResponseType.MODAL, data: modal });
    }

    // 3. Message Components (Select Menu & Reviewer Buttons)
    if (interaction.type === InteractionType.MESSAGE_COMPONENT) {
      // Ticket Category Select Menu
      if (customId === 'ticket_type_select') {
        const selected = interaction.data.values?.[0];

        // Deflect Platform Q&A with a quick FAQ check first
        if (selected === 'platform_qa') {
          const faqUrl = env.PLATFORM_FAQ_URL || 'your platform docs';
          return jsonResponse({
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
              flags: InteractionResponseFlags.EPHEMERAL,
              content:
                `Before opening a Platform Q&A ticket, check if your question is already covered in the Platform Docs (${faqUrl}):\n` +
                `• **Dynamic scoring**: Challenges start at 50–500 pts (1–5★) and decay down to 50 pts.\n` +
                `• **Hints**: Up to 3 independent hints per challenge, 20% deduction each.\n` +
                `• **Flag format**: Lowercase with underscores (\`ehekatl{...}\`).\n\n` +
                `Still need confirmation? Click below to open a Q&A ticket.`,
              components: [
                {
                  type: 1,
                  components: [
                    {
                      type: 2,
                      style: 1,
                      label: 'Still need help — Open Q&A Ticket',
                      custom_id: 'open_modal_platform_qa',
                    },
                  ],
                },
              ],
            },
          });
        }

        const modal = buildModal(selected);
        if (modal) {
          return jsonResponse({
            type: InteractionResponseType.MODAL,
            data: modal,
          });
        }
      }

      // Open Platform Q&A modal after FAQ deflection
      if (customId === 'open_modal_platform_qa') {
        return jsonResponse({
          type: InteractionResponseType.MODAL,
          data: buildModal('platform_qa'),
        });
      }

      // Reviewer Action Bar Buttons
      if (customId.startsWith('btn_')) {
        const [action, authorId] = customId.split(':');
        const actorId = getUserId(interaction);

        if (action === 'btn_claim') {
          return jsonResponse({
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
              content: `**In Review:** <@${actorId}> claimed this ticket.`,
            },
          });
        }

        if (action === 'btn_changes') {
          return jsonResponse({
            type: InteractionResponseType.MODAL,
            data: {
              custom_id: `modal_changes:${authorId}`,
              title: 'Request Changes',
              components: [
                {
                  type: 1,
                  components: [
                    {
                      type: 4,
                      custom_id: 'feedback',
                      label: 'What needs to be updated?',
                      style: 2,
                      placeholder: 'Be specific about flag, files, hints, or prompt...',
                      required: true,
                      max_length: 900,
                    },
                  ],
                },
              ],
            },
          });
        }

        if (action === 'btn_approve') {
          return jsonResponse({
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
              content: `**Approved** by <@${actorId}>! <@${authorId}>, your challenge is cleared for deployment.`,
            },
          });
        }

        if (action === 'btn_close') {
          const channelId = interaction.channel_id;
          ctx.waitUntil(
            discordApi(env, `/channels/${channelId}`, 'PATCH', {
              archived: true,
              locked: true,
            }).catch((err) => console.error('Failed to archive thread:', err))
          );

          return jsonResponse({
            type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
            data: {
              content: `**Closed & Archived** by <@${actorId}>.`,
            },
          });
        }
      }
    }

    // 4. Modal Submissions
    if (interaction.type === InteractionType.MODAL_SUBMIT) {
      const modalId = interaction.data.custom_id;

      // Reviewer "Request Changes" modal
      if (modalId.startsWith('modal_changes:')) {
        const [, authorId] = modalId.split(':');
        const fields = getModalFields(interaction);
        const actorId = getUserId(interaction);

        return jsonResponse({
          type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
          data: {
            content: `<@${authorId}> — **Changes Requested** by <@${actorId}>:\n> ${fields.feedback.replace(/\n/g, '\n> ')}`,
          },
        });
      }

      // Ticket Submission Modals -> Defer immediately (<10ms) and create thread async
      ctx.waitUntil(handleTicketSubmission(env, interaction));
      return jsonResponse({
        type: InteractionResponseType.DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE,
        data: { flags: InteractionResponseFlags.EPHEMERAL },
      });
    }

    return jsonResponse({ error: 'Unhandled interaction type' }, 400);
  },
};
