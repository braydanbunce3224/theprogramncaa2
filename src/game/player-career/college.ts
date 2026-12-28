import type { GameState, Player } from "../types";
import { newDynasty, lockSchedule, simGame, simWeek } from "../engine";
import type { PlayerCareerState } from "./types";
import { TEAM_BY_ID, TEAMS } from "../teams";
import { draftBand, draftScore } from "../college";
import { goOffseason, startNextSeason } from "../engine";

export function enrollInCollege(career: PlayerCareerState, identity = { first: "Coach", last: "Staff", age: 40 }): { career: PlayerCareerState; world: GameState } {
  const teamId = career.committedTo;
  if (!teamId) throw new Error("No commitment.");
  let world = lockSchedule(newDynasty(teamId, career.seed, { careerMode: true, identity: { first: identity.first, last: identity.last, age: identity.age, almaMaterId: null } }));
  const roleMpg = career.offers.find((o) => o.teamId === teamId)?.role === "Immediate Starter" ? 30
    : career.offers.find((o) => o.teamId === teamId)?.role === "Sixth Man" ? 22 : 14;
  const user = {
    id: "pc-user",
    first: career.first,
    last: career.last,
    pos: career.pos,
    year: 1,
    teamId,
    ovr: career.ovr,
    potential: Math.max(career.ovr + 12, 84),
    skills: { ...career.skills },
    mpg: Math.max(roleMpg, minUserMpg(career.ovr)),
    morale: 72,
    seasonMinutes: 0,
    seasonGames: 0,
    careerMinutes: 0,
    careerGames: 0,
    height: `${Math.floor(career.height / 12)}'${career.height % 12}"`,
  } as Player;
  const others = world.players.filter((p) => !(p.teamId === teamId && p.pos === career.pos && p.ovr < career.ovr));
  world = { ...world, players: [...others, user] };
  return {
    career: { ...career, phase: "college", collegeYear: 1, collegePlayerId: "pc-user" },
    world,
  };
}

export function simNextCollegeGame(world: GameState): GameState {
  return simGame(world);
}

export function simCollegeWeek(world: GameState): GameState {
  return simWeek(world);
}

export function schoolLabel(id: string): string {
  return TEAM_BY_ID[id]?.name ?? id;
}

const PROS = ["Atlanta Hawks", "Boston Celtics", "Brooklyn Nets", "Charlotte Hornets", "Chicago Bulls", "Cleveland Cavaliers", "Dallas Mavericks", "Denver Nuggets", "Detroit Pistons", "Golden State Warriors", "Houston Rockets", "Indiana Pacers", "LA Clippers", "LA Lakers", "Memphis Grizzlies", "Miami Heat", "Milwaukee Bucks", "Minnesota Timberwolves", "New Orleans Pelicans", "New York Knicks", "Oklahoma City Thunder", "Orlando Magic", "Philadelphia 76ers", "Phoenix Suns", "Portland Trail Blazers", "Sacramento Kings", "San Antonio Spurs", "Toronto Raptors", "Utah Jazz", "Washington Wizards"];

export function renewalOffer(career: PlayerCareerState, world: GameState, you: Player): number {
  const scoring = you.seasonGames ? Math.round((you.seasonMinutes ? you.seasonMinutes / Math.max(1, you.seasonGames) : you.mpg)) : you.mpg;
  const base = Math.max(8, Math.round(you.ovr * 0.6 + scoring * 0.4 + (career.nilAgreed ?? 20) * 0.5));
  return base;
}

export function negotiateRenewal(baseNil: number, askPct: number, seed: number): { accepted: boolean; finalNil: number; note: string } {
  const ask = Math.round(baseNil * (1 + askPct));
  const roll = (seed % 100) / 100;
  if (askPct <= 0.15 && roll < 0.85) return { accepted: true, finalNil: ask, note: "They met the ask." };
  if (askPct <= 0.3 && roll < 0.55) return { accepted: true, finalNil: Math.round((baseNil + ask) / 2), note: "They split the difference." };
  if (askPct === 0) return { accepted: true, finalNil: baseNil, note: "Accepted." };
  return { accepted: false, finalNil: baseNil, note: "They held at the original offer." };
}

export function portalOffers(career: PlayerCareerState, world: GameState, you: Player) {
  const pool = TEAMS.filter((t) => t.id !== world.playerTeamId && t.prestige >= you.ovr - 20 && t.prestige <= you.ovr + 15);
  return pool.slice(0, 12).sort((a, b) => b.prestige - a.prestige).slice(0, 6).map((t) => ({
    teamId: t.id,
    name: t.name,
    role: (you.ovr >= 78 ? "Immediate Starter" : you.ovr >= 70 ? "Sixth Man" : "Rotation") as "Immediate Starter" | "Sixth Man" | "Rotation",
    nil: Math.round(t.prestige * 0.5 + you.ovr * 0.4),
  })).sort((a, b) => b.nil - a.nil);
}

export function minUserMpg(ovr: number): number { return ovr >= 78 ? 30 : ovr >= 70 ? 22 : 14; }

export function transferToSchool(career: PlayerCareerState, world: GameState, newTeamId: string, newNil: number) {
  const nextYear = Math.min(4, (career.collegeYear ?? 1) + 1);
  const id = career.collegePlayerId ?? "pc-user";
  const prev = world.players.find((p) => p.id === id);
  let nextWorld = lockSchedule(startNextSeason(goOffseason(world)));
  nextWorld = {
    ...nextWorld,
    playerTeamId: newTeamId,
    players: nextWorld.players.map((p) => p.id === id ? { ...p, teamId: newTeamId, year: nextYear, mpg: Math.max(p.mpg, minUserMpg(p.ovr)) } : p),
  };
  if (!nextWorld.players.some((p) => p.id === id) && prev) {
    nextWorld = { ...nextWorld, players: [...nextWorld.players, { ...prev, teamId: newTeamId, year: nextYear, mpg: Math.max(prev.mpg, minUserMpg(prev.ovr)) }] };
  }
  const nextYou = nextWorld.players.find((p) => p.id === id) ?? prev;
  return { career: { ...career, collegeYear: nextYear, nilAgreed: newNil, totalNilEarned: (career.totalNilEarned ?? 0) + newNil, ovr: nextYou?.ovr ?? career.ovr, skills: nextYou ? { ...nextYou.skills } : career.skills }, world: nextWorld };
}

export function declareForDraft(career: PlayerCareerState, world: GameState, you: Player) {
  const score = draftScore(you);
  const band = draftBand(you);
  const seed = (career.seed + you.ovr * 17) % 30;
  if (band === "lottery" || score >= 88) {
    const pick = 1 + (seed % 14);
    return { drafted: true, round: 1 as const, pick, proTeam: PROS[pick - 1] ?? PROS[0]!, contract: "4 yr / $18.4M" };
  }
  if (band === "first" || score >= 80) {
    const pick = 15 + (seed % 16);
    return { drafted: true, round: 1 as const, pick, proTeam: PROS[pick - 1] ?? PROS[0]!, contract: "4 yr / $8.1M" };
  }
  if (score >= 72) {
    const pick = 31 + (seed % 30);
    return { drafted: true, round: 2 as const, pick, proTeam: PROS[(pick - 1) % 30]!, contract: "2 yr / $3.2M" };
  }
  return { drafted: false, proTeam: PROS[seed % 30]!, contract: "Two-Way / Exhibit 10" };
}
