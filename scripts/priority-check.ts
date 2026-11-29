import assert from "node:assert/strict";
import { lockSchedule, newDynasty, recruitingProgress, recruitBoard, interestIn, simWeek, startNextSeason } from "../src/game/engine";
import { enterOffseason, prestigeFit } from "../src/game/develop";
import { lockCamp } from "../src/game/camp";
import { spinCarousel } from "../src/game/carousel";
import { momentYear, weekDateLabel, weekStart } from "../src/game/calendar";
import { makeReportCard } from "../src/game/card";
import { boardLine, hangLine } from "../src/game/market";
import { autoBidLabel, resumeOf } from "../src/game/ranks";
import { yourRivals } from "../src/game/rivalry";
import { signExtension, takeContractJob } from "../src/game/contract";
import { mulberry32 } from "../src/game/rng";
import { TEAM_BY_ID } from "../src/game/teams";
import type { GameState, Player } from "../src/game/types";

function tick(s: GameState): GameState {
  return { ...simWeek(s), pendingPresser: null, pendingStory: null };
}

function yours(s: GameState) {
  return s.players.filter((p) => p.teamId === s.playerTeamId);
}

function regular(s: GameState) {
  const id = s.playerTeamId;
  return s.schedule.filter((g) => !g.declined && (g.homeId === id || g.awayId === id) && (g.kind === "conference" || g.kind === "noncon" || g.kind === "mte"));
}

function openNext(s: GameState): GameState {
  let next = startNextSeason(s);
  if (next.season !== s.season) return next;
  const review = s.contractReview;
  if (review && !review.resolved && review.decision === "extend") {
    const signed = signExtension(s);
    if (signed.ok) next = startNextSeason(signed.state);
  } else if (review && !review.resolved && review.decision === "fire") {
    const job = review.jobs[0];
    if (job) {
      const taken = takeContractJob(s, job.teamId);
      if (taken.ok) next = startNextSeason(taken.state);
    }
  }
  return next;
}

function checkSchedule(s: GameState, tag: string) {
  const id = s.playerTeamId;
  const games = regular(s);
  const conf = games.filter((g) => g.kind === "conference");
  const non = games.filter((g) => g.kind === "noncon");
  console.log(tag, `conf ${conf.length} noncon ${non.length} total ${games.length} phase ${s.phase}`);
  assert.ok(conf.length >= 18 && conf.length <= 20, `${tag} conf ${conf.length}`);
  assert.ok(non.length >= 11 && non.length <= 13, `${tag} noncon ${non.length}`);
  assert.ok(games.length <= 30, `${tag} total ${games.length}`);
  assert.ok(conf.every((g) => g.week >= 9), `${tag} conf slipped into November`);
  assert.ok(non.every((g) => g.week <= 8), `${tag} staff filled a conference week`);
  const byWeek = new Map<number, number>();
  const seen = new Set<string>();
  for (const g of games) {
    byWeek.set(g.week, (byWeek.get(g.week) ?? 0) + 1);
    const opp = g.homeId === id ? g.awayId : g.homeId;
    const key = `${g.week}|${opp}`;
    assert.ok(!seen.has(key), `${tag} played ${opp} twice in week ${g.week}`);
    seen.add(key);
  }
  for (const [w, n] of byWeek) assert.ok(n <= 3, `${tag} week ${w} has ${n}`);
  if (s.teams[id]?.conference === "BW") {
    const members = Object.values(s.teams).filter((t) => t.conference === "BW").map((t) => t.id);
    const faced = new Set(conf.map((g) => (g.homeId === id ? g.awayId : g.homeId)));
    for (const opp of ["hawaii", "long-beach-state", "uc-davis"]) {
      assert.ok(members.includes(opp), `${tag} ${opp} not in the Big West`);
      if (opp !== id) assert.ok(faced.has(opp), `${tag} missing ${opp}`);
    }
    for (const opp of members) if (opp !== id) assert.ok(faced.has(opp), `${tag} missing ${opp}`);
  }
  const feb = Array.from({ length: 18 }, (_, i) => i + 1).find((w) => weekStart(s.season, w).getUTCMonth() === 1);
  assert.ok(feb, `${tag} no February week`);
  assert.equal(weekStart(s.season, feb).getUTCFullYear(), s.season + 1, `${tag} February year`);
  assert.equal(weekStart(s.season, 1).getUTCFullYear(), s.season);
  assert.ok(weekDateLabel(s.season, feb).includes(String(s.season + 1)));
  const january = Array.from({ length: 18 }, (_, i) => i + 1).find((w) => weekStart(s.season, w).getUTCMonth() === 0);
  if (january) assert.equal(weekStart(s.season, january).getUTCFullYear(), s.season + 1);
}

