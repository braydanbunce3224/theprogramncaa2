import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, runLiveRest, beginLiveGame, closeLive } from "./engine.ts";
import { myEvent } from "./selection.ts";

test("1: sim to half stops at half", () => {
  let s = lockSchedule(newDynasty("kentucky", 57, { careerMode: false }));
  const started = beginLiveGame(s);
  assert.ok(started);
  s = runLiveRest(started!, { until: "half" });
  assert.equal(s.liveGame?.done, false);
  assert.ok((s.liveGame?.half ?? 0) >= 2);
  assert.ok((s.liveGame?.clock ?? 0) > 1100);
});

test("2: sim to late stops near 4:00 then finishes", () => {
  let s = lockSchedule(newDynasty("kentucky", 57, { careerMode: false }));
  const started = beginLiveGame(s);
  assert.ok(started);
  s = runLiveRest(started!, { until: "late" });
  assert.equal(s.liveGame?.done, false);
  assert.ok((s.liveGame?.half ?? 0) >= 2);
  assert.ok((s.liveGame?.clock ?? 0) > 150 && (s.liveGame?.clock ?? 0) <= 240);
  s = runLiveRest(s);
  assert.equal(s.liveGame?.done ?? true, true);
});

test("3: zero-minute players stay off the floor", () => {
  let s = lockSchedule(newDynasty("idaho-state", 7, { careerMode: false }));
  let zeroMinLong = 0;
  let zeroFga = 0;
  let checked = 0;
  for (let i = 0; i < 16; i++) {
    const next = s.schedule.find((g) => !g.resultId && !g.declined && (g.homeId === s.playerTeamId || g.awayId === s.playerTeamId));
    if (!next) break;
    s = { ...s, week: next.week, phase: "regular" as const };
    const started = beginLiveGame(s);
    if (!started) break;
    s = closeLive(runLiveRest(started));
    checked++;
    const last = s.results[s.results.length - 1];
    const box = last?.homeId === s.playerTeamId ? last.homeBox : last?.awayBox;
    const lines = last?.homeId === s.playerTeamId ? last.recap?.homeLeaders : last?.recap?.awayLeaders;
    for (const p of lines ?? []) {
      const roster = s.players.find((x) => x.id === p.id);
      if ((roster?.mpg ?? 0) === 0 && (p.min ?? 0) > 14) zeroMinLong++;
      if ((p.min ?? 0) >= 15 && (p.fga ?? 0) === 0 && (p.fta ?? 0) === 0) zeroFga++;
    }
  }
  assert.ok(zeroMinLong <= 2, `zero-min players logged long minutes: ${zeroMinLong}`);
  assert.ok(zeroFga <= 2, `zero-FGA long minutes: ${zeroFga}`);
  assert.ok(checked >= 12, `checked ${checked} games`);
});

test("4: myEvent returns crown after reveal", () => {
  let s = lockSchedule(newDynasty("kentucky", 57, { careerMode: false }));
  s = { ...s, selection: { revealed: false, ncaa: [], nit: [], crown: [s.playerTeamId] } as any };
  assert.equal(myEvent(s), null);
  s = { ...s, selection: { ...s.selection!, revealed: true } };
  assert.equal(myEvent(s), "crown");
});
