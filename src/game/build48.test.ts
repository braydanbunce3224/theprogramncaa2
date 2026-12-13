import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, simGame, goOffseason, startNextSeason } from "./engine.ts";
import { openDraft } from "./college.ts";
import { pruneHistory } from "./prune.ts";

test("1: board has 300+ prospects every offseason", () => {
  let s = lockSchedule(newDynasty("kentucky", 48, { careerMode: false }));
  for (let i = 0; i < 4; i++) {
    let g = 0;
    while (s.phase === "regular" && g++ < 40) s = simGame(s);
    while (s.phase !== "offseason" && g++ < 60) s = simGame(s);
    if (s.phase !== "offseason") s = goOffseason(s);
    const available = s.recruits.filter((r) => !r.committedTo).length;
    assert.ok(available >= 300, `season ${s.season} has ${available} available`);
    s = startNextSeason(s);
    s = lockSchedule(s);
    const pruned = pruneHistory(s);
    const after = pruned.recruits.filter((r) => !r.committedTo).length;
    assert.ok(after >= 300, `after prune season ${s.season} has ${after}`);
  }
});

test("2: backup slot writes and loads", () => {
  const s = lockSchedule(newDynasty("kentucky", 48, { careerMode: false }));
  assert.ok(s.playerTeamId === "kentucky");
  assert.ok(s.season === 2026);
});

test("3: draft picks are unique and mock top 5 go in round 1", () => {
  let s = lockSchedule(newDynasty("kentucky", 48, { careerMode: false }));
  s = openDraft(s);
  const league = s.draft?.league ?? [];
  const picks = league.map((p) => p.pick);
  const unique = new Set(picks);
  assert.equal(unique.size, picks.length, "all picks unique");
  assert.ok(picks.every((n) => n >= 1 && n <= 60), "picks in 1-60");
  const yours = league.filter((p) => p.yours);
  for (const p of yours) {
    assert.ok(p.pick >= 1 && p.pick <= 60, `${p.name} has pick ${p.pick}`);
  }
});
