import { useMemo, useState } from "react";
import type { GameState } from "@/game/types";
import type { PlayerCareerState } from "@/game/player-career/types";
import { phoneData, teamName } from "@/game/player-career/college-data";
import { simGame, simWeek } from "@/game/engine";

type AppId = "home" | "games" | "rankings" | "kpoy" | "leaders" | "draft";

export function CollegePhoneApp({
  career, world, onWorld, onExit,
}: {
  career: PlayerCareerState;
  world: GameState;
  onWorld: (w: GameState) => void;
  onExit: () => void;
}) {
  const [app, setApp] = useState<AppId>("home");
  const data = useMemo(() => phoneData(world, career.collegePlayerId ?? "pc-user"), [world, career.collegePlayerId]);
  const you = world.players.find((p) => p.id === (career.collegePlayerId ?? "pc-user"));
  const rec = world.teams[world.playerTeamId];

  return (
    <div style={{ minHeight: "100dvh", background: "#070b14", display: "flex", justifyContent: "center", padding: "1rem" }}>
      <div style={{ width: "100%", maxWidth: 440, background: "#0b1220", border: "1px solid #1e3a5f", borderRadius: 28, overflow: "hidden", minHeight: 720, display: "flex", flexDirection: "column" }}>
        <header style={{ padding: "10px 14px", borderBottom: "1px solid #1e293b", display: "flex", justifyContent: "space-between", fontSize: 13 }}>
          <span>{teamName(world.playerTeamId)} · {rec?.wins ?? 0}-{rec?.losses ?? 0}</span>
          <span>FR · {you?.ovr ?? career.ovr} OVR</span>
          <button type="button" onClick={onExit} style={{ background: "none", border: 0, color: "#8ab4f8" }}>Exit</button>
        </header>
        <main style={{ flex: 1, overflow: "auto", padding: 14 }}>
          {app === "home" && (
            <div>
              <h2 style={{ margin: "0 0 8px" }}>{career.first} {career.last}</h2>
              <p style={{ color: "#9aa7bd" }}>{career.pos} · NIL ${career.nilAgreed ?? 0}K · kPOY #{data.kpoy.userRow?.rank ?? "—"}</p>
              <p>Draft: {data.draft.pick ? `#${data.draft.pick}` : data.draft.band}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
                <button type="button" onClick={() => onWorld(simGame(world))} style={btn}>Sim Next Game</button>
                <button type="button" onClick={() => onWorld(simWeek(world))} style={btn}>Sim Week</button>
              </div>
              <p style={{ fontSize: 13, color: "#9aa7bd" }}>Week {world.week} · {world.phase}</p>
            </div>
          )}
          {app === "games" && (
            <div>
              <h3>Schedule</h3>
              <ul style={{ listStyle: "none", padding: 0, fontSize: 14 }}>
                {world.results.slice(-8).map((r) => (
                  <li key={r.id} style={{ padding: "6px 0", borderBottom: "1px solid #1e293b" }}>
                    {r.homeId === world.playerTeamId ? "vs" : "@"} {teamName(r.homeId === world.playerTeamId ? r.awayId : r.homeId)} · {r.homeScore}-{r.awayScore}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {app === "rankings" && (
            <div>
              <h3>AP Top 25</h3>
              {data.ap.slice(0, 15).map((r, i) => (
                <div key={r.id} style={{ padding: "4px 0", color: r.id === world.playerTeamId ? "#f5c16c" : "#f3f6fb" }}>#{i + 1} {teamName(r.id)}</div>
              ))}
            </div>
          )}
          {app === "kpoy" && (
            <div>
              <p>Your kPOY: #{data.kpoy.userRow?.rank ?? "—"} · {data.kpoy.userRow?.rating}</p>
              {data.kpoy.top.slice(0, 20).map((r) => (
                <div key={r.id} style={{ padding: "4px 0", background: r.isUser ? "#1e3a5f" : "transparent" }}>
                  #{r.rank} {r.name} · {r.school} · {r.rating} {r.isUser ? "YOU" : ""}
                </div>
              ))}
            </div>
          )}
          {app === "leaders" && (
            <div>
              <h3>National leaders</h3>
              <p style={{ fontSize: 13, color: "#9aa7bd" }}>Live from the college world.</p>
              <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{JSON.stringify(data.leaders, null, 1).slice(0, 600)}</pre>
            </div>
          )}
          {app === "draft" && (
            <div>
              <p>Your stock: {data.draft.pick ? `Pick #${data.draft.pick} · R${data.draft.round}` : data.draft.band}</p>
              {data.draft.board.slice(0, 20).map((p: { playerId: string; pick: number; name: string; teamId: string }) => (
                <div key={p.playerId} style={{ padding: "4px 0", background: p.playerId === (career.collegePlayerId ?? "pc-user") ? "#1e3a5f" : "transparent" }}>
                  #{p.pick} {p.name} · {teamName(p.teamId)}
                </div>
              ))}
            </div>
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

const btn: React.CSSProperties = { background: "#1e3a5f", border: "1px solid #3b6ea5", color: "#f3f6fb", padding: "8px 12px", borderRadius: 8, cursor: "pointer" };
const dock: React.CSSProperties = { border: 0, color: "#f3f6fb", padding: "10px 2px", fontSize: 11, cursor: "pointer" };
