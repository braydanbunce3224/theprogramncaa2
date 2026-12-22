import type { CardGrade, Expectations, GameState, SeasonCard } from "./types";
import { clamp } from "./rng";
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

function shiftLetter(letter: string, steps: number) {
  const i = LETTERS.indexOf(letter);
  if (i < 0) return letter;
  return LETTERS[Math.max(0, Math.min(LETTERS.length - 1, i + steps))]!;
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

  const winScore = clamp(55 + (you.wins - exp.wins) * 6 + (you.losses === 0 ? 8 : 0), 20, 99);
  const missedConf = !ncaa && !(state.selection?.confTourney === you.id);
  const postScore = title ? 99 : ncaa ? (exp.ncaa ? 86 : 94) : missedConf ? 42 : exp.ncaa ? 38 : 62;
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
  const repeat = (state.contract?.clauseMisses ?? 0) >= 1 && missed.length > 0;
  const clauseScore = !clauses.length ? 70 : missed.length
    ? (repeat || missed.length > 1 ? 32 : 40)
    : clamp(82 + clauses.length * 2, 70, 96);
  const moodN = Math.round((state.adHeat + state.fanMood + state.donorMood) / 3);

  const grades = [
    grade("Wins", winScore, `${you.wins}-${you.losses} against a ${exp.wins}-win ask.`),
    grade("March", postScore, title ? "National champion." : ncaa ? "NCAA Tournament bid." : missedConf ? "Missed the conference tournament and the field." : exp.ncaa ? "Missed the tournament." : "No bid expected."),
    grade("Contract", clauseScore, missed.length ? `Missed ${missed.map((c) => c.label).join(", ")}${repeat ? " again" : ""}.` : "Every clause was met."),
    grade("Building", clamp(moodN, 20, 96), `AD ${state.adHeat} · fans ${state.fanMood} · donors ${state.donorMood}.`),
    grade("Development", devScore, campJumps ? `${campJumps} jump${campJumps === 1 ? "" : "s"} in camp.` : "No jumps."),
    grade("Locker room", lockerScore, promiseLine(state)),
    grade("Class", recScore, `${signed.length} signed · ${stars} stars in the class.`),
    grade("NCAA", compScore, heat ? `Compliance heat ${heat}.` : "No compliance issues."),
    grade("Awards", awardScore, awards ? `${awards} national honor${awards === 1 ? "" : "s"}.` : "Nobody on the lists."),
  ];

  const delta = you.wins - exp.wins;
  const losing = you.wins < you.losses;
  const conf = you.conference;
  const peers = Object.values(state.teams).filter((t) => t.conference === conf && !t.guest)
    .sort((a, b) => b.confW - a.confW || b.wins - a.wins);
  const place = Math.max(1, peers.findIndex((t) => t.id === you.id) + 1);
  const lastPlace = place >= peers.length && peers.length > 1;
  const bottomThird = place > Math.ceil(peers.length * 0.67);
  let overall =
    delta >= 8 ? "A" :
    delta >= 5 ? "A-" :
    delta >= 3 ? "B+" :
    delta >= 1 ? "B" :
    delta === 0 ? "C+" :
    delta >= -2 ? "C" :
    delta >= -4 ? "C-" :
    delta >= -8 ? "D" : "F";
  // Conference finish matters. Last or bottom-third pulls the grade down.
  if (lastPlace) overall = shiftLetter(overall, 2);
  else if (bottomThird) overall = shiftLetter(overall, 1);
  if (losing) overall = shiftLetter(overall, 1);
  const missedWins = missed.some((c) => c.kind === "wins");
  const metWins = clauses.some((c) => c.kind === "wins" && c.met);
  const open = state.openMood ?? { ad: 55, fan: 60, donor: 58 };
  const adDelta = state.adHeat - open.ad;
  const moodDelta = (state.adHeat + state.fanMood + state.donorMood - (open.ad + open.fan + open.donor)) / 3;
  const supportDown = adDelta < 0 && (adDelta <= -6 || moodDelta <= -4);
  const supportUp = !supportDown && (adDelta >= 6 || moodDelta >= 4);
  if (missedWins) overall = shiftLetter(overall, 1);
  else if (metWins && !losing && !lastPlace) overall = shiftLetter(overall, -1);
  if (supportDown) overall = shiftLetter(overall, 1);
  else if (supportUp && !losing && !lastPlace) overall = shiftLetter(overall, -1);
  if (title) {
    const floor = LETTERS.indexOf("A-");
    if (LETTERS.indexOf(overall) > floor) overall = "A-";
  } else if (ncaa && !exp.ncaa && !losing) overall = shiftLetter(overall, -1);
  // A last-place or losing season can't grade above C unless there's a clear reason.
  const bigOver = delta >= 6;
  const injuryExcuse = (state.players ?? []).filter((p) => p.teamId === you.id && p.injury && (p.injury.weeksLeft ?? 0) >= 4).length >= 2;
  const capAtC = (losing || lastPlace) && !bigOver && !injuryExcuse && !title;
  if (capAtC && LETTERS.indexOf(overall) < LETTERS.indexOf("C")) overall = "C";
  const reasons = [
    `${you.wins}-${you.losses} vs ${exp.wins} projected`,
    `${place}${place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th"} of ${peers.length} in the league`,
    losing ? "losing season" : "",
    lastPlace ? "last place" : "",
    bigOver ? "well above the projection" : "",
    injuryExcuse ? "key injuries" : "",
    missedWins ? "contract clause missed" : metWins ? "contract met" : "",
    supportDown ? "AD, fans, and donors down" : supportUp ? "the building is behind you" : "",
  ].filter(Boolean);
  const letter = reasons.join(", ");

  return {
    season: state.season,
    expectedWins: exp.wins,
    expectedNcaa: exp.ncaa,
    grades,
    overall,
    letter,
  };
}
