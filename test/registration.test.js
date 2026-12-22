import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

test('command preview is offline, contains the exact replacement and needs no credentials', () => {
  const result = spawnSync(process.execPath, ['scripts/register-commands.js', '--preview'], { env: {}, encoding: 'utf8' });
  assert.equal(result.status, 0);
  const plan = JSON.parse(result.stdout);
  assert.equal(plan.target, 'ctf-ticket-bot/guild-commands');
  assert.equal(plan.operation, 'replace-all');
  assert.deepEqual(plan.commands.map(c => [c.name, c.default_member_permissions]), [['ticket', undefined], ['ticket-panel', '32']]);
  assert.ok(Number.isFinite(Date.parse(plan.observedAt)));
  assert.equal(result.stderr, '');
});

test('preview and registration share the same command payload, with no remote traffic', async t => {
  const calls = [];
  const logs = [];
  t.mock.method(globalThis, 'fetch', async (_, { method, body }) => {
    calls.push({ method, body: JSON.parse(body) });
    return Response.json([]);
  });
  t.mock.method(console, 'log', line => logs.push(line));
  const original = process.argv;
  const env = process.env;
  try {
    process.env = { DISCORD_APPLICATION_ID: 'fixture', DISCORD_BOT_TOKEN: 'fixture', DISCORD_GUILD_ID: 'fixture' };
    process.argv = [process.execPath, 'register-commands.js', '--preview'];
    await import('../scripts/register-commands.js?preview');
    assert.equal(calls.length, 0);
    assert.doesNotMatch(logs[0], /fixture/);
    const plan = JSON.parse(logs[0]);
    process.argv.pop();
    await import('../scripts/register-commands.js?apply');
    assert.deepEqual(calls, [{ method: plan.method, body: plan.commands }]);
  } finally {
    process.argv = original;
    process.env = env;
  }
});
