/**
 * Registers /ticket and /ticket-panel slash commands to a specific Discord server (Guild).
 * Guild commands update instantly. Run with:
 *   node --env-file=.dev.vars scripts/register-commands.js
 */

const APP_ID = process.env.DISCORD_APPLICATION_ID;
const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

if (!APP_ID || !BOT_TOKEN || !GUILD_ID) {
  console.error(
    'Missing required env vars. Make sure .dev.vars has DISCORD_APPLICATION_ID, DISCORD_BOT_TOKEN, and DISCORD_GUILD_ID.'
  );
  process.exit(1);
}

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

const url = `https://discord.com/api/v10/applications/${APP_ID}/guilds/${GUILD_ID}/commands`;

const res = await fetch(url, {
  method: 'PUT',
  headers: {
    Authorization: `Bot ${BOT_TOKEN}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(commands),
});

if (!res.ok) {
  const err = await res.text();
  console.error(`Failed to register commands (${res.status}):\n${err}`);
  process.exit(1);
}

const data = await res.json();
console.log(`Successfully registered ${data.length} command(s) in guild ${GUILD_ID}:`);
for (const cmd of data) {
  console.log(`  - /${cmd.name} (id: ${cmd.id})`);
}