function checkRosterShape(s: GameState, tag: string) {
  const by = new Map<string, Player[]>();
  for (const p of s.players) {
    const list = by.get(p.teamId) ?? [];
    list.push(p);
    by.set(p.teamId, list);
  }
  for (const [team, roster] of by) {
    assert.ok(roster.length <= 13, `${tag} ${team} has ${roster.length}`);
    if (s.phase === "preseason") assert.equal(roster.length, 13, `${tag} ${team} roster ${roster.length}`);
    const usage = roster.reduce((n, p) => n + (p.usage ?? 0), 0);
    assert.equal(usage, 100, `${tag} ${team} usage ${usage}`);
    const minutes = roster.reduce((n, p) => n + p.mpg, 0);
    assert.equal(minutes, 200, `${tag} ${team} minutes ${minutes}`);
    const seasons = new Map<number, number>();
    for (const p of roster) {
      assert.ok(p.year >= 1 && p.year <= 4, `${tag} ${p.first} year ${p.year}`);
      for (const g of p.growth ?? []) seasons.set(g.season, (seasons.get(g.season) ?? 0) + 1);
      const rows = (p.growth ?? []).map((g) => g.season);
      assert.equal(new Set(rows).size, rows.length, `${tag} ${p.first} duplicate growth ${rows.join(",")}`);
    }
  }
  const mine = yours(s).slice().sort((a, b) => b.mpg - a.mpg);
  assert.ok(mine.slice(0, 5).every((p) => p.mpg >= 30), `${tag} starters ${mine.slice(0, 5).map((p) => p.mpg).join(",")}`);
  assert.ok((mine[8]?.mpg ?? 0) <= 10, `${tag} ninth man ${mine[8]?.mpg}`);
  assert.ok((mine[0]?.usage ?? 0) > (mine[8]?.usage ?? 0), `${tag} usage flat`);
}

let s = newDynasty("sacramento-state", 20261128, { careerMode: false });
assert.equal(s.season, 2026);
assert.equal(momentYear(s), 2026);
assert.ok(yourRivals("sacramento-state").some((r) => r.oppId === "uc-davis"), "no Causeway Classic");

const prog = recruitingProgress(s);
assert.ok(prog.returning >= 8, `returning ${prog.returning}`);
assert.notEqual(`${prog.returning + prog.taken}/${prog.spots}`, "0/13");

const star = s.recruits.find((r) => r.stars === 4 && r.path !== "juco");
const low = s.recruits.find((r) => r.stars === 2 && r.path !== "juco");
assert.ok(star && low, "missing recruit sample");
for (const id of star.offers) assert.ok((TEAM_BY_ID[id]?.prestige ?? 0) >= 70, `${id} offered a 4-star`);
const sacFit = prestigeFit(star, "sacramento-state");
const power = Object.values(TEAM_BY_ID).filter((t) => t.prestige >= 85).sort((a, b) => b.prestige - a.prestige)[0]!;
const powerFit = prestigeFit(star, power.id);
assert.ok(powerFit >= sacFit + 15, `4-star fit sac ${sacFit} vs ${power.id} ${powerFit}`);
assert.ok(prestigeFit(low, "sacramento-state") > sacFit + 8, "stars do not move starting interest");
const board = recruitBoard(star, s);
for (const row of board.rows) assert.equal(row.n, interestIn(star, row.id, s), `board ${row.name}`);

s = lockSchedule(s);
checkSchedule(s, "y1 lock");
const exp = s.expectations!;
console.log("projection", exp.note);
const ranked = exp.note.match(/rank (\d+) looks like a (\d+)-win/);
assert.ok(ranked, exp.note);
assert.equal(Number(ranked[2]), exp.wins);
const nTeams = Object.values(s.teams).filter((t) => !t.guest).length;
const projected = (rank: number) => {
  const pct = Math.min(0.9, Math.max(0.16, 0.78 - 0.56 * ((rank - 1) / (nTeams - 1))));
  return Math.min(28, Math.max(5, Math.round(pct * 30)));
};
assert.equal(exp.wins, projected(Number(ranked[1])));
assert.ok(projected(138) >= 16 && projected(138) <= 18, `rank 138 projects ${projected(138)}`);
assert.ok(projected(1) >= 22);
const slot = regular(s).sort((a, b) => a.week - b.week)[0]!;
const line = hangLine(s, slot);
const homeAbbr = TEAM_BY_ID[slot.homeId]?.abbr ?? "H";
const awayAbbr = TEAM_BY_ID[slot.awayId]?.abbr ?? "A";
console.log("line", boardLine(line, homeAbbr, awayAbbr), "pHome", line.pHome.toFixed(2));
if (line.homeSpread < 0) {
  assert.ok(line.mlHome < 0, `favorite moneyline ${line.mlHome}`);
  assert.ok(line.pHome > 0.5);
} else if (line.homeSpread > 0) {
  assert.ok(line.mlAway < 0, `dog moneyline on the favorite`);
  assert.ok(line.pHome < 0.5);
}

