/**
 * Preview the guild command replacement offline with --preview.
 * To register explicitly, run:
 *   node --env-file=.dev.vars scripts/register-commands.js
 */

const commands = [
  {
    name: 'ticket',
    description: 'Open a CTF challenge review or platform support ticket',
    type: 1,
  },
  {
    name: 'ticket-panel',
    description: 'Post a permanent ticket launcher panel in this channel (Admins only)',
    type: 1,
    // Permission bit 32 = MANAGE_GUILD (Manage Server)
    default_member_permissions: '32',
  },
];

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--preview') {
  console.log(JSON.stringify({
    version: 1,
    target: 'ctf-ticket-bot/guild-commands',
    observedAt: new Date().toISOString(),
    method: 'PUT',
    operation: 'replace-all',
    commands,
  }, null, 2));
} else if (args.length) {
  console.error('Usage: node scripts/register-commands.js [--preview]');
  process.exitCode = 2;
} else {
  await register();
}

async function register() {
  const { DISCORD_APPLICATION_ID, DISCORD_BOT_TOKEN, DISCORD_GUILD_ID } = process.env;
  if (!DISCORD_APPLICATION_ID || !DISCORD_BOT_TOKEN || !DISCORD_GUILD_ID) {
    console.error('Set DISCORD_APPLICATION_ID, DISCORD_BOT_TOKEN and DISCORD_GUILD_ID before registering.');
    process.exitCode = 1;
    return;
  }

  const url = `https://discord.com/api/v10/applications/${DISCORD_APPLICATION_ID}/guilds/${DISCORD_GUILD_ID}/commands`;
  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bot ${DISCORD_BOT_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!res.ok) {
    console.error(`Failed to register commands (HTTP ${res.status}).`);
    process.exitCode = 1;
    return;
  }
  const data = await res.json();
  console.log(`Registered ${data.length} guild command(s).`);
}
