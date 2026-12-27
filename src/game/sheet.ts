import type { GameState, Player, RecruitWants } from "./types";
import { TEAM_BY_ID, teamOf } from "./teams";
import { settingsOf } from "./league";
import { pipelineMemoryLine } from "./recruit-depth";
import { recentErrors } from "./diag";
import { seasonSpan } from "./calendar";

export const BUILD = 102;

export const CHANGELOG = [
  "Build 102: graduated seniors stay eligible for the pro draft.",
  "Build 101: Player Career user stays out of the AI portal and keeps rotation minutes.",
  "Build 100: next season locks the schedule, NIL renewal persists, seniors see the draft first.",
  "Build 99: Selection Sunday rollout copy, offseason NIL, transfer portal, and pro draft.",
  "Build 98: visible training deltas, shared HS post-game helper, college phone icons and KenPom columns.",
  "Build 97: KentuckyRitchie joins the Burner, both superfans always post, game-by-game reactions.",
  "Build 96: Tbluntz24 pinned in the Burner, live toggles look clickable, Play Live only when opened.",
  "Build 95: Sim to Selection Sunday starts immediately, Tbluntz24 in the Burner, Play Live and messages.",
  "Build 94: training feedback, Player Career tutorial, phone home grid.",
  "Build 93: named high school, league opponents, full college phone with clickable box scores and training.",
  "Build 92: full HS box scores, game log, polished Top 150, creation height and state.",
  "Build 91: college world persists, full phone tables, HS board highlights you.",
  "Build 90: Player Career college smartphone — rankings, kPOY, leaders, mock draft.",
  "Build 89: Player Career (Beta) — creation clamps, HS scores, highlighted board, college enroll.",
  "Build 88: Player Career button opens in-app, consistent box scores, seeded offers, visit-once, NIL tiers.",
  "Build 87: Player Career mode (create, HS season, offers, NIL, commit).",
  "Build 86: guest players filtered after teams is declared.",
  "Build 85: TDZ crash fixed, topUp fallback distributes 2s and 1s.",
  "Build 84: guests purged on rollover, proHistory archives even with 0 eligible players.",
  "Build 83: guests stay out of CPU schedules, proHistory archives on stay/go, box scores always sum to score.",
  "Build 82: draft does not pre-commit user players, seatDraft on go/stay/done, guest abbrs.",
  "Build 81: guest box-score titles, draft dedupe, fired-hired recap, single period, run articles.",
  "Build 80: exhibition teams show their names in paper, recap, and wire.",
  "Build 79: draft picks do not pile at 60, awards persist on job change, yearOnJob only increments after a coached season.",
  "Build 78: Selection Sunday saves stay in selection phase until NCAA games exist.",
  "Build 77: save loader no longer crashes on packed schedule arrays.",
  "Build 76: year counter uses yearOnJob, NIT label stays after exit, Sim game in tournament, an/a grammar.",
  "Build 74: exhibition teams show their names in recap headlines and body.",
  "Build 73: scroll resets on tab switch, one visit per week enforces, Selection Sunday is a real Sunday, cup teams show their names.",
  "Build 72: season sim shows week progress.",
  "Build 71: higher minimum shot weight so on-floor players get attempts, name error near the inputs.",
  "Build 70: toast is narrower, browser back goes to hub, camp history shows actual gains.",
  "Build 69: players are subbed when they exceed their mpg target.",
  "Build 68: AD review only says down if it dropped, pipeline separates verbal from signed, recap features the winner.",
  "Build 67: scroll to top on tab switch.",
  "Build 66: text fixes, continue only when a save exists, carousel reasons match the record.",
  "Build 65: elite teams decline low-major home games, Selection Sunday is a Sunday, one visit per week, international recruits don't want home.",
  "Build 64: week advances after live games, exhibitions excluded from record, fewer hyphenated names, box score totals everyone.",
  "Build 63: Sim game button wired to simGame, full-width stacked box score, and arena-navy Recruiting & Bracket polish.",
  "Build 62: Sim game button for multi-game weeks, broadcast live scoreboard, and polished box score.",
  "Build 61: arena-navy Gym/Hub overhaul and Eras restored on title.",
  "Build 60: obsidian-navy title screen with glowing blue play-diagram logo and purple holdovers removed.",
  "Build 59: arena-navy visual overhaul part 1 — global palette, typography, title screen, and sidebar.",
  "Build 58: NIT and CBI teams see Sim to the NIT / Sim to the CBI.",
  "Build 57: rotation minutes, sim to half, NIT/CBI buttons, and all conferences in archives.",
  "Build 56: scholarships, the right game, and Daily runs that can reach the Final Four.",
  "Build 55: Daily Challenge is a seeded mini-game. How to Play and Daily open from the title.",
  "Build 54: Daily Challenge on the title screen. Same team for everyone, Wordle-style share.",
  "Build 53: Discord link removed until the server is ready.",
  "Build 52: share cards on recap and bracket, add-to-home nudge, and a Discord link.",
  "Build 51: How to Play from the title screen returns to the title, not a blank Gym.",
  "Build 50: cleaner UI. System sans for body and records, Pixelify only on the title and badges, softer borders.",
  "Build 49: NinjaFightAll is in the Burner. Big Kentucky fan, slight Utah State.",
  "Build 48: the recruiting board refills every offseason, the backup loads, and the draft matches the mock.",
  "Build 47: each recap has a newspaper article you can open and read.",
  "Build 46: popups that clear on their own can also be tapped to dismiss.",
  "Build 45: a new career keeps the old one, a full phone no longer deletes unbacked saves, quiet players keep real stats, and late close games keep the starters.",
  "Build 44: the court label matches the last play, and both teams' possessions stay within 2 so PPP is real.",
  "Build 43: older saves show in Load Game, subs wait out their rest, the court label matches the last scoring play, and buy games are labeled and capped at 3.",
  "Build 42: the court label matches the last play, possessions stay within 2, staff fills spread noncon, and the expectations card uses the current rank.",
  "Build 41: history pruning reverted, 0-minute lines are zeros, subs wait 8 straight minutes, and a short rotation fills itself.",
  "Build 40: long careers save and load, the draft matches the mock, the roster caps at 13, a bad year puts you on the hot seat, and a job change shows the new school's departures.",
  "Build 39: 5-stars wait until week 3 on every path, sub lines show the clock, draft picks land near the mock, short rosters reach 200 minutes, and the first dynasty asks about the tutorial.",
  "Build 38: Sim to the offseason has a real Yes and Stop, shows progress, and keeps a backup save. 5-stars wait until week 3, auto-subs log, and pre-1980 odds are hidden.",
  "Build 37: NCAA loss no longer dumps you into the CBI. March buttons, era plays, auto-subs, and elite commits wait until week 3.",
  "Build 36: scoreboard, contract, camp, rotation, draft, recruiting, possessions, minutes, and desktop polish.",
  "Contact / feedback button added.",
  "Build 34: prestige pulls back toward each school's base (and the user school moves again), NCAA games favor the better team more, coach names stay unique, major awards are never trimmed, and saves and sim speed are tighter.",
  "Stress-test fixes: conference tourney games now credit player stats, recruit class scaled so league OVR holds, CPU prestige moves each offseason, assisted recruiting capped by prestige, March favors stronger teams more, coach names no longer collide or use digits, major awards kept forever, and long saves stay smaller.",
  "Build 32. A 25–7 résumé is harder to jump with a 19–13 record. The bracket shows each round through the title. A timeout rests tired legs, and the opening tip starts fresh. Team minutes add to 200. The shot chart says when it is a sample. A roster does not repeat a last name, and a new coach does not take a player's name. Unknown addresses are a 404.",
  "A two-game conference series is one home and one away. One-game opponents split home and away. The default lineup gives starter minutes to the players marked starter, including a point guard. Player of the Week clears when the next season opens and stays empty until Week 1.",
  "Season review keeps the letter it had when the year ended. Later changes in the building do not rewrite it. The draft is spread across positions, and no position takes more than about a third of a round. Conference home and away games are mixed, with no more than three in a row, and the two games against the same school are not in back-to-back weeks. Player of the Week, the national player of the year, and the podcast title stay the same after a reload. News, the new-season note, and save names say 2027–28, not a single year.",
  "Capital C is a C again, on the menu and on the labels. A season reads 2026–27 everywhere, including the offseason, the season review, awards, the banner room, the Hall of Fame, and the record book. The year grade follows the win projection, the contract, and whether the AD, fans, and donors moved. An 8-win year against a 10-win projection, with the contract missed and the AD down, is a D, and the card says why. Sacramento went 7-11 in the Pacific West, which is the Big West here. That tournament takes the top eight to a neutral site. A team outside those eight never got a game, the rest of the league played the bracket off to the side, and Selection Sunday showed up with no explanation. It now says you missed it and where you finished. If you are in, you play, and those games count on the schedule, the record, and the résumé. Other leagues use their own fields and sites. If graduation leaves fewer than 10 players, walk-ons arrive that summer and the AD writes. The next season still opens with 13. A prospect says Offered only when you offered, or when assisted recruiting did. Other schools' offers are labeled as theirs.",
  "Simmed games stay in a real scoring range for the era. A modern team does not finish in the 30s, and the winner of the game does not change. In a live game, the last few trips stay on screen above the play card.",
  "The NCAA field is 76 teams from 2026 on, with an opening round before the bracket of 64. Older seasons still use 68. You can answer a letter in the inbox. In a live game, every play is on the card, with a note and a counter.",
  "Eras use the conference and school names from that year. Southwest Texas State becomes Texas State in 2003. Gonzaga is not in the Pac-12 until 2026.",
  "A scholarship and a visit count once. The commit percentage matches the interest on the card.",
  "Your save stays on this phone or browser when the game is updated. It is not an account, so a different website will not have it. Export a file in Settings if you ever move.",
  "The bracket and the selection show use the same results. The shot chart matches the box score.",
  "Box scores spread the shots. One player cannot take the whole team's offense.",
  "2-for-1 shows when you have the ball, ahead or tied, with 31–40 seconds left.",
  "Practice bumps one player this week. The roster shows the +1.",
  "Archives keep prior champions, awards, conference tables, box scores, and retired numbers.",
  "You can add a school. It stays on the board, the schedule, and the standings.",
  "Late games keep a real score.",
  "You can pick the season back up from the gym.",
  "100% free. No ads, no energy, no loot boxes.",
  "Exhibition cups are D2, D3, and NAIA boards you can schedule before the season. They are not Division I.",
  "The recruiting board shows the other schools, a leaning meter, and who in the circle is loudest.",
].join("\n");

