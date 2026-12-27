import { useEffect, useState } from "react";
import type { HsGame, PlayerCareerState, Pos, Skills, Archetype } from "@/game/player-career/types";
import { BASE_SKILL, START_BUDGET } from "@/game/player-career/types";
import { advanceHsWeek, callCoach, commitToSchool, createPlayerCareer, negotiateNil, playLive, rest, schoolName, trainSkill, visitSchool, type LiveChoice } from "@/game/player-career/engine";
import { PlayerTutorialModal } from "@/components/player-career/PlayerTutorialModal";
import { clearPlayerCareer, clearCollegeWorld, loadCollegeWorld, saveCollegeWorld, loadPlayerCareer, savePlayerCareer } from "@/game/player-career/persist";
import { enrollInCollege, schoolLabel } from "@/game/player-career/college";
import { CollegePhoneApp } from "@/components/player-career/CollegePhoneApp";
import type { GameState } from "@/game/types";

const POS: Pos[] = ["PG", "SG", "SF", "PF", "C"];
const ARCH: Archetype[] = ["Sharpshooter", "Slasher", "Lock Defender", "Floor General", "Two-Way Wing", "Rim Protector"];
const STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];
const HEIGHTS = Array.from({ length: 17 }, (_, i) => 70 + i);

function fmtHeight(inches: number) {
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}
function previewOvr(skills: Skills, pos: Pos) {
  const w = pos === "C" || pos === "PF" ? { shoot: 0.15, finish: 0.35, defense: 0.3, iq: 0.2 }
    : pos === "PG" ? { shoot: 0.2, finish: 0.15, defense: 0.2, iq: 0.45 }
    : { shoot: 0.3, finish: 0.25, defense: 0.2, iq: 0.25 };
  const ovr = Math.round(skills.shoot * w.shoot + skills.finish * w.finish + skills.defense * w.defense + skills.iq * w.iq);
  const stars = ovr >= 78 ? 5 : ovr >= 72 ? 4 : ovr >= 64 ? 3 : 2;
  return { ovr, stars };
}
function wonOf(g: HsGame) {
  return g.won ?? (g.pts >= 16);
}
function scoreOf(g: HsGame) {
  const team = g.teamPts ?? g.pts + 42;
  const opp = g.oppPts ?? team - (wonOf(g) ? 6 : -4);
  return { team, opp };
}
function closeGuide(set: (v: boolean) => void) {
  localStorage.setItem("dribble-player-career-seen-tutorial-v1", "1");
  set(false);
}
function flash(set: (v: string) => void, msg: string) {
  set(msg);
  setTimeout(() => set(""), 2500);
}
function avg(games: HsGame[], key: keyof HsGame) {
  if (!games.length) return 0;
  return games.reduce((n, g) => n + Number(g[key] ?? 0), 0) / games.length;
}
function pct(made: number, att: number) {
  return att ? Math.round((made / att) * 1000) / 10 : 0;
}

