import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { catalogStatus, publishedChallenges } from '../src/catalog.js';
import { websiteCategories } from '../src/categories.js';
import worker from '../src/index.js';
import { challengeDetailsModal } from '../src/new-challenge.js';

const keys = generateKeyPairSync('ed25519');
const env = {
  DISCORD_PUBLIC_KEY: Buffer.from(keys.publicKey.export({ format: 'jwk' }).x, 'base64url').toString('hex'),
  DISCORD_APPLICATION_ID: 'app',
  DISCORD_BOT_TOKEN: 'test-token',
  CHALLENGE_REVIEW_CHANNEL_ID: 'review-channel',
  PLATFORM_FORUM_CHANNEL_ID: 'forum-channel',
  REVIEWER_ROLE_ID: 'reviewer',
};

function signedRequest(interaction) {
  const body = JSON.stringify(interaction);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = sign(null, Buffer.from(timestamp + body), keys.privateKey).toString('hex');
  return new Request('https://worker.example.invalid', {
    method: 'POST', body,
    headers: { 'x-signature-ed25519': signature, 'x-signature-timestamp': timestamp },
  });
}

function captureRequests(t) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, method: options.method, body: JSON.parse(options.body) });
    return Response.json({ id: 'synthetic-thread' });
  });
  return calls;
}

async function interact(type, customId, member, fields = {}, config = env, values = [], guildId = 'test-guild', message) {
  const background = [];
  const request = signedRequest({
    type, member, message, guild_id: guildId, token: 'synthetic-token', channel_id: 'synthetic-thread',
    data: {
      custom_id: customId, values,
      components: Array.isArray(fields) ? fields : Object.entries(fields).map(([id, value]) =>
        ({ components: [{ custom_id: id, value }] })),
    },
  });
  const response = await worker.fetch(request, config, { waitUntil: job => background.push(job) });
  await Promise.all(background);
  assert.equal(response.status, 200);
  return response.json();
}

const author = { user: { id: 'author' }, roles: ['other'] };
const reviewer = { user: { id: 'reviewer-user' }, roles: ['other', 'reviewer'] };
const actions = [
  [3, 'btn_claim:author', /claimed/],
  [3, 'btn_changes:author', /Request Changes/],
  [3, 'btn_approve:author', /Approved/],
  [3, 'btn_close:author', /Closed/],
  [5, 'modal_changes:author', /Changes Requested/],
];

for (const [type, id, expected] of actions) {
  test(`${id} requires current reviewer membership`, async t => {
    const calls = captureRequests(t);
    for (const [member, config] of [
      [author, env], [undefined, env], [{ user: author.user }, env],
      [reviewer, { ...env, REVIEWER_ROLE_ID: undefined }],
    ]) {
      const denied = await interact(type, id, member, { feedback: 'example' }, config);
      assert.equal(denied.type, 4);
      assert.equal(denied.data.flags, 64);
      assert.match(denied.data.content, /reviewer role/);
    }
    assert.deepEqual(calls, []);

    const allowed = await interact(type, id, reviewer, { feedback: 'example' });
    assert.match(allowed.data.content ?? allowed.data.title, expected);
    if (id.startsWith('btn_close:')) {
      assert.deepEqual(calls, [{
        url: 'https://discord.com/api/v10/channels/synthetic-thread', method: 'PATCH',
        body: { archived: true, locked: true },
      }]);
    } else {
      assert.deepEqual(calls, []);
    }
  });
}