export function rivalRows(interest: Record<string, number> | undefined, committed: string | null) {
  const rows = Object.entries(interest ?? {})
    .filter(([, n]) => Number.isFinite(n))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, n]) => ({ id, name: teamOf(id).name, n: Math.round(n) }));
  const lean = committed ? teamOf(committed).name : rows[0]?.name ?? "";
  return { rows, lean };
}

export function circleLine(w: RecruitWants | undefined): string {
  if (!w) return "Scout him to see what his camp wants.";
  const rows: [string, number, string][] = [
    ["Mom", w.home ?? 0, "wants him close to home"],
    ["Dad", w.minutes ?? 0, "wants a real role"],
    ["AAU coach", w.nil ?? 0, "keeps bringing up money"],
    ["HS coach", w.academics ?? 0, "cares about class"],
  ];
  rows.sort((a, b) => b[1] - a[1]);
  const top = rows[0]!;
  return `${top[0]} ${top[2]}`;
}

export function commitWord(flipsOn: boolean, committed: boolean): string {
  if (!committed) return "";
  return flipsOn ? "Verbal" : "Signed";
}

export function signingBlurb(state: GameState): string | null {
  const late = state.phase === "offseason" || state.week >= 14;
  if (!late) return null;
  const you = state.playerTeamId;
  const yours = state.recruits.filter((r) => r.committedTo === you);
  const stars = yours.reduce((n, r) => n + r.stars, 0);
  const bySchool = new Map<string, number>();
  for (const r of state.recruits) {
    if (!r.committedTo || r.committedTo === you) continue;
    bySchool.set(r.committedTo, (bySchool.get(r.committedTo) ?? 0) + r.stars);
  }
  let rival = "";
  let rivalStars = 0;
  for (const [id, n] of bySchool) {
    if (n > rivalStars) {
      rivalStars = n;
      rival = teamOf(id).name;
    }
  }
  const rank = 1 + [...bySchool.values()].filter((n) => n > stars).length;
  const flip = Boolean(state.settings?.flipsOn);
  const lock = !flip ? "These commits are signed." : "Signing day. Earlier verbals are signed now.";
  return `Signing class: ${yours.length} commits, ${stars} stars. Ranked ${rank}${rival ? `. ${rival} has ${rivalStars} stars` : ""}. ${lock}`;
}

