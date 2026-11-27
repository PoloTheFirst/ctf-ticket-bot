export const DISCORD_API = 'https://discord.com/api/v10';

export async function updateInteractionReply(env, interaction, message) {
  const url = `${DISCORD_API}/webhooks/${env.DISCORD_APPLICATION_ID}/${interaction.token}/messages/@original`;
  const response = await fetch(url, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message),
  });
  if (!response.ok) throw new Error('Discord could not update the response (' + response.status + ').');
}
