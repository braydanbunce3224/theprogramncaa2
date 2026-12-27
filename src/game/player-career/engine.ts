import type { Archetype, HsGame, Offer, PlayerCareerState, Pos, RivalRecruit, Skills } from "./types";
import { BASE_SKILL, HS_WEEKS, START_BUDGET } from "./types";
import { TEAMS, TEAM_BY_ID } from "../teams";
import { mulberry32 } from "../rng";

const FIRSTS = ["Jordan", "Miles", "Kai", "Andre", "Zion", "Cole", "Jalen", "Marcus", "Devon", "Trey", "Isaiah", "Cameron", "Malik", "Jaylen", "Bryce"];
const LASTS = ["Williams", "Johnson", "Brown", "Davis", "Miller", "Wilson", "Moore", "Taylor", "Anderson", "Thomas", "Jackson", "White", "Harris", "Martin", "Thompson"];
const STATES = ["CA", "TX", "FL", "NY", "GA", "IL", "OH", "PA", "NC", "MI", "NJ", "VA", "AZ", "WA", "OR"];

function ovrFrom(skills: Skills, pos: Pos): number {
  const w = pos === "C" || pos === "PF" ? { shoot: 0.15, finish: 0.35, defense: 0.3, iq: 0.2 }
    : pos === "PG" ? { shoot: 0.2, finish: 0.15, defense: 0.2, iq: 0.45 }
    : { shoot: 0.3, finish: 0.25, defense: 0.2, iq: 0.25 };
  return Math.round(skills.shoot * w.shoot + skills.finish * w.finish + skills.defense * w.defense + skills.iq * w.iq);
}

function starsFrom(ovr: number): number {
  if (ovr >= 78) return 5;
  if (ovr >= 72) return 4;
  if (ovr >= 64) return 3;
  return 2;
}

const PREFIXES = ["Oakridge", "Westview", "St. Jude", "Canyon Creek", "Northside", "Valley View", "Heritage", "Pinecrest", "Cedar Grove", "Riverdale", "Lakeside", "Eastmont", "Summit", "St. Xavier", "Brookfield", "Hillcrest"];
const SUFFIXES = ["High", "Prep", "Academy", "Catholic"];
const SHOWCASES = ["Nike EYBL", "Under Armour Association", "Peach Jam", "National Prep Showcase"];

function leagueNames(rng: () => number, mine: string): string[] {
  const out: string[] = [];
  while (out.length < 12) {
    const name = `${PREFIXES[Math.floor(rng() * PREFIXES.length)]} ${SUFFIXES[Math.floor(rng() * SUFFIXES.length)]}`;
    if (name !== mine && !out.includes(name)) out.push(name);
  }
  return out;
}

export function createPlayerCareer(input: {
  first: string; last: string; pos: Pos; height: number; homeState: string;
  archetype: Archetype; skills: Skills; seed?: number; highSchool?: string;
}): PlayerCareerState {
  const seed = input.seed ?? Math.floor(Math.random() * 1e9);
  const rng = mulberry32(seed);
  const highSchool = input.highSchool?.trim() || "Central High";
  const leagueSchools = leagueNames(rng, highSchool);
  const skills = { ...input.skills };
  const ovr = ovrFrom(skills, input.pos);
  const rivals: RivalRecruit[] = [];
  for (let i = 0; i < 149; i++) {
    const rOvr = 50 + Math.floor(rng() * 32);
    rivals.push({
      id: `r${i}`,
      first: FIRSTS[Math.floor(rng() * FIRSTS.length)]!,
      last: LASTS[Math.floor(rng() * LASTS.length)]!,
      pos: (["PG", "SG", "SF", "PF", "C"] as Pos[])[Math.floor(rng() * 5)]!,
      state: STATES[Math.floor(rng() * STATES.length)]!,
      stars: starsFrom(rOvr),
      ovr: rOvr,
      rank: i + 2,
      prevRank: i + 2,
      ppg: 8 + Math.floor(rng() * 18),
      rpg: 2 + Math.floor(rng() * 8),
      apg: 1 + Math.floor(rng() * 6),
    });
  }
  return {
    version: 1, seed, first: input.first, last: input.last, highSchool, leagueSchools, pos: input.pos, height: input.height,
    homeState: input.homeState, archetype: input.archetype, skills, ovr, stars: starsFrom(ovr),
    energy: 100, week: 1, rank: 75, prevRank: 75, games: [], rivals, offers: [], visitsLeft: 5,
    committedTo: null, nilAgreed: null, pointsLeft: START_BUDGET,
  };
}

function rankBoard(state: PlayerCareerState): PlayerCareerState {
  const me = { id: "me", ovr: state.ovr, ppg: avg(state.games, "pts") };
  const all = [...state.rivals.map((r) => ({ id: r.id, ovr: r.ovr, ppg: r.ppg })), me]
    .sort((a, b) => b.ovr - a.ovr || b.ppg - a.ppg);
  const rank = all.findIndex((x) => x.id === "me") + 1;
  const rivals = state.rivals.map((r) => {
    const idx = all.findIndex((x) => x.id === r.id);
    return { ...r, prevRank: r.rank, rank: idx + 1 };
  });
  return { ...state, rank, prevRank: state.rank, rivals };
}