const sample = {
  title_cat: 'Synthetic test', difficulty: '3 stars / 200 pts',
  repo_link: 'https://example.invalid/private.tar.gz',
  flag_notes: 'ehekatl{...}', hints: 'First\n\nSecond\nThird',
};
for (const [description, type, fields, verdict, expected] of [
  ['new challenge', 'modal_new_challenge', sample, 'passed', [/HTTP\(S\)/, /point/, /Flag/, /3\/3/]],
  ['invalid new challenge', 'modal_new_challenge', {
    ...sample, repo_link: 'https://', difficulty: '75 pts', flag_notes: 'ehekatl{BAD}', hints: '1\n2\n3\n4',
  }, 'needs attention', [/❌ Supply/, /❌ Specify/, /❌ Check/, /❌ Use/]],
  ['advisory flag note', 'modal_new_challenge', { ...sample, flag_notes: '', hints: '' }, 'passed', [/⚠️/, /0\/3/]],
  ['edited challenge', 'modal_modify_challenge', { repo_link: sample.repo_link, change_scope: 'Hints', reason: 'Example', title_cat: 'Sample' }, 'passed', [/HTTP\(S\)/]],
  ['invalid edit link', 'modal_modify_challenge', { repo_link: 'file:///sample' }, 'needs attention', [/❌ Supply/]],
]) {
  test(`${description} sends the pre-check only to its private Discord thread`, async t => {
    const calls = captureRequests(t);
    // Simulate an existing installation which still has the former optional bindings.
    const config = { ...env, GITHUB_TOKEN: 'unused-test-value', GITHUB_REPO: 'example/unused' };
    const ack = await interact(5, type, author, fields, config);
    assert.equal(ack.type, 5);
    assert.equal(ack.data.flags, 64);
    assert.deepEqual(calls.map(call => call.url), [
      'https://discord.com/api/v10/channels/review-channel/threads',
      'https://discord.com/api/v10/channels/synthetic-thread/messages',
      'https://discord.com/api/v10/webhooks/app/synthetic-token/messages/@original',
    ]);
    assert.equal(calls[0].body.type, 12);
    const result = calls[1].body.embeds[0].fields.at(-1);
    assert.equal(result.name, 'Pre-check ' + verdict);
    assert.equal(result.value.split('\n').length, type === 'modal_new_challenge' ? 4 : 1);
    for (const pattern of expected) assert.match(result.value, pattern);
    assert.match(calls[2].body.content, /synthetic-thread/);
  });
}

test('platform tickets still go to the forum without challenge checks', async t => {
  const calls = captureRequests(t);
  await interact(5, 'modal_platform_qa', author, { feature_name: 'Example', question: 'How?' });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://discord.com/api/v10/channels/forum-channel/threads');
  assert.doesNotMatch(JSON.stringify(calls[0].body), /Pre-check/);
});

const catalogEnv = { ...env, CTF_SITE: { fetch: async () => { throw new Error("Unexpected site read"); } }, TICKET_GUILD_ID: 'test-guild', TICKET_CATALOG_TOKEN: 'test-catalog-key' };
const fixture = JSON.parse(readFileSync(new URL('./fixtures/ticket-v1.json', import.meta.url), 'utf8'));

test('replaying a signed picker event twice returns the same private choices without creating tickets', async t => {
  assert.equal(fixture.version, 1);
  const calls = mockCatalog(t, fixture.catalog.challenges);
  const event = signedRequest({ ...fixture.interaction, token: randomUUID() });
  for (const request of [event.clone(), event]) {
    const background = [];
    const response = await worker.fetch(request, catalogEnv, { waitUntil: job => background.push(job) });
    await Promise.all(background);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { type: 5, data: { flags: 64 } });
  }
  assert.deepEqual(calls.map(call => call.options.method), ['GET', 'PATCH', 'GET', 'PATCH']);
  assert.equal(calls[1].url, calls[3].url);
  assert.match(calls[1].url, /messages\/@original$/);
  assert.equal(calls[1].options.body, calls[3].options.body);
  const picker = JSON.parse(calls[1].options.body).components[0].components[0];
  assert.deepEqual(picker.options.map(({ value, label, description }) =>
    ({ id: value, title: label, category: description })), fixture.catalog.challenges);
});

test('catalog diagnostics return stable remedies without raw events or server data', async () => {
  for (const [code, reply] of [
    ['OK', () => Response.json(fixture.catalog)],
    ['CREDENTIALS', null],
    ['CREDENTIALS', () => new Response('private detail', { status: 401 })],
    ['STALE', () => Response.json(fixture.catalog, { headers: { Age: '120' } })],
    ['OK', () => Response.json(fixture.catalog, { headers: { Age: '0' } })],
    ['INVALID', () => Response.json(fixture.catalog, { headers: { Age: '0, 120' } })],
    ['INVALID', () => Response.json({ challenges: [{ title: 'private detail' }] })],
    ['INVALID', () => new Response('private detail')],
    ['UNAVAILABLE', () => { throw new Error('private detail'); }],
  ]) {
    const result = await catalogStatus(reply ? { ...catalogEnv, CTF_SITE: { fetch: reply } } : {});
    assert.equal(result.version, 1);
    assert.equal(result.target, 'CTF_SITE/api/ticket-challenges');
    assert.ok(Number.isFinite(Date.parse(result.observedAt)));
    assert.equal(result.code, code);
    assert.ok(result.nextAction.length > 0);
    assert.equal(result.count, code === 'OK' ? 1 : null);
    assert.doesNotMatch(JSON.stringify(result), /test-catalog-key|private detail|Example|synthetic/);
  }
});

