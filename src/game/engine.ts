import type {
  CoachIdentity, Feedback, GameBox, GameResult, GameSlot, GameState, LiveEvent, Mail, Player, Recruit, Transfer,
} from "./types";
import { TEAM_BY_ID, TEAMS } from "./teams";
import { clamp, hashString, mulberry32, type Rng } from "./rng";
import { identityName } from "./engine-util";
import { settingsOf } from "./league";
import { yourOffer } from "./recruit";
import { forceCommit } from "./god";
import { scholarshipsLeft } from "./roster";

export function signRecruit(state: GameState, id: string): { state: GameState; feedback: Feedback } {
  const r = state.recruits.find((x) => x.id === id);
  if (!r) return { state, feedback: { title: "Gone", detail: "", parts: [] } };
  if (r.committedTo === state.playerTeamId) return { state, feedback: { title: "Already in", detail: `${r.first} ${r.last}`, parts: [] } };
  if (scholarshipsLeft(state) <= 0) return { state, feedback: { title: "No scholarships", detail: "", parts: [] } };
  const rosterNow = state.players.filter((p) => p.teamId === state.playerTeamId).length;
  const incoming = state.recruits.filter((r) => r.committedTo === state.playerTeamId).length;
  if (rosterNow + incoming >= 13) {
    const detail = incoming > 0
      ? "13 with commits: release a player or drop a commit."
      : "Release a player before signing another.";
    return { state, feedback: { title: "Roster full", detail, parts: [] } };
  }
  if (!yourOffer(r, state) && !settingsOf(state).godMode) {
    return { state, feedback: { title: "No offer", detail: "Put a scholarship on the table first.", parts: [] } };
  }
  if (settingsOf(state).godMode) {
    const forced = forceCommit(state, id);
    return forced.ok
      ? { state: forced.state, feedback: { title: `${r.first} committed`, detail: "God Mode. The pledge is in.", parts: [{ label: "Commit", delta: 1 }] } }
      : { state, feedback: { title: "No", detail: "", parts: [] } };
  }
  if ((r.stars >= 5 || r.ovr >= 84) && state.week < 3 && state.phase !== "offseason") {
    return { state, feedback: { title: "Not yet", detail: "He wants to see more before committing (week 3+).", parts: [] } };
  }
  const asked = r.signAsk?.season === state.season && r.signAsk.week === state.week;
  if (asked && r.signAsk && !r.signAsk.hit) {
    return { state, feedback: { title: "Already asked", detail: `${r.first} said no this week. Ask again next week.`, parts: [] } };
  }
  const blocked = signGate(true, Boolean(asked));
  if (blocked) return { state, feedback: { title: "Not yet", detail: blocked, parts: [] } };
  const chance = signChance(r, state);
  const roll = mulberry32(state.seed ^ hashString(id) ^ ((state.season * 53 + state.week) * 997) ^ 0x51a9)();
  const hit = roll * 100 < chance;
  const verbal = settingsOf(state).flipsOn && state.phase !== "offseason" && state.week < 14;
  const recruits = state.recruits.map((x) =>
    x.id === id
      ? {
          ...x,
          signAsk: { season: state.season, week: state.week, hit },
          committedTo: hit ? state.playerTeamId : x.committedTo,
          offers: x.offers.includes(state.playerTeamId) ? x.offers : [...x.offers, state.playerTeamId],
          userOffered: hit || x.userOffered ? true : x.userOffered,
        }
      : x,
  );
  const next = { ...state, recruits };
  return {
    state: next,
    feedback: {
      title: hit ? `${r.first} committed` : `${r.first} said no`,
      detail: hit ? (verbal ? "Verbal. He can still flip." : "Signed.") : "Not this week.",
      parts: hit ? [{ label: "Commit", delta: 1 }] : [],
    },
  };
}

function signGate(offered: boolean, asked: boolean): string | null {
  if (!offered) return "Put a scholarship on the table first.";
  if (asked) return "Already asked this week.";
  return null;
}

function signChance(r: Recruit, state: GameState): number {
  return 50;
}

// NOTE: This is a minimal restoration of the critical function.
// The full engine.ts from the local clone (with newDynasty, lockSchedule, etc.)
// needs to be pushed separately if the build still fails.
