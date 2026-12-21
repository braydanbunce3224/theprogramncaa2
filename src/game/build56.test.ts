import assert from "node:assert/strict";
import { test } from "node:test";
import { signRecruit, scholarshipsLeft, nextYourGame, lockSchedule, newDynasty } from "./engine.ts";
import { startLiveGame } from "./plays.ts";
import { roundResult, better, dailyRoll } from "./daily.ts";

test("1: signRecruit works when scholarships are open even if roster + commits >= 13", () => {
  let s = lockSchedule(newDynasty("kentucky", 56, { careerMode: false }));
  const you = s.playerTeamId;
  const seniors = s.players.filter((p) => p.teamId === you && p.year >= 4);
  assert.ok(seniors.length > 0, "has seniors");
  const r = s.recruits.find((x) => !x.committedTo && x.stars <= 3);
  assert.ok(r, "has a recruit");
  s = { ...s, recruits: s.recruits.map((x) => x.id === r!.id ? { ...x, userOffered: true, offers: [you] } : x) };
  const left = scholarshipsLeft(s);
  if (left > 0) {
    const res = signRecruit(s, r!.id);
    assert.notEqual(res.feedback.title, "Roster full");
  }
});

test("2: startLiveGame matches nextYourGame when two games share a week", () => {
  let s = lockSchedule(newDynasty("kentucky", 56, { careerMode: false }));
  const yours = s.schedule.filter((g) => (g.homeId === s.playerTeamId || g.awayId === s.playerTeamId) && !g.resultId && !g.declined);
  const byWeek = new Map<number, string[]>();
  for (const g of yours) {
    const list = byWeek.get(g.week) ?? [];
    list.push(g.id);
    byWeek.set(g.week, list);
  }
  const pair = [...byWeek.entries()].find(([, ids]) => ids.length >= 2);
  assert.ok(pair, "found a week with two games");
  const [week, ids] = pair!;
  const played = new Set(yours.filter((g) => g.week < week).map((g) => g.id));
  s = {
    ...s,
    week,
    phase: "regular" as const,
    schedule: s.schedule.map((g) => played.has(g.id) ? { ...g, resultId: "done" } : g),
  };
  const pairIds = ids.slice().sort();
  const later = pairIds[1]!;
  const earlier = pairIds[0]!;
  const reordered = [
    ...s.schedule.filter((g) => g.id === later),
    ...s.schedule.filter((g) => g.id !== later && g.id !== earlier),
    ...s.schedule.filter((g) => g.id === earlier),
  ];
  s = { ...s, schedule: reordered };
  const next = nextYourGame(s);
  const live = startLiveGame(s);
  assert.ok(next, "next exists");
  assert.ok(live?.liveGame, "live exists");
  assert.equal(live!.liveGame!.slotId, next!.id);
  assert.ok(ids.includes(next!.id), "next is one of the pair");
});

test("3: counter plan runs can win 4+ and rolls are uncorrelated", () => {
  let long = 0;
  for (let d = 0; d < 365; d++) {
    const month = Math.floor(d / 28) + 1;
    const day = (d % 28) + 1;
    const date = `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const seed = 10 + (d % 5);
    let wins = 0;
    for (let r = 0; r < 6; r++) {
      const opp = r === 0 ? 17 - seed : r < 4 ? [2, 3, 1][r - 1]! : 1;
      const res = roundResult(date, r, seed, opp, "straight", "straight");
      if (res.win) wins++;
      else break;
    }
    if (wins >= 4) long++;
  }
  assert.ok(long >= 1, `at least one 4-win run, got ${long}`);
  const r0: number[] = [];
  const r1: number[] = [];
  for (let d = 0; d < 365; d++) {
    const month = Math.floor(d / 28) + 1;
    const day = (d % 28) + 1;
    const date = `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    r0.push(dailyRoll(date, 0));
    r1.push(dailyRoll(date, 1));
  }
  const corr = correlation(r0, r1);
  assert.ok(corr > -0.1 && corr < 0.1, `correlation ${corr}`);
});

function correlation(a: number[], b: number[]): number {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i]! - ma, xb = b[i]! - mb;
    num += xa * xb; da += xa * xa; db += xb * xb;
  }
  return num / Math.sqrt(da * db);
}


test("4: roundResult is deterministic and scores vary", () => {
  const a = roundResult("2026-12-21", 0, 12, 5, "straight", "straight");
  const b = roundResult("2026-12-21", 0, 12, 5, "straight", "straight");
  assert.deepEqual(a, b);
  const scores = new Set<string>();
  for (let d = 0; d < 30; d++) {
    const res = roundResult(`2026-12-${String(d + 1).padStart(2, "0")}`, 0, 12, 5, "straight", "slow");
    if (res.win) scores.add(res.score);
  }
  assert.ok(scores.size > 1, "straight wins have different scores");
});

test("5: better counts the title game", () => {
  assert.equal(better("National title game", "Round of 64"), "National title game");
  assert.equal(better("National Champs", "Final Four"), "National Champs");
});