const choices = Array.from({ length: 28 }, (_, i) => ({
  id: 'id-' + i, title: 'Challenge ' + i, category: 'Misc',
}));

test('reject ambiguous catalog rows before offering a private choice', async t => {
  const calls = captureRequests(t);
  const [first] = choices;
  let rows;
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async () => Response.json({ challenges: rows }));
  for (const bad of [{ ...first, title: 'private detail' }, { ...first, id: 'id-0:other' },
    { ...first, id: 'x'.repeat(78) }, { id: 'valid', title: '  ' }]) {
    rows = [...choices, bad];
    assert.equal((await catalogStatus(catalogEnv)).code, 'INVALID');
    const ack = await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['modify_challenge']);
    assert.equal(ack.data.flags, 64);
    const reply = calls.at(-1);
    assert.equal(reply.method, 'PATCH');
    assert.deepEqual(reply.body.components, []);
    assert.match(reply.body.content, /unavailable/);
    assert.doesNotMatch(JSON.stringify(reply.body), /private detail|id-0/);
  }
  assert.equal(calls.length, 4);
});

test('malformed picker and edit IDs cannot open an unrelated ticket', async t => {
  const calls = captureRequests(t);
  const reads = t.mock.method(catalogEnv.CTF_SITE, 'fetch', async () => Response.json({ challenges: choices }));
  for (const [type, customId, values] of [
    [3, 'published_challenge', []],
    [3, 'published_challenge', 'x'],
    [3, 'published_challenge', ['id-0', 'id-1']],
    [3, 'published_challenge', ['id-0:other']],
    [5, 'modal_modify_challenge:', []],
    [5, 'modal_modify_challenge:id-0:other', []],
  ]) {
    const result = await interact(type, customId, author, {}, catalogEnv, values);
    assert.equal(result.type, 4);
    assert.equal(result.data.flags, 64);
    assert.match(result.data.content, /choose again/);
  }
  const modal = await interact(3, 'published_challenge', author, {}, catalogEnv, ['x'.repeat(77)]);
  assert.equal(modal.data.custom_id.length, 100);
  assert.equal(reads.mock.callCount(), 0);
  assert.deepEqual(calls, []);
});

function mockCatalog(t, entries, status = 200) {
  const calls = [];
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async (url, options) => {
    calls.push({ url, options });
    assert.equal(url, 'https://ehekatl-ctf.polo1st2023.workers.dev/api/ticket-challenges');
    assert.equal(options.headers.Authorization, 'Bearer test-catalog-key');
    assert.equal(options.redirect, 'manual');
    assert.equal(options.body, undefined);
    return Response.json({ challenges: entries }, { status });
  });
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    assert.equal(new URL(url).hostname, 'discord.com');
    return Response.json({ id: 'thread' });
  });
  return calls;
}

test('modify offers a private paged website catalog; selection opens a form tied to the challenge ID', async t => {
  const calls = mockCatalog(t, choices);
  const open = await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['modify_challenge']);
  assert.deepEqual(open, { type: 5, data: { flags: 64 } });
  const first = JSON.parse(calls.at(-1).options.body);
  assert.equal(first.components[0].components[0].options.length, 25);
  assert.equal(first.components[1].components[0].disabled, true);
  assert.deepEqual(await interact(3, 'catalog_page:1', author, {}, catalogEnv), { type: 6 });
  const last = JSON.parse(calls.at(-1).options.body);
  assert.equal(last.components[0].components[0].options[2].value, 'id-27');
  assert.equal(last.components[1].components[1].disabled, true);
  const modal = await interact(3, 'published_challenge', author, {}, catalogEnv, ['id-27']);
  assert.equal(modal.data.custom_id, 'modal_modify_challenge:id-27');
  assert.ok(!JSON.stringify(modal.data.components).includes('title_cat'));
  await interact(5, modal.data.custom_id, author, { change_scope: 'Hints', reason: 'Fixture', repo_link: sample.repo_link }, catalogEnv);
  const message = calls.find(c => c.url.endsWith('/channels/thread/messages'));
  const embed = JSON.parse(message.options.body).embeds[0];
  assert.equal(embed.title, '[Edit] Challenge 27');
  assert.ok(embed.fields.some(f => f.name === 'Challenge ID' && f.value === 'id-27'));
});

