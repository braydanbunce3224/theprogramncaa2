import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, signRecruit } from "./engine.ts";
import { keepBackup, listSaves, loadSlot } from "./persist.ts";
import { takeContractJob } from "./contract.ts";
import { openDraft } from "./college.ts";
import { mockBoard } from "./depth.ts";

const mem = new Map<string, string>();
const storage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, v); },
  removeItem: (k: string) => { mem.delete(k); },
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
(globalThis as any).window = { localStorage: storage, sessionStorage: storage };

test("1: backup written by keepBackup loads after reload", () => {
  const s = lockSchedule(newDynasty("kentucky", 50, { careerMode: false }));
  keepBackup(s);
  const list = listSaves();
  const backup = list.find((m) => m.id === "backup");
  assert.ok(backup, "backup is listed");
  assert.notEqual(backup.needsRepair, true, "not marked needs repair");
  const loaded = loadSlot("backup");
  assert.ok(loaded, "loadSlot backup returns state");
  assert.equal(loaded!.playerTeamId, "kentucky");
});

test("2: top 10 mock picks all go in round 1", () => {
  const s = lockSchedule(newDynasty("kentucky", 51, { careerMode: false }));
  const board = mockBoard(s);
  const top10 = board.slice(0, 10).map((p) => p.playerId);
  const drafted = openDraft(s);
  const round1 = new Set((drafted.draft?.league ?? []).filter((p) => p.round === 1).map((p) => p.playerId));
  for (const id of top10) {
    assert.ok(round1.has(id), `top mock ${id} is in round 1`);
  }
});

test("3: after job change, offseason flow includes Players Leaving for new school", () => {
  let s = lockSchedule(newDynasty("kentucky", 52, { careerMode: true }));
  s = {
    ...s,
    phase: "offseason",
    contractReview: {
      resolved: false,
      decision: "fire",
      jobs: [{ teamId: "duke", contract: { years: 3, clauses: [], remaining: 3, yearOnJob: 1, clauseMisses: 0 } }],
      standing: false,
      remainingAfter: 0,
      letter: "",
      offer: null,
    } as any,
  };
  const taken = takeContractJob(s, "duke");
  assert.ok(taken.ok);
  const next = taken.state;
  assert.equal(next.playerTeamId, "duke");
  assert.ok(next.draft, "draft / Players Leaving is open for the new school");
  assert.equal(next.draft!.season, next.season);
});

test("4: 10 players plus 3 commits shows the commits message", () => {
  let s = lockSchedule(newDynasty("kentucky", 53, { careerMode: false }));
  const you = s.players.filter((p) => p.teamId === "kentucky").slice(0, 10);
  const others = s.players.filter((p) => p.teamId !== "kentucky");
  s = { ...s, players: [...you, ...others] };
  s.recruits = s.recruits.slice(0, 3).map((r) => ({ ...r, committedTo: "kentucky", userOffered: true }));
  const result = signRecruit(s, s.recruits[3]?.id ?? "none");
  assert.equal(result.feedback.detail, "13 with commits: release a player or drop a commit.");
});