export function PlayerCareerApp({ onExit }: { onExit: () => void }) {
  const [state, setState] = useState<PlayerCareerState | null>(null);
  const [world, setWorld] = useState<GameState | null>(null);
  const [tab, setTab] = useState<"week" | "board" | "offers" | "card" | "messages">("week");
  const [posFilter, setPosFilter] = useState<"All" | Pos>("All");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [guide, setGuide] = useState(() => !localStorage.getItem("dribble-player-career-seen-tutorial-v1"));
  const [live, setLive] = useState<{ step: number; log: string[]; choices: LiveChoice[] } | null>(null);
  const [delta, setDelta] = useState<{ skill: string; amount: number } | null>(null);
  const [form, setForm] = useState({ first: "Alex", last: "Rivera", pos: "SG" as Pos, height: 77, homeState: "CA", archetype: "Sharpshooter" as Archetype, skills: { shoot: 62, finish: 58, defense: 56, iq: 60 } as Skills, highSchool: "Central High" });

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

  if (state?.phase === "college" && world) {
    return <><CollegePhoneApp career={state} world={world} onWorld={setWorld} onCareer={setState} onExit={onExit} onReset={() => { clearPlayerCareer(); clearCollegeWorld(); setState(null); setWorld(null); }} />{guide && <PlayerTutorialModal onClose={() => closeGuide(setGuide)} />}</>;
  }

  if (!state) {
    const spent = Object.values(form.skills).reduce((n, v) => n + (v - BASE_SKILL), 0);
    const left = START_BUDGET - spent;
    const preview = previewOvr(form.skills, form.pos);
    return (
      <div style={{ minHeight: "100dvh", background: "#0b1220", color: "#f3f6fb", padding: "1.25rem", fontFamily: "system-ui, sans-serif" }}>
        {guide && <PlayerTutorialModal onClose={() => closeGuide(setGuide)} />}
        <button type="button" onClick={onExit} style={link}>← Back to Title</button>
        <h1 style={{ fontSize: 28, margin: "0 0 0.5rem" }}>Create Player</h1>
        <p style={{ color: "#9aa7bd" }}>Use all 40 points. Projected {preview.ovr} OVR · {preview.stars}★</p>
        <div style={{ display: "grid", gap: 8, maxWidth: 480, marginTop: 16 }}>
          <input value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value })} placeholder="First" style={inp} />
          <input value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} placeholder="Last" style={inp} />
          <input value={form.highSchool} onChange={(e) => setForm({ ...form, highSchool: e.target.value })} placeholder="High School Name" style={inp} />
          <select value={form.pos} onChange={(e) => setForm({ ...form, pos: e.target.value as Pos })} style={inp}>{POS.map((p) => <option key={p}>{p}</option>)}</select>
          <select value={form.archetype} onChange={(e) => setForm({ ...form, archetype: e.target.value as Archetype })} style={inp}>{ARCH.map((a) => <option key={a}>{a}</option>)}</select>
          <select value={form.homeState} onChange={(e) => setForm({ ...form, homeState: e.target.value })} style={inp}>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
          <select value={form.height} onChange={(e) => setForm({ ...form, height: Number(e.target.value) })} style={inp}>{HEIGHTS.map((h) => <option key={h} value={h}>{fmtHeight(h)}</option>)}</select>
          {(["shoot", "finish", "defense", "iq"] as const).map((k) => (
            <label key={k} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ width: 78 }}>{k} {form.skills[k]}</span>
              <button type="button" disabled={form.skills[k] <= 45} onClick={() => setForm({ ...form, skills: { ...form.skills, [k]: form.skills[k] - 1 } })}>−</button>
              <input type="range" min={45} max={82} value={form.skills[k]} onChange={(e) => {
                const raw = Number(e.target.value);
                const maxAllowed = Math.min(82, form.skills[k] + left);
                setForm({ ...form, skills: { ...form.skills, [k]: Math.max(45, Math.min(maxAllowed, raw)) } });
              }} />
              <button type="button" disabled={left <= 0 || form.skills[k] >= 82} onClick={() => setForm({ ...form, skills: { ...form.skills, [k]: form.skills[k] + 1 } })}>+</button>
            </label>
          ))}
          <p>Points remaining: {left} / 40 · Projected {preview.ovr} OVR · {preview.stars}★</p>
          <button type="button" disabled={left !== 0} onClick={() => setState(createPlayerCareer(form))} style={btn}>Start High School Season</button>
        </div>
      </div>
    );
  }

  const games = state.games;
  const last = games.at(-1);
  const wins = games.filter((g) => wonOf(g)).length;
  const losses = games.length - wins;
  const ppg = avg(games, "pts");
  const rpg = avg(games, "reb");
  const apg = avg(games, "ast");
  const spg = avg(games, "stl");
  const bpg = avg(games, "blk");
  const fg = pct(games.reduce((n, g) => n + g.fgm, 0), games.reduce((n, g) => n + g.fga, 0));
  const tp = pct(games.reduce((n, g) => n + g.tpm, 0), games.reduce((n, g) => n + g.tpa, 0));
  const ft = pct(games.reduce((n, g) => n + g.ftm, 0), games.reduce((n, g) => n + g.fta, 0));
  const board = (() => {
    const you = { id: "user", first: state.first, last: state.last, pos: state.pos, state: state.homeState, ovr: state.ovr, stars: state.stars, rank: state.rank, prevRank: state.prevRank, ppg, rpg, apg, isUser: true as const };
    return [...state.rivals.map((r) => ({ ...r, isUser: false as const })), you].sort((a, b) => a.rank - b.rank);
  })();
  const filtered = board.filter((r) => (posFilter === "All" || r.pos === posFilter) && `${r.first} ${r.last}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ minHeight: "100dvh", background: "#0b1220", color: "#f3f6fb", fontFamily: "system-ui, sans-serif" }}>
      {guide && <PlayerTutorialModal onClose={() => closeGuide(setGuide)} />}
      <header style={{ padding: "0.75rem 1rem", borderBottom: "1px solid #1e293b", display: "flex", justifyContent: "space-between" }}>
        <div>
          <strong>{state.first} {state.last}</strong> · {state.highSchool || "Central High"} · {state.pos} · {state.ovr} OVR · {state.stars}★
          <div style={{ fontSize: 13, color: "#9aa7bd" }}>#{state.rank} · Week {Math.min(state.week, 14)}/14 · {ppg.toFixed(1)} PPG · {wins}-{losses}</div>
        </div>
        <div>
          <button type="button" onClick={() => { if (confirm("Start over?")) { clearPlayerCareer(); clearCollegeWorld(); setState(null); setWorld(null); } }} style={link}>Start Over</button>
          <button type="button" onClick={onExit} style={link}>Exit</button>
        </div>
      </header>
      <nav style={{ display: "flex", gap: 8, padding: "0.5rem 1rem" }}>
        {(["week", "board", "offers", "card", "messages"] as const).map((t) => <button key={t} type="button" onClick={() => { setTab(t); if (t === "messages") setState({ ...state, messages: (state.messages ?? []).map((m) => ({ ...m, read: true })) }); }} style={{ ...tabBtn, background: tab === t ? "#1e3a5f" : "transparent" }}>{t}{t === "messages" ? ` ${(state.messages ?? []).filter((m) => !m.read).length}` : ""}</button>)}
      </nav>
      <main style={{ padding: "1rem" }}>
        {tab === "week" && (
          <div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <button type="button" onClick={() => { setState(rest(state)); setDelta({ skill: "iq", amount: 1 }); setTimeout(() => setDelta(null), 2500); flash(setToast, "+25 Energy · +1 IQ"); }} style={btn}>Rest</button>
              <button type="button" onClick={() => setState(advanceHsWeek(state))} style={btn}>Sim Week</button>
              <button type="button" onClick={() => setLive({ step: 0, log: [], choices: [] })} style={btn}>Play Live</button>
              <button type="button" onClick={() => setGuide(true)} style={btn}>? Guide</button>
            </div>
            {toast && <p style={{ background: "#163252", border: "1px solid #f5c16c", borderRadius: 8, padding: 8 }}>{toast}</p>}
            <p>Energy {state.energy} · Sessions left {state.pointsLeft}</p>
            {(["shoot", "finish", "defense", "iq"] as const).map((k) => {
              const blocked = state.energy < 15 ? "Need 15 Energy" : state.skills[k] >= 90 ? "Maxed" : state.pointsLeft <= 0 ? "No sessions" : "";
              return (
                <div key={k} style={{ marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{k} {state.skills[k]}/90 {delta?.skill === k && <span style={{ background: "#34d399", color: "#052e1a", borderRadius: 999, padding: "1px 6px", marginLeft: 6 }}>+{delta.amount}</span>}</span>
                    <button type="button" disabled={!!blocked} title={blocked} onClick={() => { const before = state.skills[k]; const next = trainSkill(state, k); const amt = next.skills[k] - before; if (amt > 0) { setDelta({ skill: k, amount: amt }); setTimeout(() => setDelta(null), 2500); flash(setToast, `+${amt} ${k} (${before} → ${next.skills[k]}) · OVR ${next.ovr}`); } setState(next); }} style={btn}>Train (-15 ⚡){blocked ? ` · ${blocked}` : ""}</button>
                  </div>
                  <div style={{ height: 10, background: "#1e293b", borderRadius: 99 }}><div style={{ width: `${state.skills[k]}%`, height: "100%", background: "#3b6ea5", borderRadius: 99, transition: "width 250ms ease" }} /></div>
                </div>
              );
            })}
            {last && <LastGame g={last} />}
            <Averages wins={wins} losses={losses} ppg={ppg} rpg={rpg} apg={apg} spg={spg} bpg={bpg} fg={fg} tp={tp} ft={ft} />
            <GameLog games={games} />
            {state.committedTo && (
              <div style={{ marginTop: 16, padding: 12, border: "1px solid #3b6ea5", borderRadius: 8 }}>
                <p>Committed to {schoolName(state.committedTo)}.</p>
                {state.week <= 14 && <button type="button" onClick={() => { let s = state; for (let i = 0; i < 20 && s.week <= 14; i++) s = advanceHsWeek(s); setState(s); }} style={btn}>Sim Rest of HS Season</button>}
                {state.week > 14 && <button type="button" onClick={() => { const r = enrollInCollege(state); setState(r.career); setWorld(r.world); }} style={btn}>Start Freshman Season at {schoolName(state.committedTo)} ›</button>}
              </div>
            )}
          </div>
        )}
        {tab === "board" && (
          <div>
            <div id="pc-rank-banner" style={{ border: "1px solid #f5c16c", background: "#163252", borderRadius: 10, padding: 12, marginBottom: 12 }}>
              <strong>Your National Rank: #{state.rank}</strong>
              <div>{state.rank < state.prevRank ? `▲ ${state.prevRank - state.rank}` : state.rank > state.prevRank ? `▼ ${state.rank - state.prevRank}` : "—"} · {state.stars}★ · {state.ovr} OVR</div>
              <button type="button" onClick={() => document.getElementById("pc-user-rank-row")?.scrollIntoView({ behavior: "smooth", block: "center" })} style={btn}>Jump to Me</button>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
              {(["All", ...POS] as const).map((p) => <button key={p} type="button" onClick={() => setPosFilter(p)} style={btn}>{p}</button>)}
            </div>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search recruits" style={inp} />
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} id={r.isUser ? "pc-user-rank-row" : undefined} style={r.isUser ? { background: "#163252", outline: "1px solid #f5c16c" } : { borderBottom: "1px solid #1e293b" }}>
                    <td>#{r.rank}</td>
                    <td>{r.first} {r.last} {r.isUser && <span style={{ marginLeft: 6, background: "#f5c16c", color: "#111", borderRadius: 999, padding: "1px 6px", fontSize: 11 }}>YOU</span>}</td>
                    <td>{r.pos}</td>
                    <td>{r.ovr}</td>
                    <td>{r.stars}★</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {tab === "offers" && (
          <div>
            {state.offers.length === 0 && <p>No offers yet. Keep playing.</p>}
            {state.offers.map((o) => (
              <div key={o.teamId} style={{ border: "1px solid #1e293b", borderRadius: 8, padding: 12, marginBottom: 8 }}>
                <strong>{schoolName(o.teamId)}</strong> · {o.role} · Interest {o.interest}% · NIL ${o.nil}K
                <div style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}>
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
        {tab === "week" && live && (
              <div style={{ border: "1px solid #1e293b", borderRadius: 8, padding: 12, margin: "12px 0" }}>
                <p>Play Live · {["Q3 1:15 left", "Q4 2:05 left", "Q4 0:24 left"][live.step]}</p><button type="button" onClick={() => setLive(null)} style={btn}>Cancel</button>
                {live.log.map((line, i) => <p key={i}>{line}</p>)}{live.step === 3 ? <button type="button" onClick={() => { setState(playLive(state, live.choices)); setLive(null); }} style={btn}>Finish Game</button> : (["shoot", "finish", "iq", "defense"] as LiveChoice[]).map((c) => (
                  <button key={c} type="button" onClick={() => {
                    const choices = [...live.choices, c];
                    const log = [...live.log, c === "shoot" ? "Step-back 3." : c === "finish" ? "Attacked the rim." : c === "iq" ? "Kicked it out." : "Locked up their star."];
                    if (choices.length === 3) setLive({ step: 3, log, choices });
                    else setLive({ step: choices.length, log, choices });
                  }} style={btn}>{c === "shoot" ? "Step-back 3" : c === "finish" ? "Attack the Rim" : c === "iq" ? "Kick to Open Shooter" : "Lock Up Their Star"}</button>
                ))}
              </div>
            )}
            {tab === "messages" && (
              <div>
                {(state.messages ?? []).length === 0 && <p>No texts yet.</p>}
                {(state.messages ?? []).map((m) => <div key={m.id} style={{ borderBottom: "1px solid #1e293b", padding: "8px 0" }}><strong>{m.from}</strong> · Wk {m.week}<div>{m.text}</div></div>)}
              </div>
            )}
            {tab === "card" && (
          <div>
            <p>{state.highSchool || "Central High"} · {state.archetype} · {state.homeState} · {fmtHeight(state.height)} {state.stateChamp && <span style={{ color: "#f5c16c" }}>🏆 State Champion</span>}</p>
            <p>Shoot {state.skills.shoot} · Finish {state.skills.finish} · Defense {state.skills.defense} · IQ {state.skills.iq}</p>
            <Averages wins={wins} losses={losses} ppg={ppg} rpg={rpg} apg={apg} spg={spg} bpg={bpg} fg={fg} tp={tp} ft={ft} />
            <GameLog games={games} />
          </div>
        )}
      </main>
    </div>
  );
}

function LastGame({ g }: { g: HsGame }) {
  const s = scoreOf(g);
  return (
    <section style={{ border: "1px solid #1e293b", borderRadius: 10, padding: 12, marginBottom: 12 }}>
      <strong>Week {g.week} vs {g.opp}</strong> · {wonOf(g) ? "W" : "L"} {s.team}–{s.opp} · Grade {g.grade}
      <table style={{ width: "100%", marginTop: 8, fontSize: 14 }}>
        <tbody>
          <tr><td>MIN</td><td>PTS</td><td>REB</td><td>AST</td><td>STL</td><td>BLK</td><td>FG</td><td>3PT</td><td>FT</td></tr>
          <tr><td>{g.min}</td><td>{g.pts}</td><td>{g.reb}</td><td>{g.ast}</td><td>{g.stl}</td><td>{g.blk}</td><td>{g.fgm}-{g.fga}</td><td>{g.tpm}-{g.tpa}</td><td>{g.ftm}-{g.fta}</td></tr>
        </tbody>
      </table>
    </section>
  );
}
function Averages(p: { wins: number; losses: number; ppg: number; rpg: number; apg: number; spg: number; bpg: number; fg: number; tp: number; ft: number }) {
  return <p style={{ color: "#9aa7bd" }}>Record {p.wins}-{p.losses} · {p.ppg.toFixed(1)} PPG · {p.rpg.toFixed(1)} RPG · {p.apg.toFixed(1)} APG · {p.spg.toFixed(1)} SPG · {p.bpg.toFixed(1)} BPG · FG {p.fg}% · 3P {p.tp}% · FT {p.ft}%</p>;
}
function GameLog({ games }: { games: HsGame[] }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginTop: 8 }}>
      <thead><tr><th>Wk</th><th>Opp</th><th>Score</th><th>MIN</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>FG</th><th>3PT</th><th>FT</th><th>Grade</th></tr></thead>
      <tbody>
        {games.map((g, i) => {
          const s = scoreOf(g);
          return <tr key={i} style={{ borderBottom: "1px solid #1e293b" }}><td>{g.week}</td><td>{g.opp}</td><td>{wonOf(g) ? "W" : "L"} {s.team}-{s.opp}</td><td>{g.min}</td><td>{g.pts}</td><td>{g.reb}</td><td>{g.ast}</td><td>{g.stl}</td><td>{g.blk}</td><td>{g.fgm}-{g.fga}</td><td>{g.tpm}-{g.tpa}</td><td>{g.ftm}-{g.fta}</td><td>{g.grade}</td></tr>;
        })}
      </tbody>
    </table>
  );
}

const inp: React.CSSProperties = { background: "#111827", border: "1px solid #1e293b", color: "#f3f6fb", padding: 8, borderRadius: 6 };
const btn: React.CSSProperties = { background: "#1e3a5f", border: "1px solid #3b6ea5", color: "#f3f6fb", padding: "8px 12px", borderRadius: 8, cursor: "pointer" };
const tabBtn: React.CSSProperties = { border: "1px solid #1e293b", color: "#f3f6fb", padding: "6px 12px", borderRadius: 8, cursor: "pointer" };
const link: React.CSSProperties = { background: "none", border: 0, color: "#8ab4f8", marginLeft: 8 };
