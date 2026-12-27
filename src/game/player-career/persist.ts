import type { PlayerCareerState } from "./types";

const KEY = "dribble-player-career-v1";

export function savePlayerCareer(state: PlayerCareerState) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

export function loadPlayerCareer(): PlayerCareerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1) return null;
    return parsed as PlayerCareerState;
  } catch { return null; }
}

export function hasPlayerCareer(): boolean {
  return Boolean(localStorage.getItem(KEY));
}

export function clearPlayerCareer() {
  localStorage.removeItem(KEY);
}

const WORLD_KEY = "dribble-player-career-world-v1";

export function saveCollegeWorld(w: unknown) {
  try { localStorage.setItem(WORLD_KEY, JSON.stringify(w)); } catch { /* ignore */ }
}
export function loadCollegeWorld(): unknown | null {
  try {
    const raw = localStorage.getItem(WORLD_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
export function clearCollegeWorld() {
  try { localStorage.removeItem(WORLD_KEY); } catch { /* ignore */ }
}
