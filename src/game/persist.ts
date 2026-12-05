import type { Award, GameResult, GameSlot, GameState, Player, Recruit, Transfer } from "./types";
import { SAVE_VERSION } from "./types";
import { hydrateState } from "./develop";
import { identityName } from "./engine-util";
import { restorePack } from "./names";

export const SAVE_VERSION = 7;

const KEY = "dribble-2026.save.v7";
const INDEX_KEY = "dribble-2026.index";
const SLOT_PREFIX = "dribble-2026.slot.";
const TUTORIAL_KEY = "dribble-2026.tutorial";

export const MAX_MANUAL = 8;

function slotKey(id: string): string {
  return SLOT_PREFIX + id;
}

function storage(): Storage | null {
  if (cached !== undefined) return cached;
  try {
    const s = window.localStorage;
    try {
      s.setItem("__dribble_probe", "1");
      s.removeItem("__dribble_probe");
    } catch {
      cached = null;
      return null;
    }
    cached = s;
    return s;
  } catch {
    cached = null;
    return null;
  }
}

function isDesktop(): boolean {
  return Boolean((window as any).desktop);
}

function encode(state: GameState): string {
  return JSON.stringify(state);
}

function packText(state: GameState): string {
  return encode(state);
}

function parseStored(raw: string): GameState | null {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function tryHydrate(raw: string | null | undefined): GameState | null {
  if (!raw) return null;
  try {
    const parsed = parseStored(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return hydrateSave(parsed as GameState);
  } catch (e) {
    console.error(e);
    return null;
  }
}

function hydrateSave(parsed: GameState): GameState {
  if (!parsed || typeof parsed !== "object") throw new Error("Empty save.");
  const filled = {
    ...parsed,
    liveGame: parsed.liveGame ?? null,
    lastPresserWeek: parsed.lastPresserWeek ?? -9,
    recentQuestionIds: parsed.recentQuestionIds ?? [],
    namePack: parsed.namePack ?? null,
    settings: parsed.settings ?? {},
    history: parsed.history ?? { titles: 0, log: [] },
    contract: parsed.contract ?? null,
    contractReview: parsed.contractReview ?? null,
    draft: parsed.draft ?? null,
    selection: parsed.selection ?? null,
    reportCard: parsed.reportCard ?? null,
    offseasonReport: parsed.offseasonReport ?? null,
    camp: parsed.camp ?? null,
    portal: parsed.portal ?? null,
    awards: parsed.awards ?? [],
    proHistory: parsed.proHistory ?? [],
    snake: parsed.snake ?? null,
    retired: parsed.retired ?? false,
    identity: parsed.identity ?? null,
    coachSkills: parsed.coachSkills ?? null,
    adHeat: parsed.adHeat ?? 60,
    fanMood: parsed.fanMood ?? 60,
    donorMood: parsed.donorMood ?? 60,
    potw: parsed.potw ?? [],
    podcasts: parsed.podcasts ?? [],
    recordBook: parsed.recordBook ?? { teamId: parsed.playerTeamId, allW: 0, allL: 0, titles: 0, longestHome: 0 },
  } as GameState;
  return hydrateState(filled);
}

function metaOf(state: GameState, id: string, name: string, auto: boolean): SaveMeta {
  const t = state.teams[state.playerTeamId];
  return {
    id,
    name,
    updatedAt: Date.now(),
    season: state.season,
    wins: t?.wins ?? 0,
    losses: t?.losses ?? 0,
    coach: identityName(state.identity) || "Coach",
    auto,
  };
}

function readIndex(): SaveMeta[] {
  const s = storage();
  if (!s) return [];
  try {
    const raw = s.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeIndex(next: SaveMeta[]) {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(INDEX_KEY, JSON.stringify(next));
  } catch (e) {
    if (!quotaError(e)) throw e;
    // fallback handled elsewhere
  }
}

function readRaw(id: string): string | null {
  const key = slotKey(id);
  if (bodies.has(key)) return bodies.get(key) ?? null;
  const s = storage();
  return s?.getItem(key) ?? null;
}

function putSlot(id: string, name: string, state: GameState, auto: boolean) {
  const s = storage();
  if (!s && !idbOn) throw new Error("Storage is blocked on this device.");
  const key = slotKey(id);
  const commitIndex = () => {
    const next = [metaOf(state, id, name, auto), ...readIndex().filter((m) => m.id !== id)].sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );
    writeIndex(next);
  };
  if (idbOn && putIdb(key, encode(state), state)) {
    if (auto) mirrorLocal(key, state);
    commitIndex();
    return;
  }
  if (!s) throw new Error("Storage is blocked on this device.");
  const payload = packText(state);
  const commit = () => {
    s.setItem(key, payload);
    bodies.set(key, payload);
    commitIndex();
  };
  try {
    commit();
    return;
  } catch (e) {
    if (!quotaError(e)) throw e;
  }
  try {
    s.removeItem(key);
  } catch {
    /* ignore */
  }
  try {
    commit();
    return;
  } catch (e) {
    if (!quotaError(e)) throw e;
  }
  while (dropOldestManual(id)) {
    try {
      commit();
      return;
    } catch (e) {
      if (!quotaError(e)) throw e;
    }
  }
  throw new Error(ROOM);
}

export function listSaves(): SaveMeta[] {
  const raw = isDesktop()
    ? [...desktopIndex]
    : readIndex();
  const live = raw.map((m) => {
    const body = isDesktop() ? desktopBodies.get(m.id) : readRaw(m.id);
    if (!body) return { ...m, needsRepair: true, name: `${m.name} · Needs repair` };
    const state = tryHydrate(body);
    if (!state) return { ...m, needsRepair: true, name: `${m.name} · Needs repair` };
    return m;
  }).filter((m) => m.id !== "backup" || !m.needsRepair);
  return live.sort((a, b) => Number(b.auto) - Number(a.auto) || b.updatedAt - a.updatedAt);
}

function loadCandidates(id: string): GameState | null {
  const s = storage();
  const key = slotKey(id);
  const raws = [
    readRaw(id),
    s?.getItem(key) ?? null,
    id === "auto" ? s?.getItem(KEY) ?? null : null,
    id === "auto" ? s?.getItem("hoops-hero.save.v7") ?? null : null,
  ];
  const seen = new Set<string>();
  for (const raw of raws) {
    if (!raw || seen.has(raw)) continue;
    seen.add(raw);
    const state = tryHydrate(raw);
    if (state) return state;
  }
  return null;
}

export function loadSave(): GameState | null {
  if (isDesktop()) return tryHydrate(desktopBodies.get("auto") ?? null);
  return loadCandidates("auto");
}

export function loadSlot(id: string): GameState | null {
  if (isDesktop()) return tryHydrate(desktopBodies.get(id) ?? null);
  return loadCandidates(id);
}

export function keepBackup(state: GameState): void {
  try {
    putSlot("backup", "Last good autosave", state, true);
    // Ensure the body is immediately readable even if IDB is still settling.
    const key = slotKey("backup");
    const raw = readRaw("backup");
    if (!raw || !tryHydrate(raw)) {
      const payload = packText(state);
      bodies.set(key, payload);
      try { storage()?.setItem(key, payload); } catch { /* ignore */ }
    }
  } catch (e) { console.error(e); }
}

export function writeSave(state: GameState): boolean {
  if (isDesktop() && window.desktop) {
    try {
      const careerId = (state as any).identity?.id || state.playerTeamId || "career";
      const payload = packText(state);
      window.desktop.autosave(careerId, payload).catch(console.error);
      window.desktop.writeSave("auto", payload).catch(console.error);
      const meta = metaOf(state, "auto", "Autosave", true);
      desktopIndex = [meta, ...desktopIndex.filter((m) => m.id !== "auto")];
      desktopBodies.set("auto", payload);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }
  try {
    const s = storage();
    if (!s) return false;
    const persist = (st: GameState) => {
      putSlot("auto", "Autosave", st, true);
    };
    try {
      persist(state);
      return true;
    } catch {
      try {
        persist({
          ...state,
          news: (state.news ?? []).slice(0, 6),
          mail: (state.mail ?? []).slice(0, 8),
          liveGame: state.liveGame ? { ...state.liveGame, log: [] } : null,
        });
        return true;
      } catch (e) {
        console.error(e);
        return false;
      }
    }
  } catch (e) {
    console.error(e);
    return false;
  }
}

export function saveNamed(state: GameState, name: string): { ok: boolean; error?: string } {
  try {
    putSlot(crypto.randomUUID?.() ?? String(Date.now()), name, state, false);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export function deleteSlot(id: string) {
  const key = slotKey(id);
  bodies.delete(key);
  try { storage()?.removeItem(key); } catch { /* */ }
  const next = readIndex().filter((m) => m.id !== id);
  writeIndex(next);
}

export function whenSavesReady(): Promise<void> {
  return readyP ?? Promise.resolve();
}

export function setTutorialDone() {
  try { storage()?.setItem(TUTORIAL_KEY, "1"); } catch { /* */ }
}

export function tutorialDone(): boolean {
  try { return storage()?.getItem(TUTORIAL_KEY) === "1"; } catch { return false; }
}

export function readSaveText(): string | null {
  return storage()?.getItem(KEY) ?? null;
}

export function saveText(text: string): boolean {
  try {
    storage()?.setItem(KEY, text);
    return true;
  } catch {
    return false;
  }
}

// stubs for IDB / desktop so the rest of the file still type-checks
let cached: Storage | null | undefined;
const bodies = new Map<string, string>();
let db: IDBDatabase | null = null;
let dbPromise: Promise<IDBDatabase | null> | null = null;
let idbOn = false;
let readyP: Promise<void> | null = null;
let writeGen = 0;
const genByKey = new Map<string, number>();
const fromIdb = new Set<string>();
const desktopIndex: SaveMeta[] = [];
const desktopBodies = new Map<string, string>();

function putIdb(_key: string, _payload: string, _state: GameState): boolean { return false; }
function mirrorLocal(_key: string, _state: GameState) {}
function dropOldestManual(_keep: string): boolean { return false; }
function quotaError(e: unknown): boolean { return String(e).includes("Quota"); }

const ROOM = "Storage full. Delete an old save and try again.";

export type SaveMeta = {
  id: string;
  name: string;
  updatedAt: number;
  season: number;
  wins: number;
  losses: number;
  coach: string;
  auto?: boolean;
  needsRepair?: boolean;
};
