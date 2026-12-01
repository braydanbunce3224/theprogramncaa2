import type { GameState } from "./types";

/** Keep recent news, mail, and box-score detail; summarize or drop older material so long careers stay small. */
export function pruneHistory(state: GameState): GameState {
  const news = (state.news ?? []).slice(0, 40);
  const mail = (state.mail ?? []).slice(0, 30);
  // Keep full results for the last 3 seasons; older ones drop tape/log
  const cutoff = (state.season ?? 0) - 3;
  const results = (state.results ?? []).map((r) => {
    if ((r as any).season != null && (r as any).season < cutoff) {
      const { tape, log, ...rest } = r as any;
      return rest;
    }
    return r;
  });
  return { ...state, news, mail, results };
}

/** Compact departed players and cap series so 100-year saves stay small. */
export function compactArchive(state: GameState): GameState {
  const players = (state.players ?? []).map((p) => {
    if (p.teamId && p.teamId !== "archive") return p;
    return {
      id: p.id,
      first: p.first,
      last: p.last,
      pos: p.pos,
      year: p.year,
      ovr: p.ovr,
      teamId: p.teamId,
      // drop heavy fields
    } as any;
  });
  const teams = { ...state.teams };
  for (const [id, t] of Object.entries(teams)) {
    if (t.series && typeof t.series === "object") {
      const keys = Object.keys(t.series);
      if (keys.length > 40) {
        const keep = keys.slice(-40);
        const next: any = {};
        for (const k of keep) next[k] = (t.series as any)[k];
        teams[id] = { ...t, series: next };
      }
    }
  }
  return { ...state, players, teams };
}