export function poachWatch(state: GameState): { id: string; name: string; line: string }[] {
  const you = state.playerTeamId;
  return state.players
    .filter((p) => p.teamId === you && (p.morale < 48 || (p.ovr >= 74 && p.mpg < 14)))
    .sort((a, b) => a.morale - b.morale)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: `${p.first} ${p.last}`,
      line: p.morale < 48 ? `Morale ${p.morale}. Portal risk if the window opens.` : `${p.mpg} minutes for a ${p.ovr}. He wants a bigger role.`,
    }));
}

export function unitGrade(starters: Player[]): { off: number; def: number; note: string } | null {
  if (starters.length < 5) return null;
  const five = starters.slice(0, 5);
  const shoot = five.reduce((n, p) => n + (p.skills?.shoot ?? p.ovr), 0) / 5;
  const fin = five.reduce((n, p) => n + (p.skills?.finish ?? p.ovr), 0) / 5;
  const def = five.reduce((n, p) => n + (p.skills?.defense ?? p.ovr), 0) / 5;
  const iq = five.reduce((n, p) => n + (p.skills?.iq ?? p.ovr), 0) / 5;
  const off = Math.round(92 + (shoot - 70) * 0.35 + (fin - 70) * 0.28 + (iq - 70) * 0.22);
  const drtg = Math.round(108 - (def - 70) * 0.4 - (iq - 70) * 0.15);
  const note = iq >= 74 ? "They talk." : def >= 74 ? "They guard." : shoot >= 74 ? "They shoot it." : "Fine, not scary.";
  return { off, def: drtg, note };
}

