import { TEAMS } from "./teams";
import { mulberry32, hashString } from "./rng";

const KEY = "dribble-daily";

export interface DailyResult {
  date: string;
  teamId: string;
  teamName: string;
  seed: number;
  round: string;
  grid: string;
  score: string;
  streak: number;
  best: string;
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function todayLabel(): string {
  const d = new Date();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function dailySeed(): number {
  return hashString(todayKey()) >>> 0;
}

export function dailyTeam(): { id: string; name: string; seed: number } {
  const rng = mulberry32(dailySeed());
  const mids = TEAMS.filter((t) => t.prestige >= 45 && t.prestige <= 62);
  const pick = mids[Math.floor(rng() * mids.length)] ?? TEAMS[0]!;
  const seed = 10 + Math.floor(rng() * 5);
  return { id: pick.id, name: pick.name, seed };
}

export function loadDaily(): DailyResult | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, DailyResult>;
    return all[todayKey()] ?? null;
  } catch { return null; }
}

export function saveDaily(result: Omit<DailyResult, "streak" | "best">): DailyResult {
  const raw = localStorage.getItem(KEY);
  const all: Record<string, DailyResult> = raw ? JSON.parse(raw) : {};
  const prev = Object.values(all).sort((a, b) => b.date.localeCompare(a.date))[0];
  const streak = prev && isYesterday(prev.date) ? (prev.streak ?? 0) + 1 : 1;
  const best = better(result.round, prev?.best ?? "");
  const full: DailyResult = { ...result, streak, best };
  all[todayKey()] = full;
  localStorage.setItem(KEY, JSON.stringify(all));
  return full;
}

function isYesterday(d: string): boolean {
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const key = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
  return d === key;
}

const ORDER = ["Round of 64", "Round of 32", "Sweet 16", "Elite Eight", "Final Four", "National Champs"];
function better(a: string, b: string): string {
  return ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b;
}

export function shareText(r: DailyResult): string {
  return `DRIBBLE Daily · ${todayLabel()}\n#${r.seed} ${r.teamName} — ${r.round}\n${r.grid} (${r.score})\nplaydribble.app`;
}