const startSeason = s.season;
for (let year = 1; year <= 5; year++) {
  const fall = s.season;
  if (s.phase === "preseason") s = tick(s);
  checkSchedule(s, `y${year}`);
  let before = s;
  let guard = 0;
  while (s.phase !== "offseason" && guard++ < 100) {
    before = s;
    s = tick(s);
  }
  assert.equal(s.phase, "offseason", `y${year} stuck in ${s.phase} week ${s.week}`);
  assert.equal(momentYear(s), fall + 1, `y${year} offseason year ${momentYear(s)}`);
  assert.equal(s.rosterRolled, fall, `y${year} roster rolled ${s.rosterRolled}`);

  const card = resumeOf(s, s.playerTeamId);
  if (card.path === "auto") {
    const won = Boolean(s.selection?.confTourney === s.playerTeamId || s.selection?.autos?.[s.teams[s.playerTeamId]!.conference] === s.playerTeamId);
    assert.equal(autoBidLabel(s, "auto"), won ? "Auto bid" : "Projected auto bid");
  }

  const mineBefore = before.players.filter((p) => p.teamId === before.playerTeamId);
  const mineAfter = new Map(yours(s).map((p) => [p.id, p]));
  let graduated = 0;
  for (const p of mineBefore) {
    const next = mineAfter.get(p.id);
    if (p.year >= 4 && !p.redshirt) {
      assert.equal(next, undefined, `y${year} senior stayed ${p.first} ${p.last}`);
      graduated++;
    } else if (next && p.redshirt) {
      assert.equal(next.year, p.year, `y${year} redshirt moved ${p.first}`);
    } else if (next) {
      assert.equal(next.year, Math.min(4, p.year + 1), `y${year} ${p.first} ${p.year} -> ${next.year}`);
    }
  }
  assert.ok(graduated > 0, `y${year} nobody graduated`);
  console.log(`y${year} ${fall} graduated ${graduated}, roster ${yours(s).length}, record ${s.teams[s.playerTeamId]?.wins}-${s.teams[s.playerTeamId]?.losses}`);

  const shots = yours(before).filter((p) => (p.stats?.fga ?? 0) > 0 || (p.seasonGames ?? 0) > 0);
  const top = shots.slice().sort((a, b) => (b.usage ?? 0) - (a.usage ?? 0))[0];
  const quiet = shots.slice().sort((a, b) => (a.usage ?? 0) - (b.usage ?? 0))[0];
  if (top && quiet && top.id !== quiet.id) {
    assert.ok((top.stats?.fga ?? 0) > 0, `y${year} top usage took no shots`);
    assert.ok((top.stats?.fga ?? 0) > (quiet.stats?.fga ?? 0), `y${year} usage ignored ${top.usage}/${top.stats?.fga} vs ${quiet.usage}/${quiet.stats?.fga}`);
  }

  const rolled = enterOffseason(s);
  const campOnce = lockCamp(rolled);
  const campTwice = lockCamp(campOnce);
  assert.equal(campOnce.players.reduce((n, p) => n + p.ovr, 0), campTwice.players.reduce((n, p) => n + p.ovr, 0));
  const spun = spinCarousel(spinCarousel(campTwice, mulberry32(year * 99)), mulberry32(year));
  for (const p of spun.players) {
    if (p.teamId !== spun.playerTeamId) continue;
    const was = mineAfter.get(p.id);
    if (was) assert.equal(p.year, was.year, `offseason ran again for ${p.first}`);
    const rows = (p.growth ?? []).map((g) => g.season);
    assert.equal(new Set(rows).size, rows.length, `dup history ${p.first} ${rows.join(",")}`);
  }

  const bad = makeReportCard({
    ...s,
    adHeat: 45,
    fanMood: 40,
    donorMood: 42,
    expectations: { wins: 20, ncaa: false, note: "test" },
    teams: { ...s.teams, [s.playerTeamId]: { ...s.teams[s.playerTeamId]!, wins: 13, losses: 18 } },
    selection: { ...(s.selection ?? { revealed: false, ncaa: [], nit: [], crown: [] }), champ: "duke", ncaa: [], confTourney: "duke", autos: {} },
  });
  assert.ok(!bad.overall.startsWith("A") && !bad.overall.startsWith("B"), `grade ${bad.overall} on a 13-18 miss`);

  const prev = s.season;
  s = openNext(spun.phase === "offseason" ? spun : s);
  assert.equal(s.season, prev + 1, `year stayed ${s.season}`);
  assert.equal(s.phase, "preseason");
  assert.equal(momentYear(s), s.season);
  const open = weekStart(s.season, 1);
  const anchor = Date.UTC(s.season, 10, 4);
  assert.ok(open.getTime() <= anchor && anchor < open.getTime() + 7 * 86_400_000, `y${year} week 1 misses Nov 4`);
  assert.equal(open.getUTCFullYear(), s.season);
  checkRosterShape(s, `y${year} next`);
}

assert.equal(s.season, startSeason + 5);
console.log("five seasons ok", s.season);