test('empty lists and withdrawn challenges do not create tickets', async t => {
  const calls = mockCatalog(t, []);
  await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['modify_challenge']);
  assert.deepEqual(JSON.parse(calls.at(-1).options.body).components, []);
  t.mock.method(console, 'error', () => {});
  const selected = await interact(3, 'published_challenge', author, {}, catalogEnv, ['id-7']);
  await interact(5, selected.data.custom_id, author, {}, catalogEnv);
  assert.match(JSON.parse(calls.at(-1).options.body).content, /no longer published/);
  assert.ok(!calls.some(c => c.url.endsWith('/threads')));
});

test('catalog errors are visible and other guilds cannot request the feed', async t => {
  const calls = mockCatalog(t, [], 503);
  const denied = await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['modify_challenge'], 'other');
  assert.equal(denied.data.flags, 64);
  assert.equal(calls.length, 0);
  await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['modify_challenge']);
  assert.match(JSON.parse(calls.at(-1).options.body).content, /unavailable/);
});

const difficulties = ['1 star / 50 pts', '2 stars / 100 pts', '3 stars / 200 pts', '4 stars / 300 pts', '5 stars / 500 pts'];
const hintModes = ['Guided Hints', 'Independent Hints'];

const exampleCategories = ['Synthetic A', 'Misc', 'Synthetic B'];
const details = { title: 'Synthetic test', category: 'Synthetic B', custom_tags: 'Maps, images',
  difficulty: difficulties[0], hint_mode: hintModes[0] };

test('first page shows the picked category and optional comma-separated tags', () => {
  const rows = challengeDetailsModal('Misc', 'fixture').components;
  assert.deepEqual(rows.map(row => row.label), ['Challenge Title', undefined, 'Custom Tags', 'Difficulty', 'Hints']);
  assert.deepEqual(rows[1], { type: 10, content: '**Category**\nMisc' });
  assert.equal(rows[0].component.type, 4);
  assert.equal(rows[2].component.type, 4);
  assert.equal(rows[2].component.required, false);
  assert.match(rows[2].description, /commas/);
  for (const [row, choices] of [[rows[3], difficulties], [rows[4], hintModes]]) {
    assert.equal(row.component.type, 3);
    assert.equal(row.component.required, true);
    assert.equal(row.component.min_values, 1);
    assert.equal(row.component.max_values, 1);
    assert.deepEqual(row.component.options, choices.map(choice => ({ label: choice, value: choice })));
  }
});

async function firstPage(fields, message) {
  const picker = {
    ...(message || {}),
    flags: 64,
    components: [...(message?.components || []), { type: 1, components: [{
      type: 3, custom_id: 'new_category:author',
      options: exampleCategories.map(value => ({ label: value, value })),
    }] }],
  };
  const modal = await interact(3, 'new_category:author', author, {}, catalogEnv, [fields.category], 'test-guild', picker);
  assert.equal(modal.type, 9);
  const rows = modal.data.components.filter(row => row.component).map(({ component: { type, custom_id } }) => ({
    type: 18, component: { type, custom_id, ...(type === 3 ? { values: [fields[custom_id]] } : { value: fields[custom_id] || '' }) },
  }));
  return interact(5, modal.data.custom_id, author, rows, catalogEnv, [], 'test-guild', picker);
}

for (const [index, format] of ['N/A', 'ehekatl{}', 'Other{sample}', 'Format: ehekatl{}', 'ALT{Mixed-case 1}'].entries()) {
  test('new challenge accepts ' + difficulties[index] + ' and posts its form values privately', async t => {
    const calls = captureRequests(t);
    const fields = { ...details, difficulty: difficulties[index], hint_mode: hintModes[index % 2],
      custom_tags: index % 2 ? ' MAPS, maps, ,  two   words, Synthetic B' : '' };
    const { data: draft } = await firstPage(fields);
    assert.equal(draft.flags, 64);
    assert.deepEqual(calls, []);
    const next = draft.components[0].components.find(button => button.label === 'Continue');
    const form = await interact(3, next.custom_id, author, {}, catalogEnv, [], 'test-guild', draft);
    assert.equal(form.type, 9);
    const [attachment, flag] = form.data.components;
    assert.equal(attachment.component.required, false);
    assert.equal(flag.component.placeholder, 'Format: ehekatl{}');
    assert.match(flag.description, /N\/A/);
    const entry = { ...fields, flag_format: format, attachment_folder: index % 2 ? 'https://example.invalid/folder' : '' };
    const rows = form.data.components.map(({ component: { type, custom_id } }) => ({
      type: 18, component: { type, custom_id, value: entry[custom_id] },
    }));
    const ack = await interact(5, form.data.custom_id, author, rows, catalogEnv, [], 'test-guild', draft);
    assert.deepEqual(ack, { type: 6 });
    assert.equal(calls[0].body.type, 12);
    assert.deepEqual(calls.map(call => new URL(call.url).hostname), ['discord.com', 'discord.com', 'discord.com']);
    const embed = calls[1].body.embeds[0];
    assert.equal(embed.title, '[New] Synthetic test');
    const summary = Object.fromEntries(embed.fields.map(({ name, value }) => [name, value]));
    assert.equal(summary.Category, fields.category);
    assert.equal(summary['Custom Tags'], index % 2 ? 'MAPS, two words' : undefined);
    assert.deepEqual(calls[2].body.components, []);
    assert.equal(summary['Difficulty / Points'], difficulties[index]);
    assert.equal(summary['Attachment Folder Link (Google Drive)'], entry.attachment_folder || 'Not provided');
    assert.equal(summary['Flag Format'], format);
    assert.equal(summary.Hints, entry.hint_mode);
    assert.equal(summary['Pre-check passed'].split('\n').length, 4);
    assert.match(summary['Pre-check passed'], format === 'N/A' ? /withhold/ : /Flag format recognized/);
  });
}

