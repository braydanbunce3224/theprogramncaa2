import { TEAMS } from "./teams";
import { hashString } from "./rng";

const KEY = "dribble-daily";
const PICKS_KEY = "dribble-daily-picks";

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

export type Plan = "straight" | "slow" | "threes" | "press";
export type Style = "tempo" | "rim" | "careless" | "disciplined";

export interface Opp {
  id: string;
  name: string;
  seed: number;
  style: Style;
  line: string;
  counter: Plan;
}

const STYLES: { style: Style; line: string; counter: Plan }[] = [
  { style: "tempo", line: "Wants to run. Lives in transition.", counter: "slow" },
  { style: "rim", line: "Walls off the rim. Nothing easy inside.", counter: "threes" },
  { style: "careless", line: "Loose with the ball against pressure.", counter: "press" },
  { style: "disciplined", line: "Disciplined. Punishes every gamble.", counter: "straight" },
];

export const PLANS: { id: Plan; label: string; hint: string }[] = [
  { id: "straight", label: "Play it straight", hint: "No adjustments." },
  { id: "slow", label: "Shorten the game", hint: "Fewer possessions." },
  { id: "threes", label: "Let it fly", hint: "Live from outside." },
  { id: "press", label: "Press them", hint: "Force turnovers." },
];

const ROUNDS = ["Round of 64", "Round of 32", "Sweet 16", "Elite Eight", "Final Four", "National title game"];

const PATHS: Record<number, number[]> = {
  10: [2, 3, 1],
  11: [3, 2, 1],
  12: [4, 1, 2],
  13: [5, 1, 2],
  14: [6, 2, 1],
};

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function todayLabel(): string {
  const d = new Date();
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function dailyTeam(): { id: string; name: string; seed: number } {
  const rng = mulberry(hashString(todayKey()));
  const mids = TEAMS.filter((t) => t.prestige >= 45 && t.prestige <= 62);
  const pick = mids[Math.floor(rng() * mids.length)] ?? TEAMS[0]!;
  const seed = 10 + Math.floor(rng() * 5);
  return { id: pick.id, name: pick.name, seed };
}

export function dailyBracket(): Opp[] {
  const team = dailyTeam();
  const date = todayKey();
  const board = [...TEAMS].filter((t) => t.id !== team.id).sort((a, b) => b.prestige - a.prestige);
  const path = PATHS[team.seed] ?? [2, 3, 1];
  const seeds = [17 - team.seed, ...path, 1, 1];
  const used = new Set<string>();
  return seeds.map((seed, i) => {
    const lo = (seed - 1) * 4;
    const hi = seed * 4;
    const pool = board.slice(lo, hi).filter((t) => !used.has(t.id));
    const rng = mulberry(hashString(`${date}-opp-${i}`));
    const pick = pool[Math.floor(rng() * pool.length)] ?? board[i]!;
    used.add(pick.id);
    const style = STYLES[Math.floor(rng() * STYLES.length)]!;
    return { id: pick.id, name: pick.name, seed, ...style };
  });
}

export function dailyRoll(date: string, round: number): number {
  return mulberry(hashString(`${date}-${round}`))();
}

export function roundResult(date: string, round: number, mySeed: number, oppSeed: number, plan: Plan, counter: Plan): { win: boolean; score: string; margin: number } {
  const rng = mulberry(hashString(`${date}-${round}`));
  const roll = rng();
  let p = 1 / (1 + Math.exp(0.1 * (mySeed - oppSeed)));
  if (plan === counter) p += 0.10;
  else if (plan === "slow" || plan === "threes") p += mySeed > oppSeed ? 0.02 : -0.03;
  else if (plan === "press") p -= 0.03;
  p = Math.max(0.03, Math.min(0.97, p));
  const win = roll < p;
  const margin = Math.min(24, 1 + Math.round(Math.abs(p - roll) * 40));
  const base = plan === "slow" ? 60 : plan === "threes" ? 72 : plan === "press" ? 74 : 67;
  const pts = base + Math.floor(rng() * 11) - 5 + (win ? 4 : -4);
  const opp = pts - (win ? margin : -margin);
  const score = win ? `${pts}-${opp}` : `${opp}-${pts}`;
  return { win, score, margin };
}

export function loadDaily(): DailyResult | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const all = JSON.parse(raw) as Record<string, DailyResult>;
    return all[todayKey()] ?? null;
  } catch { return null; }
}

export function loadPicks(): Plan[] {
  try {
    const raw = localStorage.getItem(PICKS_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, Plan[]>;
    return all[todayKey()] ?? [];
  } catch { return []; }
}

export function savePicks(picks: Plan[]) {
  const raw = localStorage.getItem(PICKS_KEY);
  const all: Record<string, Plan[]> = raw ? JSON.parse(raw) : {};
  all[todayKey()] = picks;
  localStorage.setItem(PICKS_KEY, JSON.stringify(all));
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
  return d === `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
}

const ORDER = ["Round of 64", "Round of 32", "Sweet 16", "Elite Eight", "Final Four", "National title game", "National Champs"];
export function better(a: string, b: string): string {
  return ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b;
}

export function shareText(r: DailyResult): string {
  return `DRIBBLE Daily · ${todayLabel()}\n#${r.seed} ${r.teamName} — ${r.round}\n${r.grid} (${r.score})\nplaydribble.app`;
}

function mulberry(a: number) {
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export { ROUNDS };