export function clutchSplit(state: GameState): { w: number; l: number } {
  const you = state.playerTeamId;
  let w = 0;
  let l = 0;
  for (const r of state.results) {
    if (r.homeId !== you && r.awayId !== you) continue;
    const mine = r.homeId === you ? r.homeScore : r.awayScore;
    const opp = r.homeId === you ? r.awayScore : r.homeScore;
    if (Math.abs(mine - opp) > 5) continue;
    if (mine > opp) w++;
    else l++;
  }
  return { w, l };
}

export function confSplit(state: GameState): { w: number; l: number } {
  const you = state.playerTeamId;
  const t = state.teams[you];
  return { w: t?.confW ?? 0, l: t?.confL ?? 0 };
}

export function searchTape(state: GameState, q: string): { id: string; line: string }[] {
  const query = q.trim().toLowerCase();
  if (query.length < 2) return [];
  const you = state.playerTeamId;
  const out: { id: string; line: string }[] = [];
  for (const r of state.results) {
    if (r.homeId !== you && r.awayId !== you) continue;
    const opp = teamOf(r.homeId === you ? r.awayId : r.homeId).name;
    const bits = [r.recap?.headline, r.recap?.lede, r.recap?.keyPlay, ...(r.recap?.notes ?? []), ...(r.recap?.grafs ?? [])];
    const hit = bits.find((b) => b && b.toLowerCase().includes(query));
    if (!hit && !opp.toLowerCase().includes(query)) continue;
    const mine = r.homeId === you ? r.homeScore : r.awayScore;
    const theirs = r.homeId === you ? r.awayScore : r.homeScore;
    out.push({ id: r.id, line: `Wk ${r.week} ${opp} ${mine}-${theirs} · ${hit ?? r.recap?.headline ?? "Final"}` });
    if (out.length >= 12) break;
  }
  return out;
}

export function rosterCsv(state: GameState): string {
  const you = state.playerTeamId;
  const rows = [["first", "last", "pos", "year", "ovr", "pot", "mpg", "usage", "morale"]];
  for (const p of state.players.filter((x) => x.teamId === you).sort((a, b) => b.ovr - a.ovr)) {
    rows.push([
      p.first,
      p.last,
      p.pos,
      String(p.year),
      String(p.ovr),
      String(p.potential),
      String(p.mpg),
      String(p.usage ?? ""),
      String(p.morale),
    ]);
  }
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
}

export function downloadText(filename: string, text: string, mime = "text/plain") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function challengeCode(state: GameState): string {
  return `DRB-${state.season}-${state.seed}`;
}