test('in-flight v1.0.1 submission flags invalid score pair, attachment, flag shape and hint mode in the private checklist', async t => {
  const calls = captureRequests(t);
  await interact(5, 'modal_new_challenge_v2', author, {
    title_cat: 'Synthetic test', difficulty: '1 star / 500 pts', attachment_folder: 'file:///example',
    flag_format: 'missing-braces', hint_mode: 'Some text',
  });
  const result = calls[1].body.embeds[0].fields.at(-1);
  assert.equal(result.name, 'Pre-check needs attention');
  assert.equal(result.value.match(/❌/g).length, 4);
});

test('tag rules match the website and the creator can correct a private draft', async t => {
  const calls = captureRequests(t);
  for (const [category, custom_tags, allowed] of [
    ['Synthetic B', '1, 2, 3, 4, 5', false], ['Misc', '1, 2, 3, 4, 5', true],
    ['Misc', '1, 2, 3, 4, 5, 6', false], ['Misc', 'x'.repeat(41), false],
    ['Misc', 'misc, MISC, ,', true], ['Misc', 'café, cafe\u0301', true],
  ]) {
    const { data: draft } = await firstPage({ ...details, category, custom_tags });
    assert.equal(draft.components[0].components.some(b => b.label === 'Continue'), allowed);
    if (!allowed) {
      assert.match(draft.content, /up to/);
      const edit = await firstPage({ ...details, custom_tags: '' }, draft);
      assert.equal(edit.type, 7);
      assert.ok(edit.data.components[0].components.some(b => b.label === 'Continue'));
    }
  }
  assert.deepEqual(calls, []);
});

test('category outage defers privately, retries once, and offers Retry', async t => {
  const calls = captureRequests(t);
  let reads = 0;
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async (url, options) => {
    reads++;
    assert.equal(url, 'https://ehekatl-ctf.polo1st2023.workers.dev/');
    assert.deepEqual(options.headers, { Accept: 'text/html' });
    assert.equal(options.body, undefined);
    return new Response(null, { status: 503 });
  });
  const denied = await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['new_challenge'], 'other');
  assert.equal(denied.data.flags, 64);
  assert.equal(reads, 0);
  const ack = await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['new_challenge']);
  assert.deepEqual(ack, { type: 5, data: { flags: 64 } });
  assert.equal(reads, 2);
  const failed = calls.at(-1).body;
  assert.match(failed.content, /unavailable.*Retry/);
  const retry = failed.components[0].components[0];
  assert.equal(retry.label, 'Retry');
  assert.equal((await interact(3, retry.custom_id, author, {}, catalogEnv)).data.flags, 64);
  assert.equal(reads, 4);
  assert.ok(calls.every(call => call.method === 'PATCH'));
});

