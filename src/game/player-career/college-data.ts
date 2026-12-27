import type { GameState, Player } from "../types";
import { apPoll, kenpom, netRanks } from "../ranks";
import { leadersOf, conferenceLeaders } from "../leaders";
import { draftBand, bandLabel } from "../college";
import { mockBoard } from "../depth";
import { TEAM_BY_ID } from "../teams";

export interface KpoyRow {
  id: string; name: string; school: string; pos: string; rating: number; rank: number;
  ppg: number; rpg: number; apg: number; fg: number; isUser: boolean;
}

export function kenpomPlayerRankings(world: GameState, userPlayerId: string, limit = 100) {
  const rows: KpoyRow[] = world.players
    .filter((p) => p.teamId && TEAM_BY_ID[p.teamId])
    .map((p) => {
      const g = Math.max(1, p.seasonGames || 1);
      const ppg = (p.stats?.pts ?? p.ovr * 0.2) / g;
      const rpg = (p.stats?.reb ?? 4) / g;
      const apg = (p.stats?.ast ?? 2) / g;
      const rating = Number((ppg * 0.04 + rpg * 0.03 + apg * 0.04 + p.ovr * 0.01).toFixed(2));
      return {
        id: p.id, name: `${p.first} ${p.last}`, school: TEAM_BY_ID[p.teamId]?.name ?? p.teamId,
        pos: p.pos, rating, rank: 0, ppg: Number(ppg.toFixed(1)), rpg: Number(rpg.toFixed(1)),
        apg: Number(apg.toFixed(1)), fg: 45, isUser: p.id === userPlayerId,
      };
    })
    .sort((a, b) => b.rating - a.rating);
  rows.forEach((r, i) => { r.rank = i + 1; });
  const userRow = rows.find((r) => r.id === userPlayerId) ?? null;
  return { top: rows.slice(0, limit), userRow, totalRanked: rows.length };
}

export function userDraftStatus(world: GameState, userPlayerId: string) {
  const board = mockBoard(world);
  const hit = board.find((p: { playerId: string }) => p.playerId === userPlayerId);
  const player = world.players.find((p) => p.id === userPlayerId);
  const band = player ? bandLabel(draftBand(player)) : "Undrafted";
  return { pick: hit?.pick ?? null, round: hit?.round ?? null, band, board };
}

export function phoneData(world: GameState, userPlayerId: string) {
  return {
    ap: apPoll(world).slice(0, 25),
    net: netRanks(world).slice(0, 40),
    kp: kenpom(world).slice(0, 40),
    leaders: leadersOf(world),
    confLeaders: conferenceLeaders(world),
    kpoy: kenpomPlayerRankings(world, userPlayerId),
    draft: userDraftStatus(world, userPlayerId),
  };
}

export function teamName(id: string) {
  return TEAM_BY_ID[id]?.name ?? id;
}
