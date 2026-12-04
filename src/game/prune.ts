import type { GameState } from "./types";

/** Keep recent news, mail, and only the results the UI still needs. */
export function pruneHistory(state: GameState): GameState {
  const news = (state.news ?? []).slice(0, 30);
  const mail = (state.mail ?? []).slice(0, 24);
  const you = state.playerTeamId;
  const season = state.season ?? 0;
  // Keep every game from the last 2 seasons. Older non-user games are dropped; your games stay as score lines.
  const results = (state.results ?? []).filter((r) => {
    const rs = (r as any).season;
    if (rs == null || rs >= season - 1) return true;
    return r.homeId === you || r.awayId === you;
  }).map((r) => {
    const rs = (r as any).season;
    if (rs != null && rs < season - 2) {
      const { tape, log, homeBox, awayBox, recap, ...rest } = r as any;
      return rest;
    }
    return r;
  });
  return { ...state, news, mail, results };
}

/** Departed players become small archive rows. Cap series. */
export function compactArchive(state: GameState): GameState {
  const you = state.playerTeamId;
  const players = (state.players ?? []).map((p) => {
    const live = p.teamId && p.teamId !== "archive" && p.teamId !== "pro";
    if (live && p.teamId === you) return p;
    if (live) {
      // CPU roster: keep what the sim needs, drop career detail.
      const { growth, awards, career, stats, ...rest } = p as any;
      return { ...rest, growth: undefined, awards: undefined, career: undefined };
    }
    // Departed: tiny row.
    return {
      id: p.id,
      first: p.first,
      last: p.last,
      pos: p.pos,
      year: p.year,
      ovr: p.ovr,
      teamId: p.teamId,
    } as any;
  });
  const teams = { ...state.teams };
  for (const [id, t] of Object.entries(teams)) {
    if (t.series && typeof t.series === "object") {
      const keys = Object.keys(t.series);
      if (keys.length > 24) {
        const keep = keys.slice(-24);
        const next: any = {};
        for (const k of keep) next[k] = (t.series as any)[k];
        teams[id] = { ...t, series: next };
      }
    }
  }
  // After signing day the recruit pool is dead weight. During the season the board stays.
  const signed = state.phase === "offseason" || state.phase === "preseason";
  const recruits = signed
    ? (state.recruits ?? []).filter((r) => r.committedTo === you || r.userOffered).slice(0, 40)
    : state.recruits;
  return { ...state, players, teams, recruits };
}
