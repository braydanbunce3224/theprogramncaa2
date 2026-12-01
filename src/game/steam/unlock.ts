/**
 * Safe achievement unlocker.
 * No-ops on web or when Steam is unavailable.
 */
export async function unlockAchievement(id: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const desktop = (window as any).desktop;
  if (!desktop?.unlockAchievement) return false;
  try {
    const available = await desktop.steamAvailable?.();
    if (!available) return false;
    return await desktop.unlockAchievement(id);
  } catch {
    return false;
  }
}

export function unlockAchievementSync(id: string) {
  unlockAchievement(id).catch(() => {});
}