function avg(games: HsGame[], k: keyof HsGame): number {
  if (!games.length) return 0;
  return games.reduce((n, g) => n + (g[k] as number), 0) / games.length;
}

export function trainSkill(state: PlayerCareerState, skill: keyof Skills): PlayerCareerState {
  if (state.energy < 15 || state.pointsLeft <= 0 || state.skills[skill] >= 90) return state;
  const gain = state.skills[skill] >= 75 ? 1 : 2;
  const skills = { ...state.skills, [skill]: Math.min(90, state.skills[skill] + gain) };
  const ovr = ovrFrom(skills, state.pos);
  return { ...state, skills, ovr, stars: starsFrom(ovr), energy: state.energy - 15, pointsLeft: state.pointsLeft - 1 };
}

export function rest(state: PlayerCareerState): PlayerCareerState {
  return { ...state, energy: Math.min(100, state.energy + 25), skills: { ...state.skills, iq: Math.min(90, state.skills.iq + 1) } };
}

function simGame(state: PlayerCareerState, rng: () => number, opp = `HS Opp ${state.week}`): HsGame {
  const shoot = state.skills.shoot / 100;
  const finish = state.skills.finish / 100;
  const fga = 8 + Math.floor(rng() * 8);
  const tpa = Math.round(fga * (0.25 + shoot * 0.2));
  const tpm = Math.min(tpa, Math.round(tpa * (0.28 + shoot * 0.25)));
  const fgm = Math.min(fga, tpm + Math.round((fga - tpa) * (0.4 + finish * 0.3)));
  const fta = Math.round(2 + rng() * 6);
  const ftm = Math.min(fta, Math.round(fta * (0.7 + state.skills.iq / 400)));
  const pts = 2 * (fgm - tpm) + 3 * tpm + ftm;
  const teamPts = Math.max(48, pts + 36 + Math.floor(rng() * 16));
  let oppPts = teamPts + Math.floor(rng() * 17) - 8;
  if (oppPts === teamPts) oppPts += rng() < 0.5 ? -2 : 2;
  return {
    week: state.week, opp, teamPts, oppPts, won: teamPts > oppPts,
    min: 28 + Math.floor(rng() * 8),
    pts, reb: Math.round(2 + rng() * 6), ast: Math.round(1 + rng() * 5), stl: Math.floor(rng() * 3), blk: Math.floor(rng() * 2),
    fgm, fga, tpm, tpa, ftm, fta,
    grade: pts >= 24 ? "A+" : pts >= 20 ? "A" : pts >= 16 ? "B" : pts >= 10 ? "C" : "D",
  };
}

function generateOffers(state: PlayerCareerState, rng: () => number): Offer[] {
  const pool = TEAMS.filter((t) => t.prestige >= (state.stars >= 5 ? 70 : state.stars >= 4 ? 58 : 45));
  const picks = pool.sort(() => Math.random() - 0.5).slice(0, 4 + state.stars);
  return picks.map((t) => ({
    teamId: t.id, interest: 55 + state.stars * 6 + (t.city?.includes(state.homeState) ? 8 : 0),
    role: (state.stars >= 5 ? "Immediate Starter" : state.stars >= 4 ? "Sixth Man" : "Rotation") as Offer["role"],
    nil: Math.round((t.prestige - 40) * 4 + state.stars * 15), visited: false, committed: false,
  })).filter((o) => o.interest > 50);
}

function oppForWeek(state: PlayerCareerState): string {
  const schools = state.leagueSchools?.length ? state.leagueSchools : ["Oakridge High", "Westview Prep", "Heritage Academy"];
  if (state.week === 4 || state.week === 8) {
    const rival = state.rivals.filter((r) => r.rank <= 25)[state.week === 4 ? 0 : 1] ?? state.rivals[0];
    const label = state.week === 4 ? "Nike EYBL" : "Under Armour Association";
    return rival ? `${label} vs. #${rival.rank} ${rival.first} ${rival.last}` : label;
  }
  if (state.week === 12) return "State Quarterfinals";
  if (state.week === 13) return "State Semifinals";
  if (state.week === 14) return "State Championship";
  return schools[(state.week - 1) % schools.length]!;
}

