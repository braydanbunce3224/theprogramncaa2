import type { GameState, Player } from "../types";
import { newDynasty, lockSchedule, simGame, simWeek } from "../engine";
import type { PlayerCareerState } from "./types";
import { TEAM_BY_ID } from "../teams";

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
    mpg: roleMpg,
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