test('category picker recovers from a 503 and carries Misc into the draft without another read', async t => {
  const calls = captureRequests(t);
  let reads = 0;
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async () => ++reads === 1
    ? new Response(null, { status: 503 })
    : new Response('<ul><li>Crypto</li><li>Misc</li></ul>', { headers: { 'Content-Type': 'text/html' } }));
  class FixtureHTMLRewriter {
    on(selector, handler) {
      assert.equal(selector, '.journal-body ul.inventory > li');
      this.handler = handler;
      return this;
    }
    transform(response) {
      for (const text of ['Crypto', 'Misc']) {
        let end;
        this.handler.element({ onEndTag: callback => { end = callback; } });
        this.handler.text({ text });
        end();
      }
      return response;
    }
  }
  globalThis.HTMLRewriter = FixtureHTMLRewriter;
  t.after(() => { delete globalThis.HTMLRewriter; });
  const ack = await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['new_challenge']);
  assert.equal(ack.type, 5);
  const picker = { flags: 64, ...calls.at(-1).body };
  const menu = picker.components[0].components[0];
  const modal = await interact(3, menu.custom_id, author, {}, catalogEnv, ['Misc'], 'test-guild', picker);
  assert.equal(modal.type, 9);
  assert.equal(modal.data.components[1].content, '**Category**\nMisc');
  assert.ok(modal.data.custom_id.length <= 100);
  const fields = { ...details, category: 'Crypto' };
  const saved = await interact(5, modal.data.custom_id, author, fields, catalogEnv, [], 'test-guild', picker);
  assert.equal(saved.data.embeds[0].fields.find(field => field.name === 'Category').value, 'Misc');
  const wrongOwner = await interact(5, modal.data.custom_id, reviewer, fields, catalogEnv, [], 'test-guild', picker);
  assert.match(wrongOwner.data.content, /selected category is unavailable/);
  assert.equal(reads, 2);
  assert.equal(calls.length, 1);
});

test('catalog retry during submission produces exactly one Discord ticket', async t => {
  const calls = captureRequests(t);
  let reads = 0;
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async () => ++reads === 1
    ? new Response(null, { status: 503 })
    : Response.json({ challenges: choices }));
  await interact(5, 'modal_modify_challenge:id-7', author,
    { change_scope: 'Hints', reason: 'Synthetic', repo_link: sample.repo_link }, catalogEnv);
  assert.equal(reads, 2);
  assert.equal(calls.filter(call => call.url.endsWith('/threads')).length, 1);
  assert.equal(calls.filter(call => call.url.endsWith('/messages')).length, 1);
});

test('unauthorized catalog is not retried and a persistent outage creates no ticket', async t => {
  const calls = captureRequests(t);
  const reads = [];
  let status = 401;
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async () => {
    reads.push(status);
    return new Response(null, { status });
  });
  await interact(3, 'ticket_type_select', author, {}, catalogEnv, ['modify_challenge']);
  assert.deepEqual(reads, [401]);
  assert.match(calls.at(-1).body.content, /unavailable.*try again/);
  status = 503;
  await interact(5, 'modal_modify_challenge:id-7', author, {}, catalogEnv);
  assert.deepEqual(reads, [401, 503, 503]);
  assert.match(calls.at(-1).body.content, /unavailable.*try again/);
  assert.ok(calls.every(call => call.method === 'PATCH'));
});

test('a final submission needs the creator’s private draft', async t => {
  const calls = captureRequests(t);
  const { data: draft } = await firstPage(details);
  for (const [member, message] of [[reviewer, draft], [author, undefined], [author, { ...draft, flags: 0 }]]) {
    const denied = await interact(5, 'modal_new_challenge_v3:author', member, {}, catalogEnv, [], 'test-guild', message);
    assert.equal(denied.data.flags, 64);
  }
  assert.deepEqual(calls, []);
});

test('website readers reject redirects and restrict the catalog credential to the exact endpoint', async t => {
  const requests = [];
  t.mock.method(catalogEnv.CTF_SITE, 'fetch', async (url, options) => {
    requests.push([url, new Headers(options.headers).get('Authorization')]);
    assert.equal(options.redirect, 'manual');
    assert.equal(options.method ?? 'GET', 'GET');
    return Response.redirect('https://elsewhere.invalid/', 307);
  });
  await assert.rejects(websiteCategories(catalogEnv), /Category page unavailable/);
  await assert.rejects(publishedChallenges(catalogEnv), /Ticket catalog is unavailable/);
  assert.deepEqual(requests, [
    ['https://ehekatl-ctf.polo1st2023.workers.dev/', null],
    ['https://ehekatl-ctf.polo1st2023.workers.dev/api/ticket-challenges', 'Bearer test-catalog-key'],
  ]);
});

test('a details modal already open before deployment can still be saved', async () => {
  const response = await interact(5, 'modal_new_challenge_details', author, { ...details, category: 'Misc' }, catalogEnv);
  assert.equal(response.data.embeds[0].fields.find(field => field.name === 'Category').value, 'Misc');
});