export function bugReport(state: GameState): string {
  const t = state.teams[state.playerTeamId];
  const school = TEAM_BY_ID[state.playerTeamId]?.name ?? state.playerTeamId;
  const s = settingsOf(state);
  const errs = recentErrors();
  return [
    "Dribble bug report",
    CHANGELOG.split("\n")[0] ?? "Dribble",
    `School: ${school}`,
    `Season ${seasonSpan(state.season)} week ${state.week} ${state.phase}`,
    `Record: ${t?.wins ?? 0}-${t?.losses ?? 0}`,
    `Seed: ${state.seed}`,
    `Difficulty: ${s.difficulty}`,
    `Last errors: ${errs.length ? errs.join(" | ") : "none"}`,
    "What happened:",
  ].join("\n");
}

export function seasonReport(state: GameState): string {
  const you = state.playerTeamId;
  const t = state.teams[you];
  const school = teamOf(you).name;
  const games = state.results.filter((r) => r.homeId === you || r.awayId === you);
  let oppW = 0;
  let oppG = 0;
  for (const r of games) {
    const opp = r.homeId === you ? r.awayId : r.homeId;
    const ot = state.teams[opp];
    if (!ot) continue;
    oppW += ot.wins;
    oppG += ot.wins + ot.losses;
  }
  const sos = oppG ? (oppW / oppG).toFixed(3) : "—";
  const top = state.players
    .filter((p) => p.teamId === you)
    .sort((a, b) => (b.stats?.pts ?? 0) - (a.stats?.pts ?? 0) || b.ovr - a.ovr)
    .slice(0, 5);
  const portal = (state.portal?.transfers ?? []).filter((x) => x.committedTo === you);
  const awards = (state.awards ?? []).filter((a) => a.season === state.season);
  const lines = [
    `# ${school} · ${seasonSpan(state.season)}`,
    `Record ${t?.wins ?? 0}-${t?.losses ?? 0} · Conf ${t?.confW ?? 0}-${t?.confL ?? 0}`,
    `SOS ${sos} (opponent win rate)`,
    "",
    "Top players",
    ...top.map((p) => `- ${p.first} ${p.last} ${p.pos} · ${p.stats?.pts ?? 0} pts · ${p.ovr} ovr`),
    "",
    `Portal wins: ${portal.length}${portal.length ? ` (${portal.map((p) => `${p.first} ${p.last}`).slice(0, 4).join(", ")})` : ""}`,
    awards.length ? `Awards: ${awards.slice(0, 6).map((a) => `${a.name} ${a.kind}`).join("; ")}` : "Awards: none posted yet",
  ];
  return lines.join("\n");
}

const ROOM = "dribble-room.";

export function hostRoom(codeSeed: string): string {
  const code = (codeSeed || Math.random().toString(36).slice(2, 8)).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return code || "ROOM1";
}

export function writeRoom(code: string, save: string) {
  const key = ROOM + code.toUpperCase();
  const file = JSON.stringify({ code: code.toUpperCase(), save, at: Date.now() });
  try {
    localStorage.setItem(key, file);
  } catch {
    /* ignore */
  }
  return file;
}

export function readRoom(code: string): string | null {
  try {
    const raw = localStorage.getItem(ROOM + code.trim().toUpperCase());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { save?: string };
    return typeof parsed.save === "string" ? parsed.save : null;
  } catch {
    return null;
  }
}

export function pipelineLine(state: GameState): string {
  const you = state.playerTeamId;
  const home = TEAM_BY_ID[you]?.state;
  const mine = state.recruits.filter((r) => r.state && home && r.state === home);
  const committed = mine.filter((r) => r.committedTo === you).length;
  const word = state.phase === "offseason" || !state.settings?.flipsOn ? "signed" : "verbal";
  return home
    ? `Pipeline · ${home}: ${mine.length} on the national board, ${committed} ${word}. ${pipelineMemoryLine(state)}`
    : "Pipeline opens once the school has a home state.";
}

const CHAL_KEY = "dribble-2026.challenge";

export function readChallengeSeed(): number {
  try {
    const raw = localStorage.getItem(CHAL_KEY) ?? "";
    if (!/^\d+$/.test(raw)) return 0;
    return Number(raw) >>> 0;
  } catch {
    return 0;
  }
}

export function writeChallengeSeed(n: number) {
  try {
    if (!n) localStorage.removeItem(CHAL_KEY);
    else localStorage.setItem(CHAL_KEY, String(n >>> 0));
  } catch {
    /* ignore */
  }
}
