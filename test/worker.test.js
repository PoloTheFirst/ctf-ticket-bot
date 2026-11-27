import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import worker from '../src/index.js';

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

async function interact(type, customId, member, fields = {}, config = env) {
  const background = [];
  const request = signedRequest({
    type, member, token: 'synthetic-token', channel_id: 'synthetic-thread',
    data: {
      custom_id: customId,
      components: Object.entries(fields).map(([id, value]) =>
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
