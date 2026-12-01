/** Desktop error log. No-ops on web. */
export function logError(err: unknown, context?: string) {
  if (typeof window === "undefined") return;
  const desktop = (window as any).desktop;
  const msg = err instanceof Error ? `${err.name}: ${err.message}\n${err.stack ?? ""}` : String(err);
  const line = `[${new Date().toISOString()}] ${context ?? ""}\n${msg}\n`;
  try {
    desktop?.appendLog?.(line);
  } catch {
    console.error(line);
  }
}

export function recentLog(): string {
  try {
    return (window as any).desktop?.readLog?.() ?? "";
  } catch {
    return "";
  }
}
