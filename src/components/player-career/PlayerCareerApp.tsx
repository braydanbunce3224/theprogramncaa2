import { useEffect, useState } from "react";
import type { PlayerCareerState, Pos, Skills, Archetype } from "@/game/player-career/types";
import { BASE_SKILL, START_BUDGET } from "@/game/player-career/types";
import { advanceHsWeek, callCoach, commitToSchool, createPlayerCareer, negotiateNil, schoolName, trainSkill, visitSchool } from "@/game/player-career/engine";
import { clearPlayerCareer, clearCollegeWorld, loadCollegeWorld, saveCollegeWorld } from "@/game/player-career/persist";
import { enrollInCollege, schoolLabel } from "@/game/player-career/college";
import { CollegePhoneApp } from "@/components/player-career/CollegePhoneApp";
import type { GameState } from "@/game/types";
import { loadPlayerCareer, savePlayerCareer } from "@/game/player-career/persist";

const POS: Pos[] = ["PG", "SG", "SF", "PF", "C"];
const ARCH: Archetype[] = ["Sharpshooter", "Slasher", "Lock Defender", "Floor General", "Two-Way Wing", "Rim Protector"];

export function PlayerCareerApp({ onExit }: { onExit: () => void }) {
  const [state, setState] = useState<PlayerCareerState | null>(null);
  const [world, setWorld] = useState<GameState | null>(null);
  const [tab, setTab] = useState<"week" | "board" | "offers" | "card">("week");
  const [form, setForm] = useState({ first: "Alex", last: "Rivera", pos: "SG" as Pos, height: 77, homeState: "CA", archetype: "Sharpshooter" as Archetype, skills: { shoot: 62, finish: 58, defense: 56, iq: 60 } as Skills });

  useEffect(() => {
    const s = loadPlayerCareer();
    if (s) setState(s);
    const w = loadCollegeWorld();
    if (w) setWorld(w as GameState);
  }, []);
  useEffect(() => { if (state) savePlayerCareer(state); }, [state]);
  useEffect(() => { if (world) saveCollegeWorld(world); }, [world]);
  useEffect(() => {
    if (state?.phase === "college" && !world && state.committedTo) {
      const r = enrollInCollege(state);
      setState(r.career);
      setWorld(r.world);
    }
  }, [state, world]);

  if (state?.phase === "college" && world) return <CollegePhoneApp career={state} world={world} onWorld={setWorld} onExit={onExit} onReset={() => { clearPlayerCareer(); clearCollegeWorld(); setState(null); setWorld(null); }} />;

  if (!state) {
    const spent = Object.values(form.skills).reduce((n, v) => n + (v - BASE_SKILL), 0);
    const left = START_BUDGET - spent;
    return (
      <div style={{ minHeight: "100dvh", background: "#0b1220", color: "#f3f6fb", padding: "1.25rem", fontFamily: "system-ui, sans-serif" }}>
        <button type="button" onClick={onExit} style={{ background: "none", border: 0, color: "#8ab4f8", marginBottom: "1rem" }}>← Back to Title</button>
        <h1 style={{ fontSize: 28, margin: "0 0 0.5rem" }}>Create Player</h1>
        <p style={{ color: "#9aa7bd" }}>40 skill points · High school senior season</p>
        <div style={{ display: "grid", gap: 8, maxWidth: 420, marginTop: 16 }}>
          <input value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value })} placeholder="First" style={inp} />
          <input value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} placeholder="Last" style={inp} />
          <select value={form.pos} onChange={(e) => setForm({ ...form, pos: e.target.value as Pos })} style={inp}>{POS.map((p) => <option key={p}>{p}</option>)}</select>
          <select value={form.archetype} onChange={(e) => setForm({ ...form, archetype: e.target.value as Archetype })} style={inp}>{ARCH.map((a) => <option key={a}>{a}</option>)}</select>
          {(["shoot", "finish", "defense", "iq"] as const).map((k) => (
            <label key={k} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ width: 70 }}>{k} {form.skills[k]}</span>
              <button type="button" disabled={form.skills[k] <= 45} onClick={() => setForm({ ...form, skills: { ...form.skills, [k]: form.skills[k] - 1 } })}>−</button>
              <input type="range" min={45} max={82} value={form.skills[k]} onChange={(e) => {
              const raw = Number(e.target.value);
              const maxAllowed = Math.min(82, form.skills[k] + left);
              const nextVal = Math.max(45, Math.min(maxAllowed, raw));
              setForm({ ...form, skills: { ...form.skills, [k]: nextVal } });
            }} />
              <button type="button" disabled={left <= 0 || form.skills[k] >= 82} onClick={() => setForm({ ...form, skills: { ...form.skills, [k]: form.skills[k] + 1 } })}>+</button>
            </label>
          ))}
          <p>{left} points left</p>
          <button type="button" disabled={left !== 0} onClick={() => setState(createPlayerCareer(form))} style={btn}>Start High School Season</button>
        </div>
      </div>
    );
  }

  const ppg = state.games.length ? (state.games.reduce((n, g) => n + g.pts, 0) / state.games.length).toFixed(1) : "—";
  return (
    <div style={{ minHeight: "100dvh", background: "#0b1220", color: "#f3f6fb", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ padding: "0.75rem 1rem", borderBottom: "1px solid #1e293b", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <strong>{state.first} {state.last}</strong> · {state.pos} · {state.ovr} OVR · {state.stars}★
          <div style={{ fontSize: 13, color: "#9aa7bd" }}>#{state.rank} · Week {Math.min(state.week, 14)}/14 · {ppg} PPG · Energy {state.energy}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={() => { if (confirm("Start over?")) { clearPlayerCareer(); clearCollegeWorld(); setState(null); setWorld(null); } }} style={{ background: "none", border: 0, color: "#9aa7bd" }}>Start Over</button>
          <button type="button" onClick={onExit} style={{ background: "none", border: 0, color: "#8ab4f8" }}>Exit</button>
        </div>
      </header>
      <nav style={{ display: "flex", gap: 8, padding: "0.5rem 1rem" }}>
        {(["week", "board", "offers", "card"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} style={{ ...tabBtn, background: tab === t ? "#1e3a5f" : "transparent" }}>{t}</button>
        ))}
      </nav>
      <main style={{ padding: "1rem" }}>
        {tab === "week" && (
          <div>
            <p>Train a skill or rest, then play the week.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "0.75rem 0" }}>
              {(["shoot", "finish", "defense", "iq"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setState(trainSkill(state, k))} style={btn}>Train {k}</button>
              ))}
              <button type="button" onClick={() => setState({ ...state, energy: Math.min(100, state.energy + 25) })} style={btn}>Rest</button>
            </div>
            <button type="button" onClick={() => setState(advanceHsWeek(state))} style={btn}>Sim Week</button>
            {state.games.at(-1) && <p style={{ marginTop: 12 }}>Last: {state.games.at(-1)!.pts} pts · {state.games.at(-1)!.grade}</p>}
            {state.committedTo && (
              <div style={{ marginTop: 16, padding: 12, border: "1px solid #3b6ea5", borderRadius: 8 }}>
                <p>Committed to {schoolName(state.committedTo)}.</p>
                {state.week <= 14 && <button type="button" onClick={() => { let s = state; for (let i = 0; i < 20 && s.week <= 14; i++) s = advanceHsWeek(s); setState(s); }} style={btn}>Sim Rest of HS Season</button>}
                {state.week > 14 && (
                  <button type="button" onClick={() => { const r = enrollInCollege(state); setState(r.career); setWorld(r.world); }} style={btn}>Start Freshman Season at {schoolName(state.committedTo)} ›</button>
                )}
              </div>
            )}
            {world && (
              <div style={{ marginTop: 16 }}>
                <p>{schoolLabel(state.committedTo!)} · College year {state.collegeYear ?? 1}</p>
                <button type="button" onClick={() => setWorld(world)} style={btn}>Sim Next Game</button>
              </div>
            )}
          </div>
        )}
        {tab === "board" && (
          <div>
            <p>Your rank: #{state.rank} {state.rank < state.prevRank ? `▲ ${state.prevRank - state.rank}` : state.rank > state.prevRank ? `▼ ${state.rank - state.prevRank}` : ""}</p>
            <ul style={{ listStyle: "none", padding: 0, fontSize: 14 }}>
              {[...state.rivals, { id: "user", first: state.first, last: state.last, pos: state.pos, ovr: state.ovr, stars: state.stars, rank: state.rank, isUser: true }].sort((a, b) => a.rank - b.rank).map((r) => (
                <li key={r.id} style={{ padding: "4px 0", borderBottom: "1px solid #1e293b", background: (r as any).isUser ? "#1e3a5f" : "transparent", outline: (r as any).isUser ? "1px solid #f5c16c" : "none" }}>
                  #{r.rank} {r.first} {r.last} · {r.pos} · {r.ovr} · {r.stars}★ {(r as any).isUser ? "YOU" : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
        {tab === "offers" && (
          <div>
            {state.offers.length === 0 && <p>No offers yet. Keep playing.</p>}
            {state.offers.map((o) => (
              <div key={o.teamId} style={{ border: "1px solid #1e293b", borderRadius: 8, padding: 12, marginBottom: 8 }}>
                <strong>{schoolName(o.teamId)}</strong> · {o.role} · Interest {o.interest}% · NIL ${o.nil}K
                <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                  <button type="button" onClick={() => setState(visitSchool(state, o.teamId))} style={btn}>Visit ({state.visitsLeft})</button>
                  <button type="button" onClick={() => { const r = negotiateNil(state, o.teamId, Math.round(o.nil * 1.15)); setState(r.state); alert(r.result); }} style={btn}>+15%</button>
                  <button type="button" onClick={() => { const r = negotiateNil(state, o.teamId, Math.round(o.nil * 1.3)); setState(r.state); alert(r.result); }} style={btn}>+30%</button>
                  <button type="button" onClick={() => setState(callCoach(state, o.teamId))} style={btn}>Call</button>
                  {!state.committedTo && <button type="button" onClick={() => setState(commitToSchool(state, o.teamId))} style={btn}>Commit</button>}
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === "card" && (
          <div>
            <p>{state.archetype} · {state.homeState} · {state.height}"</p>
            <p>Shoot {state.skills.shoot} · Finish {state.skills.finish} · Defense {state.skills.defense} · IQ {state.skills.iq}</p>
            <p>{state.games.length} games · {ppg} PPG</p>
          </div>
        )}
      </main>
    </div>
  );
}

const inp: React.CSSProperties = { background: "#111827", border: "1px solid #1e293b", color: "#f3f6fb", padding: 8, borderRadius: 6 };
const btn: React.CSSProperties = { background: "#1e3a5f", border: "1px solid #3b6ea5", color: "#f3f6fb", padding: "8px 12px", borderRadius: 8, cursor: "pointer" };
const tabBtn: React.CSSProperties = { border: "1px solid #1e293b", color: "#f3f6fb", padding: "6px 12px", borderRadius: 8, cursor: "pointer" };
