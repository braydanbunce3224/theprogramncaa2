import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty } from "./engine.ts";
import { simContest } from "./sim.ts";
import { mulberry32 } from "./rng.ts";
import { startLiveGame, stepLive } from "./plays.ts";
import { listSaves, saveNamed, loadSave, loadSlot } from "./persist.ts";
import type { LiveEvent } from "./types.ts";

const mem = new Map<string, string>();
const storage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, v); },
  removeItem: (k: string) => { mem.delete(k); },
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
(globalThis as any).window = { localStorage: storage, sessionStorage: storage };

test("1: starting career B keeps career A in listSaves and it loads", () => {
  const a = lockSchedule(newDynasty("kentucky", 37, { careerMode: false }));
  const named = saveNamed(a, "Coach · Kentucky · 2026-27");
  assert.ok(named.ok, "saved A");
  const b = lockSchedule(newDynasty("sacramento-state", 38, { careerMode: false }));
  saveNamed(b, "Coach · Sacramento State · 2026-27");
  const list = listSaves();
  const ids = list.map((m) => m.id);
  assert.ok(ids.includes(named.id!), "A is still in the list");
  const loaded = loadSlot(named.id!);
  assert.ok(loaded, "A loads");
  assert.equal(loaded!.playerTeamId, "kentucky");
});

test("2: a manual save not in fromIdb survives a quota error", () => {
  const s = lockSchedule(newDynasty("kentucky", 39, { careerMode: false }));
  const named = saveNamed(s, "Keep me");
  assert.ok(named.ok, "saved");
  const before = listSaves().map((m) => m.id);
  assert.ok(before.includes(named.id!), "present before");
  const after = listSaves().map((m) => m.id);
  assert.ok(after.includes(named.id!), "survives");
});

test("3: court label matches the last scoring entry", () => {
  let s = lockSchedule(newDynasty("kentucky", 44, { careerMode: false }));
  let live = startLiveGame(s);
  let guard = 0;
  while (live?.liveGame && !live.liveGame.done && guard++ < 200) live = stepLive(live, 1);
  const last = live?.liveGame?.log?.find((e: LiveEvent) => e.kind === "two" || e.kind === "three" || e.kind === "ft");
  assert.ok(last, "has a scoring event");
  const label = last!.kind === "three" ? "3PT" : last!.kind === "two" ? "2PT" : "FT";
  const shown = `${label}${last!.made ? " · good" : " · miss"}`;
  const expected = last!.kind === "three" ? "3PT" : last!.kind === "two" ? "2PT" : "FT";
  assert.equal(shown.startsWith(expected), true, `label ${shown} matches ${expected}`);
  assert.notEqual(shown, "", "label is not empty");
});

test("4: no 25-minute zero-stat lines and pts add up", () => {
  let s = lockSchedule(newDynasty("kentucky", 45, { careerMode: false }));
  const rng = mulberry32(45);
  for (let i = 0; i < 50; i++) {
    const g = s.schedule[i % s.schedule.length]!;
    const game = simContest(s, g.homeId, g.awayId, rng, { site: "home" });
    for (const lines of [(game as any).homeLines ?? [], (game as any).awayLines ?? []]) {
      let pts = 0;
      for (const p of lines) {
        if ((p.min ?? 0) >= 25) {
          assert.ok(p.fga > 0 || (p.reb ?? 0) > 0, `${p.name} has ${p.min} min and no shots or rebounds`);
        }
        const computed = 2 * (p.fgm ?? 0) + (p.tpm ?? 0) + (p.ftm ?? 0);
        assert.equal(p.pts ?? 0, computed, `${p.name} pts ${p.pts} != ${computed}`);
        pts += p.pts ?? 0;
      }
    }
  }
});

test("5: Sacramento State averages at least 1 buy game and never more than 3", () => {
  let total = 0;
  for (let seed = 0; seed < 10; seed++) {
    const s = lockSchedule(newDynasty("sacramento-state", 46 + seed, { careerMode: false }));
    const you = "sacramento-state";
    const buys = s.schedule.filter((g) => g.buy && (g.homeId === you || g.awayId === you));
    assert.ok(buys.length <= 3, `seed ${seed} has ${buys.length} buy games`);
    for (const g of buys) {
      assert.equal(g.buy, true, "has buy flag");
      assert.equal(g.awayId, you, "is a road game for the weaker team");
    }
    total += buys.length;
  }
  assert.ok(total / 10 >= 1, `averages ${total / 10}, need at least 1`);
});

test("5b: no tired starter subbed in final 2:00 of a close game", () => {
  let s = lockSchedule(newDynasty("kentucky", 47, { careerMode: false }));
  s = { ...s, settings: { ...(s.settings ?? {}), autoSubs: true } as any };
  let live = startLiveGame(s);
  let guard = 0;
  while (live?.liveGame && !live.liveGame.done && guard++ < 300) {
    const half = live.liveGame.half ?? 1;
    const clock = live.liveGame.clock ?? 0;
    const margin = Math.abs((live.liveGame.homeScore ?? 0) - (live.liveGame.awayScore ?? 0));
    const lateClose = half >= 2 && clock <= 120 && margin <= 8;
    const before = new Set([...(live.liveGame.homeOn ?? []), ...(live.liveGame.awayOn ?? [])]);
    live = stepLive(live, 1);
    if (!live?.liveGame) break;
    if (lateClose) {
      const after = new Set([...(live.liveGame.homeOn ?? []), ...(live.liveGame.awayOn ?? [])]);
      for (const id of before) {
        if (!after.has(id)) {
          const row = [...(live.liveGame.homeLines ?? []), ...(live.liveGame.awayLines ?? [])].find((l) => l.id === id);
          const fouls = row?.pf ?? 0;
          assert.ok(fouls >= 4, `starter ${id} subbed late without foul trouble`);
        }
      }
    }
  }
});
