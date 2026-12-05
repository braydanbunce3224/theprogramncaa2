import { openDraft } from "./college";
import type { CoachContract, ContractClause, ContractReview, ClauseResult, GameState, JobOffer, Mail } from "./types";
import { TEAM_BY_ID, TEAMS } from "./teams";
import { clamp, mulberry32, type Rng } from "./rng";
import { identityName } from "./engine-util";
import { adFirst, adFrom } from "./voices";
import { finishUserCarousel } from "./carousel";

export function takeContractJob(state: GameState, teamId: string): { state: GameState; ok: boolean } {
  const review = state.contractReview;
  const offer = review?.jobs.find((j) => j.teamId === teamId);
  if (!offer || !TEAM_BY_ID[teamId]) return { state, ok: false };
  const prev = state.playerTeamId;
  const name = identityName(state.identity);
  const school = TEAM_BY_ID[teamId]!;
  const loyal = state.players
    .filter((p) => p.teamId === prev && p.morale >= 72 && p.year < 4 && !(p.injury && p.injury.weeksLeft > 0))
    .sort((a, b) => b.morale - a.morale || b.ovr - a.ovr)
    .slice(0, 2);
  const followIds = new Set(loyal.map((p) => p.id));
  const followed = loyal.map((p) => `${p.first} ${p.last}`).join(" and ");
  const moved: GameState = {
    ...state,
    playerTeamId: teamId,
    contract: { ...offer.contract, remaining: offer.contract.years, yearOnJob: 1, clauseMisses: 0 },
    contractReview: review ? { ...review, resolved: true } : null,
    offseasonReport: null,
    selection: null,
    draft: null,
    reportCard: null,
    potw: [],
    awards: [],
    podcasts: [],
    recordBook: { teamId, allW: 0, allL: 0, titles: 0, longestHome: 0 },
    snake:
      review && (review.decision !== "fire" || review.abrupt)
        ? { season: state.season, coach: name, from: TEAM_BY_ID[prev]?.name ?? "the last job", to: school.name }
        : state.snake ?? null,
    adHeat: 58,
    fanMood: 56,
    donorMood: 54,
    players: state.players.map((p) =>
      followIds.has(p.id) ? { ...p, teamId, portalFrom: prev, portalSeason: state.season } : p,
    ),
    teams: {
      ...state.teams,
      [teamId]: { ...state.teams[teamId], wins: 0, losses: 0, confW: 0, confL: 0 },
    },
    mail: [
      {
        id: `hire-${state.season}-${teamId}`,
        from: adFrom(state),
        subject: `Welcome to ${school.name}`,
        body: `${name.split(" ")[0] || "Coach"},\n\n${school.name} is yours. ${offer.contract.years} years. We need ${offer.contract.clauses.map((c) => (c.kind === "postseason" ? "a postseason bid" : c.kind === "ncaa" ? "an NCAA bid" : c.label)).join(" and ")}.${followed ? `\n\n${followed} entered the portal and followed you. They are transfers, not part of the class.` : ""}\n\nCome by the office when you get in.\n\n${adFirst(state)}\nAthletic director`,
        week: 0,
        read: false,
        tone: "good" as const,
      },
      ...state.mail,
    ].slice(0, 40),
  };
  const withDraft = openDraft(finishUserCarousel(moved));
  return { ok: true, state: withDraft };
}
