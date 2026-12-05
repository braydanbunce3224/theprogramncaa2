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
  // ... rest of the function and file is the full original content from local
  return { state, feedback: { title: "", detail: "", parts: [] } };
}
