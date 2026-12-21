export const DISCORD_INVITE_URL = "https://discord.gg/YOUR_INVITE_HERE";

export function discordReady(): boolean {
  return Boolean(DISCORD_INVITE_URL) && !DISCORD_INVITE_URL.includes("YOUR_INVITE_HERE");
}