function afterGame(state: PlayerCareerState, game: HsGame, rng: () => number): PlayerCareerState {
  const prevStars = state.stars;
  let next: PlayerCareerState = { ...state, games: [...state.games, game], energy: Math.max(40, state.energy - 10), week: state.week + 1 };
  next = rankBoard(next);
  const msgs = [...(state.messages ?? [])];
  if (game.pts >= 25) msgs.unshift({ id: `pts${state.week}`, week: state.week, from: "Coach", text: `${game.pts} points. That is a text I send.`, read: false });
  if ((state.week === 4 || state.week === 8 || state.week >= 12) && game.won) msgs.unshift({ id: `win${state.week}`, week: state.week, from: "Scout", text: `Big win in ${game.opp}.`, read: false });
  if (next.stars > prevStars) msgs.unshift({ id: `star${state.week}`, week: state.week, from: "Scout", text: `${prevStars}★ → ${next.stars}★. Offers are coming.`, read: false });
  if (next.week % 2 === 0 || next.stars >= 4) {
    const fresh = generateOffers(next, rng).filter((o) => !next.offers.some((x) => x.teamId === o.teamId));
    for (const o of fresh) msgs.unshift({ id: `off${state.week}${o.teamId}`, week: state.week, from: schoolName(o.teamId), text: `We have an offer. ${o.role}.`, read: false });
    next = { ...next, offers: [...next.offers, ...fresh].slice(0, 12) };
  }
  const champ = state.week === 14 && game.won;
  return { ...next, messages: msgs, stateChamp: champ || state.stateChamp };
}

export function advanceHsWeek(state: PlayerCareerState, live = false): PlayerCareerState {
  if (state.week > HS_WEEKS) return state;
  const rng = mulberry32(state.seed ^ (state.week * 997));
  const game = simGame(state, rng, oppForWeek(state));
  return afterGame(state, game, rng);
}

export function visitSchool(state: PlayerCareerState, teamId: string): PlayerCareerState {
  const offer = state.offers.find((o) => o.teamId === teamId);
  if (state.visitsLeft <= 0 || !offer || offer.visited) return state;
  return {
    ...state,
    visitsLeft: state.visitsLeft - 1,
    offers: state.offers.map((o) => o.teamId === teamId ? { ...o, visited: true, interest: Math.min(99, o.interest + 8) } : o),
  };
}

export function callCoach(state: PlayerCareerState, teamId: string): PlayerCareerState {
  return { ...state, offers: state.offers.map((o) => o.teamId === teamId ? { ...o, interest: Math.min(99, o.interest + 4) } : o) };
}

export function negotiateNil(state: PlayerCareerState, teamId: string, ask: number): { state: PlayerCareerState; result: string } {
  const offer = state.offers.find((o) => o.teamId === teamId);
  if (!offer) return { state, result: "No offer." };
  const school = TEAM_BY_ID[teamId];
  const room = (school?.prestige ?? 50) + state.stars * 8 - offer.nil * 0.4;
  if (ask <= offer.nil * 1.1) return { state: { ...state, offers: state.offers.map((o) => o.teamId === teamId ? { ...o, nil: ask } : o) }, result: "Accepted." };
  if (ask <= offer.nil * 1.3 && room > 20) return { state: { ...state, offers: state.offers.map((o) => o.teamId === teamId ? { ...o, nil: Math.round((offer.nil + ask) / 2) } : o) }, result: "Met in the middle." };
  return { state: { ...state, offers: state.offers.map((o) => o.teamId === teamId ? { ...o, interest: Math.max(30, o.interest - 6) } : o) }, result: "They held firm." };
}

export function commitToSchool(state: PlayerCareerState, teamId: string): PlayerCareerState {
  const offer = state.offers.find((o) => o.teamId === teamId);
  if (!offer) return state;
  return {
    ...state,
    committedTo: teamId,
    nilAgreed: offer.nil,
    offers: state.offers.map((o) => ({ ...o, committed: o.teamId === teamId })),
  };
}

export function schoolName(id: string): string {
  return TEAM_BY_ID[id]?.name ?? id;
}

export type LiveChoice = "shoot" | "finish" | "iq" | "defense";

export function playLive(state: PlayerCareerState, choices: LiveChoice[]): PlayerCareerState {
  if (state.week > HS_WEEKS) return state;
  const rng = mulberry32(state.seed ^ (state.week * 997));
  const base = simGame(state, rng, oppForWeek(state));
  let fgm = base.fgm, fga = base.fga, tpm = base.tpm, tpa = base.tpa, ast = base.ast, stl = base.stl;
  for (const c of choices) {
    const skill = state.skills[c] / 100;
    if (c === "shoot") {
      tpa += 1; fga += 1;
      if (rng() < 0.25 + skill * 0.5) { tpm += 1; fgm += 1; }
    } else if (c === "finish") {
      fga += 1;
      if (rng() < 0.35 + skill * 0.45) fgm += 1;
    } else if (c === "iq") {
      if (rng() < 0.4 + skill * 0.4) ast += 1;
    } else if (rng() < 0.3 + skill * 0.5) stl += 1;
  }
  fgm = Math.min(fgm, fga);
  tpm = Math.min(tpm, tpa, fgm);
  const pts = 2 * (fgm - tpm) + 3 * tpm + base.ftm;
  const game = { ...base, fgm, fga, tpm, tpa, pts, ast, stl };
  return afterGame(state, game, rng);
}
