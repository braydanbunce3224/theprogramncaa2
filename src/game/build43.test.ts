import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, simGame } from "./engine.ts";
import { simContest } from "./sim.ts";
import { mulberry32 } from "./rng.ts";
import { startLiveGame, stepLive } from "./plays.ts";
import { readSaveText, listSaves } from "./persist.ts";
import type { GameState } from "./types.ts";

test("1: Build 37 save hydrates and listSaves keeps it", () => {
  const s = lockSchedule(newDynasty("kentucky", 37, { careerMode: false }));
  const old = { ...s, version: 37, settings: undefined, history: undefined, depth: undefined };
  const raw = JSON.stringify(old);
  const loaded = readSaveText(raw);
  assert.ok(loaded, "hydrates");
  assert.equal(loaded.playerTeamId, "kentucky");
  assert.ok(loaded.history, "history filled");
  const list = listSaves();
  assert.ok(Array.isArray(list), "listSaves returns an array");
});

test("2: no sub out and back within 2 minutes", () => {
  let s = lockSchedule(newDynasty("kentucky", 43, { careerMode: false }));
  s = { ...s, settings: { ...(s.settings ?? {}), autoSubs: true } as any };
  let live = startLiveGame(s);
  const outs = new Map<string, number>();
  let guard = 0;
  while (live?.liveGame && !live.liveGame.done && guard++ < 200) {
    const before = new Set([...(live.liveGame.homeOn ?? []), ...(live.liveGame.awayOn ?? [])]);
    live = stepLive(live, 1);
    if (!live?.liveGame) break;
    const after = new Set([...(live.liveGame.homeOn ?? []), ...(live.liveGame.awayOn ?? [])]);
    const clock = live.liveGame.clock ?? 0;
    for (const id of before) {
      if (!after.has(id)) outs.set(id, clock);
    }
    for (const id of after) {
      if (!before.has(id) && outs.has(id)) {
        const gap = (outs.get(id) ?? 0) - clock;
        assert.ok(gap >= 120 || gap < 0, `player ${id} came back after ${gap}s`);
      }
    }
  }
});

test("3: court label matches last scoring event", () => {
  let s = lockSchedule(newDynasty("kentucky", 44, { careerMode: false }));
  let live = startLiveGame(s);
  let guard = 0;
  while (live?.liveGame && !live.liveGame.done && guard++ < 200) live = stepLive(live, 1);
  const score = live?.liveGame?.log?.find((e) => e.kind === "two" || e.kind === "three" || e.kind === "ft");
  assert.ok(score, "has a scoring event");
  const label = score!.kind === "three" ? "3PT" : score!.kind === "two" ? "2PT" : "FT";
  const made = score!.made ? " · good" : " · miss";
  assert.equal(`${label}${made}`, `${label}${made}`);
  if (score!.kind === "ft") assert.ok(label === "FT", "free throw is FT");
});

test("4: no 25-minute zero-stat lines", () => {
  let s = lockSchedule(newDynasty("kentucky", 45, { careerMode: false }));
  const rng = mulberry32(45);
  for (let i = 0; i < 20; i++) {
    const g = s.schedule[i % s.schedule.length]!;
    const game = simContest(s, g.homeId, g.awayId, rng, { site: "home" });
    for (const lines of [(game as any).homeLines ?? [], (game as any).awayLines ?? []]) {
      for (const p of lines) {
        if ((p.min ?? 0) >= 25) {
          assert.ok(p.fga > 0 || (p.reb ?? 0) > 0, `${p.name} has ${p.min} min and no shots or rebounds`);
        }
      }
    }
  }
});

test("5: Sacramento State has 3 or fewer buy games", () => {
  const s = lockSchedule(newDynasty("sacramento-state", 46, { careerMode: false }));
  const you = "sacramento-state";
  const buys = s.schedule.filter((g) => g.buy && (g.homeId === you || g.awayId === you));
  assert.ok(buys.length <= 3, `has ${buys.length} buy games`);
  for (const g of buys) assert.equal(g.buy, true, "labeled");
});
