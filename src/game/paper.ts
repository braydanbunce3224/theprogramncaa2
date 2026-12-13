import type { GameRecap, GameResult, GameState } from "./types";
import { TEAM_BY_ID } from "./teams";
import { seasonSpan } from "./calendar";

export interface PaperArticle {
  masthead: string;
  date: string;
  byline: string;
  headline: string;
  dek: string;
  grafs: string[];
}

export function paperFor(state: GameState, result: GameResult, recap: GameRecap): PaperArticle {
  const home = TEAM_BY_ID[result.homeId];
  const away = TEAM_BY_ID[result.awayId];
  const you = state.playerTeamId;
  const youIn = result.homeId === you || result.awayId === you;
  const homeWin = result.homeScore > result.awayScore;
  const winner = homeWin ? home : away;
  const loser = homeWin ? away : home;
  const ws = homeWin ? result.homeScore : result.awayScore;
  const ls = homeWin ? result.awayScore : result.homeScore;
  const margin = ws - ls;
  const star = (homeWin ? recap.homeLeaders : recap.awayLeaders)[0];
  const site = result.homeId === you ? "at home" : result.awayId === you ? "on the road" : "on a neutral floor";

  const grafs: string[] = [];
  grafs.push(recap.lede);
  if (star) {
    grafs.push(
      `${star.name} was the difference. The ${winner?.mascot ?? "winners"} got ${star.pts} from ${star.name.split(" ")[0]}, who shot ${star.fgm}-${star.fga} and played ${star.min} minutes.`,
    );
  }
  if (margin <= 3) {
    grafs.push(`It came down to the last possession. ${winner?.name ?? "The winner"} made the plays. ${loser?.name ?? "The loser"} did not.`);
  } else if (margin <= 8) {
    grafs.push(`${loser?.name ?? "The visitor"} stayed in it. ${winner?.name ?? "The home side"} answered every run and closed it out.`);
  } else if (margin >= 18) {
    grafs.push(`This one was decided early. ${winner?.name ?? "The winner"} led by double digits for most of the night and never looked back.`);
  }
  if (recap.keyPlay && !grafs.some((g) => g.includes(recap.keyPlay.slice(0, 20)))) {
    grafs.push(recap.keyPlay);
  }
  const youWin = (homeWin && result.homeId === you) || (!homeWin && result.awayId === you);
  if (youIn) {
    grafs.push(
      youWin
        ? `For ${home?.name === you || away?.name === you ? (you === result.homeId ? home?.name : away?.name) : "the program"}, it is a win to build on.`
        : `The loss stings. The film will show where it slipped.`,
    );
  }
  grafs.push(
    `${home?.name ?? "Home"} scored ${recap.homePpp.toFixed(2)} points per possession. ${away?.name ?? "Away"} scored ${recap.awayPpp.toFixed(2)}. ${home?.abbr ?? "Home"} had ${recap.homeTo} turnovers and ${recap.homeOrb} offensive boards. ${away?.abbr ?? "Away"} had ${recap.awayTo} and ${recap.awayOrb}.`,
  );

  return {
    masthead: youIn ? `${TEAM_BY_ID[you]?.name ?? "The"} Daily` : "The National",
    date: `${seasonSpan(state.season)} · Week ${result.week}`,
    byline: "Staff",
    headline: recap.headline,
    dek: `${winner?.name ?? "Winner"} ${ws}, ${loser?.name ?? "Loser"} ${ls} ${site}.`,
    grafs,
  };
}
