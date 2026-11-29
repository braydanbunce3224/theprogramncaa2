import type { CardGrade, Expectations, GameState, SeasonCard } from "./types";
import { clamp } from "./rng";
import { TEAM_BY_ID } from "./teams";
import { promiseLine } from "./locker";
import { yourAwards } from "./awards";
import { clauseLive } from "./contract";

const LETTERS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F"];

function letterOf(score: number) {
  if (score >= 92) return "A";
  if (score >= 84) return "A-";
  if (score >= 78) return "B+";
  if (score >= 72) return "B";
  if (score >= 66) return "B-";
  if (score >= 60) return "C+";
  if (score >= 54) return "C";
  if (score >= 46) return "C-";
  if (score >= 38) return "D";
  return "F";
}

function capLetter(letter: string, cap: string) {
  const i = LETTERS.indexOf(letter);
  const c = LETTERS.indexOf(cap);
  if (i < 0 || c < 0) return letter;
  return i < c ? cap : letter;
}

function efficiencyRank(state: GameState, teamId: string) {
  const ids = Object.keys(state.teams).filter((id) => !state.teams[id]?.guest);
  const em = (id: string) => {
    const rot = state.players.filter((p) => p.teamId === id && !p.redshirt).sort((a, b) => b.ovr - a.ovr).slice(0, 8);
    const ovr = rot.length ? rot.reduce((n, p) => n + p.ovr, 0) / rot.length : 62 + ((state.teams[id]?.prestige ?? 50) - 50) * 0.3;
    const t = state.teams[id];
    return (ovr - 70) * 1.35 + (t?.wins ?? 0) * 0.35 - (t?.losses ?? 0) * 0.35;
  };
  const order = ids.map((id) => ({ id, em: em(id) })).sort((a, b) => b.em - a.em || a.id.localeCompare(b.id));
  const rank = order.findIndex((r) => r.id === teamId) + 1;
  return { rank: rank > 0 ? rank : order.length, n: Math.max(2, order.length) };
}

export function makeExpectations(state: GameState): Expectations {
  const id = state.playerTeamId;
  const { rank, n } = efficiencyRank(state, id);
  const pct = clamp(0.78 - 0.56 * ((rank - 1) / (n - 1)), 0.16, 0.9);
  const wins = clamp(Math.round(pct * 30), 5, 28);
  const ncaa = rank <= 55 || wins >= 22;
  const note = `Projection, not the contract. Efficiency rank ${rank} looks like a ${wins}-win team. ${ncaa ? "An NCAA bid is in range." : "An NCAA bid would be a bonus."}`;
  return { wins, ncaa, note };
}

function grade(label: string, score: number, note: string): CardGrade {
  return { label, letter: letterOf(score), note };
}

export function makeReportCard(state: GameState): SeasonCard {
  const you = state.teams[state.playerTeamId]!;
  const exp = state.expectations ?? makeExpectations(state);
  const sel = state.selection;
  const ncaa = Boolean(sel?.ncaa?.some((b) => b.teamId === you.id));
  const title = sel?.champ === you.id;
  const conf = sel?.confTourney === you.id || sel?.autos?.[you.conference] === you.id;

  const winScore = clamp(55 + (you.wins - exp.wins) * 6 + (you.losses === 0 ? 8 : 0), 20, 99);
  const postScore = title ? 99 : ncaa ? (exp.ncaa ? 86 : 94) : exp.ncaa ? 38 : 70;
  const grew = state.offseasonReport?.grew?.length ?? 0;
  const campJumps = state.camp?.jumps?.length ?? grew;
  const devScore = clamp(48 + campJumps * 6 + ((state.coachSkills?.development ?? 46) - 46) * 0.4, 28, 96);
  const promises = (state.promises ?? []).filter((p) => p.season === state.season);
  const kept = promises.filter((p) => p.kept === true).length;
  const broke = promises.filter((p) => p.kept === false).length;
  const lockerScore = promises.length ? clamp(70 + kept * 8 - broke * 16, 24, 96) : 68;
  const signed = state.recruits.filter((r) => r.committedTo === state.playerTeamId);
  const stars = signed.reduce((n, r) => n + r.stars, 0);
  const recScore = clamp(40 + stars * 4 + signed.length * 2, 28, 96);
  const heat = state.compliance?.heat ?? 0;
  const compScore = clamp(92 - heat * 1.4, 20, 96);
  const awards = yourAwards(state).length;
  const awardScore = clamp(50 + awards * 10, 50, 98);
  const clauses = (state.contract?.clauses ?? []).map((c) => clauseLive(state, c));
  const missed = clauses.filter((c) => !c.met);
  const clauseScore = clauses.length ? clamp(82 - missed.length * 26 + (clauses.length - missed.length) * 4, 16, 96) : 70;
  const moodN = Math.round((state.adHeat + state.fanMood + state.donorMood) / 3);

  const grades = [
    grade("Wins", winScore, `${you.wins}-${you.losses} against a ${exp.wins}-win ask.`),
    grade("March", postScore, title ? "National champion." : ncaa ? "NCAA Tournament bid." : exp.ncaa ? "Missed the tournament." : "No bid expected."),
    grade("Contract", clauseScore, missed.length ? `Missed ${missed.map((c) => c.label).join(", ")}.` : "Every clause was met."),
    grade("Building", clamp(moodN, 20, 96), `AD ${state.adHeat} · fans ${state.fanMood} · donors ${state.donorMood}.`),
    grade("Development", devScore, campJumps ? `${campJumps} jump${campJumps === 1 ? "" : "s"} in camp.` : "No jumps."),
    grade("Locker room", lockerScore, promiseLine(state)),
    grade("Class", recScore, `${signed.length} signed · ${stars} stars in the class.`),
    grade("NCAA", compScore, heat ? `Compliance heat ${heat}.` : "No compliance issues."),
    grade("Awards", awardScore, awards ? `${awards} national honor${awards === 1 ? "" : "s"}.` : "Nobody on the lists."),
  ];

  const weight = (label: string) => (label === "Wins" || label === "Contract" ? 2 : label === "Building" ? 1.5 : 1);
  const band = (letter: string) => letter.startsWith("A") ? 90 : letter.startsWith("B") ? 75 : letter.startsWith("C") ? 58 : letter.startsWith("D") ? 42 : 28;
  let num = 0;
  let den = 0;
  for (const g of grades) {
    const w = weight(g.label);
    num += band(g.letter) * w;
    den += w;
  }
  const bump = conf ? 4 : 0;
  let overall = letterOf(num / den + bump + (title ? 8 : 0));
  const missedWins = missed.some((c) => c.kind === "wins") || you.wins + 2 < exp.wins;
  if (!title && !ncaa && missedWins && state.adHeat <= 48) overall = capLetter(overall, "C");
  const school = TEAM_BY_ID[you.id]?.name ?? "the program";
  const letter =
    overall.startsWith("A")
      ? `Great year at ${school}.`
      : overall.startsWith("B")
        ? `Solid year. The next one still has to be good.`
        : overall.startsWith("C")
          ? `Average year. The AD is going to want more.`
          : `Not good enough. They're going to look at other coaches.`;

  return {
    season: state.season,
    expectedWins: exp.wins,
    expectedNcaa: exp.ncaa,
    grades,
    overall,
    letter,
  };
}
