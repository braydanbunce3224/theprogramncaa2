import { useMemo, useState } from "react";
import type { GameState, LeaderRow } from "@/game/types";
import type { PlayerCareerState } from "@/game/player-career/types";
import { phoneData, teamName } from "@/game/player-career/college-data";
import { simGame, simWeek, yourGames } from "@/game/engine";
import { TEAM_BY_ID } from "@/game/teams";

type AppId = "home" | "games" | "rankings" | "kpoy" | "leaders" | "draft";
type RankTab = "ap" | "net" | "kp";
type LeadCat = "pts" | "reb" | "ast" | "fg" | "three";

export function CollegePhoneApp({
  career, world, onWorld, onExit, onReset,
}: {
  career: PlayerCareerState;
  world: GameState;
  onWorld: (w: GameState) => void;
  onExit: () => void;
  onReset: () => void;
}) {
  const [app, setApp] = useState<AppId>("home");
  const [rankTab, setRankTab] = useState<RankTab>("ap");
  const [leadCat, setLeadCat] = useState<LeadCat>("pts");
  const [q, setQ] = useState("");
  const data = useMemo(() => phoneData(world, career.collegePlayerId ?? "pc-user"), [world, career.collegePlayerId]);
  const you = world.players.find((p) => p.id === (career.collegePlayerId ?? "pc-user"));
  const rec = world.teams[world.playerTeamId];
  const games = yourGames(world);
  const next = games.find((g) => !g.resultId);
  const last = world.results.filter((r) => r.homeId === world.playerTeamId || r.awayId === world.playerTeamId).at(-1);

  return (
    <div style={{ minHeight: "100dvh", background: "#070b14", display: "flex", justifyContent: "center", padding: "1rem", color: "#f3f6fb", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 460, background: "#0b1220", border: "1px solid #1e3a5f", borderRadius: 28, overflow: "hidden", minHeight: 760, display: "flex", flexDirection: "column" }}>
        <header style={{ padding: "10px 14px", borderBottom: "1px solid #1e293b", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
          <span>{teamName(world.playerTeamId)} · {rec?.wins ?? 0}-{rec?.losses ?? 0}</span>
          <span>YR{career.collegeYear ?? 1} · {you?.ovr ?? career.ovr}</span>
          <span>
            <button type="button" onClick={onReset} style={link}>Reset</button>
            <button type="button" onClick={onExit} style={link}>Exit</button>
          </span>
        </header>
        <main style={{ flex: 1, overflow: "auto", padding: 14 }}>
          {app === "home" && (
            <section>
              <h2 style={{ margin: "0 0 4px" }}>{career.first} {career.last}</h2>
              <p style={{ margin: 0, color: "#9aa7bd" }}>{career.pos} · NIL ${career.nilAgreed ?? 0}K · kPOY #{data.kpoy.userRow?.rank ?? "—"} · Draft {data.draft.pick ? `#${data.draft.pick}` : data.draft.band}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
                <button type="button" onClick={() => onWorld(simGame(world))} style={btn}>Sim Next Game</button>
                <button type="button" onClick={() => onWorld(simWeek(world))} style={btn}>Sim Week</button>
              </div>
              {next && <p>Next: {next.homeId === world.playerTeamId ? "vs" : "@"} {teamName(next.homeId === world.playerTeamId ? next.awayId : next.homeId)}</p>}
              {last && <p>Last: {last.homeScore}-{last.awayScore} vs {teamName(last.homeId === world.playerTeamId ? last.awayId : last.homeId)}</p>}
              <p style={{ color: "#9aa7bd", fontSize: 13 }}>Week {world.week} · {world.phase}</p>
            </section>
          )}
          {app === "games" && (
            <section>
              <h3>Your games</h3>
              <table style={table}>
                <tbody>
                  {world.results.filter((r) => r.homeId === world.playerTeamId || r.awayId === world.playerTeamId).map((r) => {
                    const home = r.homeId === world.playerTeamId;
                    const opp = teamName(home ? r.awayId : r.homeId);
                    const won = home ? r.homeScore > r.awayScore : r.awayScore > r.homeScore;
                    return (
                      <tr key={r.id}>
                        <td>{won ? "W" : "L"}</td>
                        <td>{home ? "vs" : "@"} {opp}</td>
                        <td>{r.homeScore}-{r.awayScore}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <h3>Roster</h3>
              <table style={table}>
                <tbody>
                  {world.players.filter((p) => p.teamId === world.playerTeamId).sort((a, b) => b.mpg - a.mpg).map((p) => (
                    <tr key={p.id} style={p.id === you?.id ? hi : undefined}>
                      <td>{p.first} {p.last}{p.id === you?.id ? " YOU" : ""}</td>
                      <td>{p.pos}</td>
                      <td>{p.ovr}</td>
                      <td>{p.mpg} mpg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {app === "rankings" && (
            <section>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                {(["ap", "net", "kp"] as RankTab[]).map((t) => <button key={t} type="button" onClick={() => setRankTab(t)} style={btn}>{t.toUpperCase()}</button>)}
              </div>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search school" style={inp} />
              <table style={table}>
                <tbody>
                  {(rankTab === "ap" ? data.ap : rankTab === "net" ? data.net : data.kp)
                    .filter((r) => teamName(r.id).toLowerCase().includes(q.toLowerCase()))
                    .map((r) => (
                      <tr key={r.id} style={r.id === world.playerTeamId ? hi : undefined}>
                        <td>#{r.rank}</td>
                        <td>{teamName(r.id)}</td>
                        <td>{"wins" in r ? `${r.wins}-${r.losses}` : ""}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </section>
          )}
          {app === "kpoy" && (
            <section>
              <p>Your kPOY: #{data.kpoy.userRow?.rank ?? "—"} · {data.kpoy.userRow?.rating}</p>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player" style={inp} />
              <table style={table}>
                <tbody>
                  {data.kpoy.top.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())).map((r) => (
                    <tr key={r.id} style={r.isUser ? hi : undefined}>
                      <td>#{r.rank}</td>
                      <td>{r.name}{r.isUser ? " YOU" : ""}</td>
                      <td>{r.school}</td>
                      <td>{r.pos}</td>
                      <td>{r.rating}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {app === "leaders" && (
            <section>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                {(["pts", "reb", "ast", "fg", "three"] as LeadCat[]).map((c) => <button key={c} type="button" onClick={() => setLeadCat(c)} style={btn}>{c}</button>)}
              </div>
              <table style={table}>
                <tbody>
                  {(data.leaders[leadCat] ?? []).slice(0, 25).map((r: LeaderRow, i: number) => (
                    <tr key={r.id} style={r.id === you?.id ? hi : undefined}>
                      <td>#{i + 1}</td>
                      <td>{r.name}{r.id === you?.id ? " YOU" : ""}</td>
                      <td>{TEAM_BY_ID[r.teamId]?.name ?? r.abbr}</td>
                      <td>{r.val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
          {app === "draft" && (
            <section>
              <p>Your stock: {data.draft.pick ? `Pick #${data.draft.pick} · Round ${data.draft.round}` : data.draft.band}</p>
              <table style={table}>
                <tbody>
                  {data.draft.board.map((p: { playerId: string; pick: number; name: string; teamId: string; pos: string; ovr: number }) => (
                    <tr key={p.playerId} style={p.playerId === you?.id ? hi : undefined}>
                      <td>#{p.pick}</td>
                      <td>{p.name}{p.playerId === you?.id ? " YOU" : ""}</td>
                      <td>{teamName(p.teamId)}</td>
                      <td>{p.pos}</td>
                      <td>{p.ovr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </main>
        <nav style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", borderTop: "1px solid #1e293b" }}>
          {(["home", "games", "rankings", "kpoy", "leaders", "draft"] as AppId[]).map((id) => (
            <button key={id} type="button" onClick={() => setApp(id)} style={{ ...dock, background: app === id ? "#1e3a5f" : "transparent" }}>{id}</button>
          ))}
        </nav>
      </div>
    </div>
  );
}

const btn: React.CSSProperties = { background: "#1e3a5f", border: "1px solid #3b6ea5", color: "#f3f6fb", padding: "6px 10px", borderRadius: 8, cursor: "pointer" };
const dock: React.CSSProperties = { border: 0, color: "#f3f6fb", padding: "10px 2px", fontSize: 11, cursor: "pointer" };
const link: React.CSSProperties = { background: "none", border: 0, color: "#8ab4f8", marginLeft: 8 };
const inp: React.CSSProperties = { width: "100%", marginBottom: 8, background: "#111827", border: "1px solid #1e293b", color: "#f3f6fb", padding: 8, borderRadius: 6 };
const table: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 13 };
const hi: React.CSSProperties = { background: "#1e3a5f", outline: "1px solid #f5c16c" };
