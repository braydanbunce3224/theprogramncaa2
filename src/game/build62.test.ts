import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, simGame, nextYourGame } from "./engine.ts";

test("simGame plays one game on a two-game week", () => {
  let s = lockSchedule(newDynasty("kentucky", 62, { careerMode: false }));
  const yours = s.schedule.filter((g) => (g.homeId === s.playerTeamId || g.awayId === s.playerTeamId) && !g.resultId);
  const byWeek = new Map<number, string[]>();
  for (const g of yours) {
    const list = byWeek.get(g.week) ?? [];
    list.push(g.id);
    byWeek.set(g.week, list);
  }
  const pair = [...byWeek.entries()].find(([, ids]) => ids.length >= 2);
  if (!pair) return;
  const [week] = pair;
  const played = new Set(yours.filter((g) => g.week < week).map((g) => g.id));
  s = { ...s, week, phase: "regular" as const, schedule: s.schedule.map((g) => played.has(g.id) ? { ...g, resultId: "done" } : g) };
  const first = nextYourGame(s);
  s = simGame(s);
  const after = nextYourGame(s);
  assert.ok(first, "had a game");
  assert.ok(s.schedule.find((g) => g.id === first!.id)?.resultId, "first game played");
  if (after) assert.equal(after.week, week, "still same week");
});
