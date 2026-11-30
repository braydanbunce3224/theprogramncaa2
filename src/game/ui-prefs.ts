import type { GameState } from "./types";
import { carouselWaiting } from "./carousel";
import { nextYourGame } from "./engine";
import { isRivalryGame } from "./rivalry";

const KEY = "dribble-2026.ui";

export type SimSpeed = "slow" | "normal" | "fast";

export interface StopPrefs {
  recruit: boolean;
  injury: boolean;
  job: boolean;
  rival: boolean;
  tournament: boolean;
}

export interface UiPrefs {
  simSpeed: SimSpeed;
  highContrast: boolean;
  stop: StopPrefs;
}

const STOP: StopPrefs = { recruit: false, injury: false, job: false, rival: false, tournament: false };

export const DEFAULT_UI: UiPrefs = { simSpeed: "normal", highContrast: false, stop: STOP };

const listeners = new Set<() => void>();
let cache: UiPrefs | null = null;

function clean(raw: unknown): UiPrefs {
  const src = raw && typeof raw === "object" ? (raw as Partial<UiPrefs>) : {};
  const stop = src.stop && typeof src.stop === "object" ? src.stop : STOP;
  const speed = src.simSpeed === "slow" || src.simSpeed === "fast" ? src.simSpeed : "normal";
  return {
    simSpeed: speed,
    highContrast: Boolean(src.highContrast),
    stop: {
      recruit: Boolean(stop.recruit),
      injury: Boolean(stop.injury),
      job: Boolean(stop.job),
      rival: Boolean(stop.rival),
      tournament: Boolean(stop.tournament),
    },
  };
}

export function readUiPrefs(): UiPrefs {
  if (cache) return cache;
  if (typeof localStorage === "undefined") {
    cache = DEFAULT_UI;
    return cache;
  }
  try {
    cache = clean(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch {
    cache = DEFAULT_UI;
  }
  return cache;
}

export function writeUiPrefs(patch: Partial<Omit<UiPrefs, "stop">> & { stop?: Partial<StopPrefs> }) {
  const cur = readUiPrefs();
  const next = clean({ ...cur, ...patch, stop: { ...cur.stop, ...patch.stop } });
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* the career save is separate; a full disk should not block the gym */
  }
  for (const fn of listeners) fn();
}

export function subscribeUi(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function simDelay(): number {
  const speed = readUiPrefs().simSpeed;
  if (speed === "slow") return 280;
  if (speed === "fast") return 0;
  return 40;
}

const TOURNAMENT = new Set(["conference", "selection", "ncaa", "nit", "crown"]);

function jobWaiting(s: GameState) {
  return carouselWaiting(s) || Boolean(s.contractReview && !s.contractReview.resolved && (s.contractReview.decision === "fire" || s.contractReview.decision === "extend"));
}

/** Pause before the week is simmed, so a rival tip is not played through. */
export function haltBefore(state: GameState): string | null {
  if (!readUiPrefs().stop.rival) return null;
  const g = nextYourGame(state);
  if (!g || g.week !== state.week) return null;
  if (!isRivalryGame(g.homeId, g.awayId)) return null;
  return "a rival game";
}

/** Pause after a week when something new showed up. Does not rewrite the result. */
export function haltAfter(before: GameState, after: GameState): string | null {
  const stop = readUiPrefs().stop;
  if (stop.tournament && before.phase !== after.phase && TOURNAMENT.has(after.phase)) return "the tournament";
  if (stop.job && jobWaiting(after) && !jobWaiting(before)) return "a job offer";
  if (stop.injury) {
    const was = new Map(before.players.filter((p) => p.teamId === before.playerTeamId).map((p) => [p.id, p.injury?.weeksLeft ?? 0]));
    const hit = after.players.some((p) => p.teamId === after.playerTeamId && (p.injury?.weeksLeft ?? 0) > 0 && (was.get(p.id) ?? 0) === 0);
    if (hit) return "an injury";
  }
  if (stop.recruit) {
    if (after.flash && !before.flash) return "a recruit decision";
    const you = after.playerTeamId;
    const prev = new Map(before.recruits.map((r) => [r.id, r.committedTo]));
    const moved = after.recruits.some((r) => {
      const was = prev.get(r.id) ?? null;
      if (r.committedTo === was) return false;
      return r.committedTo === you || was === you || r.offers.includes(you) || Boolean(r.userOffered);
    });
    if (moved) return "a recruit decision";
  }
  return null;
}
