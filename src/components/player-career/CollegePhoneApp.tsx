import { useEffect, useMemo, useRef, useState } from "react";
import type { GameState, LeaderRow, Player, RecapPlayer } from "@/game/types";
import type { PlayerCareerState } from "@/game/player-career/types";
import { phoneData, teamName } from "@/game/player-career/college-data";
import { PlayerTutorialModal } from "@/components/player-career/PlayerTutorialModal";
import { goOffseason, lockSchedule, simGame, simWeek, startNextSeason, yourGames } from "@/game/engine";
import { declareForDraft, minUserMpg, negotiateRenewal, portalOffers, renewalOffer, transferToSchool } from "@/game/player-career/college";
import { TEAM_BY_ID } from "@/game/teams";
import { TeamLogo } from "@/components/game/team-logo";

type AppId = "home" | "gameday" | "gym" | "games" | "rankings" | "kpoy" | "leaders" | "draft" | "settings";
type RankTab = "ap" | "net" | "kp";
type LeadCat = "pts" | "reb" | "ast" | "fg" | "three";
type GameTab = "boxes" | "schedule" | "roster";

export function CollegePhoneApp({
  career, world, onWorld, onCareer, onExit, onReset,
}: {
  career: PlayerCareerState;
  world: GameState;
  onWorld: (w: GameState) => void;
  onCareer?: (c: PlayerCareerState) => void;
  onExit: () => void;
  onReset: () => void;
}) {
  const [app, setApp] = useState<AppId>("home");
  const [rankTab, setRankTab] = useState<RankTab>("ap");
  const [leadCat, setLeadCat] = useState<LeadCat>("pts");
  const [leadScope, setLeadScope] = useState<"nat" | "conf">("nat");
  const [gameTab, setGameTab] = useState<GameTab>("boxes");
  const [posFilter, setPosFilter] = useState("All");
  const [roundFilter, setRoundFilter] = useState<"all" | 1 | 2>("all");
  const [q, setQ] = useState("");
  const [openBox, setOpenBox] = useState<string | null>(null);
  const [showHs, setShowHs] = useState(false);
  const [energy, setEnergy] = useState(85);
  const [toast, setToast] = useState("");
  const [deltaSkill, setDeltaSkill] = useState("");
  const [guide, setGuide] = useState(false);
  const [offTab, setOffTab] = useState<"nil" | "portal" | "draft">("nil");
  const [draftCard, setDraftCard] = useState(career.draftOutcome ?? null);
  const [nilNote, setNilNote] = useState("");
  const data = useMemo(() => phoneData(world, career.collegePlayerId ?? "pc-user"), [world, career.collegePlayerId]);
  const you = world.players.find((p) => p.id === (career.collegePlayerId ?? "pc-user"));
  const lastYou = useRef<Player | undefined>(you);
  if (you) lastYou.current = you;
  useEffect(() => {
    if (!you) return;
    const skillsDiffer = !career.skills || you.skills.shoot !== career.skills.shoot || you.skills.finish !== career.skills.finish || you.skills.defense !== career.skills.defense || you.skills.iq !== career.skills.iq;
    if (you.ovr !== career.ovr || skillsDiffer) onCareer?.({ ...career, ovr: you.ovr, skills: { ...you.skills } });
  }, [you?.ovr, you?.skills?.shoot, you?.skills?.finish, you?.skills?.defense, you?.skills?.iq]);
  const draftPlayer: Player = you ?? lastYou.current ?? ({ id: career.collegePlayerId ?? "pc-user", first: career.first, last: career.last, pos: career.pos, year: career.collegeYear ?? 4, teamId: world.playerTeamId, ovr: career.ovr, potential: Math.max(career.ovr + 12, 84), skills: { ...career.skills }, mpg: minUserMpg(career.ovr), morale: 72, seasonMinutes: 0, seasonGames: 0, careerMinutes: 0, careerGames: 0 } as Player);
  const rec = world.teams[world.playerTeamId];
  const games = yourGames(world);
  const mine = world.results.filter((r) => r.homeId === world.playerTeamId || r.awayId === world.playerTeamId);
  const next = games.find((g) => !g.resultId);
  const yearNum = you?.year ?? career.collegeYear ?? 1;
  const yearLabel = ["FR", "SO", "JR", "SR"][yearNum - 1] ?? "SR";
  const myKp = data.kp.find((r) => r.id === world.playerTeamId);
  const myNet = data.net.find((r) => r.id === world.playerTeamId);
  const myAp = data.ap.find((r) => r.id === world.playerTeamId);

  function train(skill: "shoot" | "finish" | "defense" | "iq") {
    if (!you) return;
    const skills = { ...you.skills, [skill]: Math.min(99, (you.skills[skill] ?? 50) + 1) };
    const ovr = Math.round((skills.shoot + skills.finish + skills.defense + skills.iq) / 4);
    onWorld({ ...world, players: world.players.map((p) => p.id === you.id ? { ...p, skills, ovr } : p) });
    onCareer?.({ ...career, ovr, skills });
  }

  function advanceYear(overrides?: Partial<PlayerCareerState>) {
    if ((career.collegeYear ?? 1) >= 4) return;
    const nextYear = Math.min(4, (career.collegeYear ?? 1) + 1);
    let nextWorld = lockSchedule(startNextSeason(goOffseason(world)));
    const id = career.collegePlayerId ?? "pc-user";
    nextWorld = { ...nextWorld, players: nextWorld.players.map((p) => p.id === id ? { ...p, year: nextYear, mpg: Math.max(p.mpg, minUserMpg(p.ovr)) } : p) };
    if (!nextWorld.players.some((p) => p.id === id) && you) {
      nextWorld = { ...nextWorld, players: [...nextWorld.players, { ...you, year: nextYear, mpg: Math.max(you.mpg, minUserMpg(you.ovr)) }] };
    }
    onWorld(nextWorld);
    const nextYou = nextWorld.players.find((p) => p.id === id) ?? you;
    onCareer?.({ ...career, ...overrides, collegeYear: nextYear, ovr: nextYou?.ovr ?? career.ovr, skills: nextYou ? { ...nextYou.skills } : career.skills });
  }

  return (
    <div style={{ minHeight: "100dvh", background: "#05080f", display: "flex", justifyContent: "center", padding: "1rem", color: "#f3f6fb", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "100%", maxWidth: 460, background: "#0b1220", border: "1px solid #1e3354", borderRadius: 32, overflow: "hidden", minHeight: 780, display: "flex", flexDirection: "column", boxShadow: "0 0 40px rgba(30,58,95,0.45)" }}>
        <header style={{ padding: "10px 14px", borderBottom: "1px solid #1e3354", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, background: "#0e1728" }}>
          <span>9:41</span>
          <span>{teamName(world.playerTeamId)} · {rec?.wins ?? 0}-{rec?.losses ?? 0}</span>
          <span>{yearLabel} · {you?.ovr ?? career.ovr} · ⚡ {energy}%</span>
        </header>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "6px 12px" }}>
          <button type="button" onClick={onReset} style={link}>Reset</button>
          <button type="button" onClick={onExit} style={link}>Exit</button>
        </div>
        <main style={{ flex: 1, overflow: "auto", padding: 14, background: "linear-gradient(160deg, #070d1b, #0e1e3a 55%, #091428)" }}>
          {app !== "home" && <button type="button" onClick={() => setApp("home")} style={link}>‹ Home</button>}
          {app === "home" && (
            <section>
              <div style={{ background: "rgba(17,27,46,0.82)", border: "1px solid #1e3354", borderRadius: 16, padding: 12, marginBottom: 14 }}>
                <strong>Team & Media</strong>
                <p style={{ margin: "6px 0 0", fontSize: 13 }}>{next ? `Next: ${teamName(next.homeId === world.playerTeamId ? next.awayId : next.homeId)}` : "No game scheduled"} · KP {myKp ? `#${myKp.rank}` : "—"} · kPOY #{data.kpoy.userRow?.rank ?? "—"} · Draft {data.draft.pick ? `#${data.draft.pick}` : data.draft.band}</p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                {([["gameday", "Game Day", "#1d4ed8"], ["gym", "Gym", "#047857"], ["games", "Games", "#4338ca"], ["rankings", "Rankings", "#b45309"], ["kpoy", "kPOY", "#7c3aed"], ["leaders", "Leaders", "#0e7490"], ["draft", "Draft", "#be123c"], ["settings", "Settings", "#334155"]] as [AppId, string, string][]).map(([id, label, color]) => (
                  <button key={id} type="button" onClick={() => setApp(id)} style={{ background: "none", border: 0, color: "#f3f6fb", cursor: "pointer" }}>
                    <span style={{ display: "grid", placeItems: "center", width: 58, height: 58, margin: "0 auto 6px", borderRadius: "50%", background: color, boxShadow: "0 4px 12px rgba(0,0,0,0.35)" }}><AppIcon id={id} /></span>
                    <span style={{ fontSize: 11 }}>{label}</span>
                  </button>
                ))}
                <button type="button" onClick={() => setGuide(true)} style={{ background: "none", border: 0, color: "#f3f6fb", cursor: "pointer" }}>
                  <span style={{ display: "grid", placeItems: "center", width: 58, height: 58, margin: "0 auto 6px", borderRadius: "50%", background: "#475569", boxShadow: "0 4px 12px rgba(0,0,0,0.35)" }}><AppIcon id="guide" /></span>
                  <span style={{ fontSize: 11 }}>Guide</span>
                </button>
              </div>
              <p style={{ textAlign: "center", marginTop: 16, color: "#f5c16c" }}>{career.first} {career.last} · {career.pos} · {you?.ovr ?? career.ovr} OVR · NIL ${career.nilAgreed ?? 0}K</p>
            </section>
          )}
          {app === "gym" && (
            <section>
              {toast && <p style={card}>{toast}</p>}
              <p style={{ color: deltaSkill ? "#34d399" : "#f3f6fb", transition: "color 250ms" }}>OVR {you?.ovr ?? career.ovr}</p>
              <p>Energy {energy}</p>
              {(["shoot", "finish", "defense", "iq"] as const).map((k) => (
                <div key={k} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{k} {you?.skills[k] ?? 0}/99 {deltaSkill === k && <span style={{ background: "#34d399", color: "#052e1a", borderRadius: 999, padding: "1px 6px", marginLeft: 6 }}>+1</span>}</span>
                    <button type="button" disabled={energy < 20 || (you?.skills[k] ?? 0) >= 99} onClick={() => { if (!you) return; const before = you.skills[k]; train(k); setEnergy((e) => e - 20); setDeltaSkill(k); setToast(`+1 ${k} (${before} → ${before + 1}) · OVR ${Math.round(((you.skills.shoot + you.skills.finish + you.skills.defense + you.skills.iq) + 1) / 4)}`); setTimeout(() => { setToast(""); setDeltaSkill(""); }, 2500); }} style={btn}>Train (-20 ⚡)</button>
                  </div>
                  <div style={{ height: 10, background: "#1e293b", borderRadius: 99 }}><div style={{ width: `${you?.skills[k] ?? 0}%`, height: "100%", background: "#34d399", borderRadius: 99, transition: "width 250ms ease" }} /></div>
                </div>
              ))}
            </section>
          )}
          {app === "settings" && <section><p>{career.first} {career.last} · {career.highSchool || "High school"}</p><button type="button" onClick={onReset} style={btn}>Reset Career</button><button type="button" onClick={onExit} style={btn}>Back to Title</button></section>}
          {app === "gameday" && (
            <section>
              <div style={card}>
                <h2 style={{ margin: "0 0 4px" }}>{career.first} {career.last}</h2>
                <p style={{ margin: 0, color: "#9aa7bd" }}>{career.pos} · {teamName(world.playerTeamId)} · NIL ${career.nilAgreed ?? 0}K</p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  <Chip>AP {myAp ? `#${myAp.rank}` : "NR"}</Chip>
                  <Chip>KP {myKp ? `#${myKp.rank}` : "—"}</Chip>
                  <Chip>kPOY #{data.kpoy.userRow?.rank ?? "—"}</Chip>
                  <Chip>Draft {data.draft.pick ? `#${data.draft.pick}` : data.draft.band}</Chip>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0" }}>
                <button type="button" onClick={() => setApp("gym")} style={btn}>Open Gym (Train)</button>
                <button type="button" onClick={() => { onWorld(simGame(world)); setEnergy((e) => Math.min(100, e + 35)); }} style={btn}>Sim Next Game</button>
                <button type="button" onClick={() => { onWorld(simWeek(world)); setEnergy((e) => Math.min(100, e + 35)); }} style={btn}>Sim Week</button>
              </div>
              {next && <div style={card}>Next: {next.homeId === world.playerTeamId ? "vs" : "@"} {teamName(next.homeId === world.playerTeamId ? next.awayId : next.homeId)}</div>}
              {mine.at(-1) && <div style={card}>Last: {mine.at(-1)!.homeScore}-{mine.at(-1)!.awayScore} vs {teamName(mine.at(-1)!.homeId === world.playerTeamId ? mine.at(-1)!.awayId : mine.at(-1)!.homeId)}</div>}
              {world.phase === "offseason" && (
                <div style={card}>
                  <strong>Offseason Decision</strong>
                  <p>{teamName(world.playerTeamId)} {rec?.wins ?? 0}-{rec?.losses ?? 0} · {you?.ovr ?? career.ovr} OVR</p>
                  {draftCard ? (
                    <div>
                      <h3>Draft Night & Career Legacy</h3>
                      <p>{draftCard.drafted ? `Round ${draftCard.round} · Pick #${draftCard.pick}` : "Undrafted Free Agent"}</p>
                      <p>{draftCard.proTeam} · {draftCard.contract}</p>
                      <p>{career.first} {career.last} · {teamName(world.playerTeamId)} · {yearLabel} · {you?.ovr ?? career.ovr} OVR · NIL ${career.totalNilEarned ?? career.nilAgreed ?? 0}K {career.stateChamp && "🏆 State Champion"}</p>
                      <button type="button" onClick={onReset} style={btn}>Start New Career</button>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "8px 0" }}>
                        {(career.collegeYear ?? 1) < 4 && <button type="button" onClick={() => setOffTab("nil")} style={btn}>Re-Negotiate NIL</button>}
                        {(career.collegeYear ?? 1) < 4 && <button type="button" onClick={() => setOffTab("portal")} style={btn}>Enter Portal</button>}
                        <button type="button" onClick={() => setOffTab("draft")} style={btn}>Declare for Draft</button>
                      </div>
                      {nilNote && <p>{nilNote}</p>}
                      {offTab === "nil" && you && (career.collegeYear ?? 1) < 4 && (
                        <div>
                          <p>Renewal offer: ${renewalOffer(career, world, you)}K</p>
                          <button type="button" onClick={() => { const base = renewalOffer(career, world, you); advanceYear({ nilAgreed: base, totalNilEarned: (career.totalNilEarned ?? 0) + base }); }} style={btn}>Accept & Return</button>
                          <button type="button" onClick={() => { const base = renewalOffer(career, world, you); const r = negotiateRenewal(base, 0.15, career.seed); setNilNote(r.note); if (r.accepted) advanceYear({ nilAgreed: r.finalNil, totalNilEarned: (career.totalNilEarned ?? 0) + r.finalNil }); }} style={btn}>Ask +15%</button>
                          <button type="button" onClick={() => { const base = renewalOffer(career, world, you); const r = negotiateRenewal(base, 0.3, career.seed); setNilNote(r.note); if (r.accepted) advanceYear({ nilAgreed: r.finalNil, totalNilEarned: (career.totalNilEarned ?? 0) + r.finalNil }); }} style={btn}>Ask +30%</button>
                        </div>
                      )}
                      {offTab === "portal" && you && (career.collegeYear ?? 1) < 4 && (
                        <div>
                          {portalOffers(career, world, you).map((o) => (
                            <div key={o.teamId} style={{ marginBottom: 8 }}>
                              <span>{o.name} · {o.role} · ${o.nil}K</span>
                              <button type="button" onClick={() => { const r = transferToSchool(career, world, o.teamId, o.nil); onCareer?.(r.career); onWorld(r.world); }} style={btn}>Commit & Transfer</button>
                            </div>
                          ))}
                        </div>
                      )}
                      {((career.collegeYear ?? 1) >= 4 || offTab === "draft") && (
                        <button type="button" onClick={() => { const outcome = declareForDraft(career, world, draftPlayer); setDraftCard(outcome); onCareer?.({ ...career, draftOutcome: outcome }); }} style={btn}>Declare for Pro Draft</button>
                      )}
                    </>
                  )}
                </div>
              )}
              <p style={{ color: "#9aa7bd", fontSize: 13 }}>Week {world.week} · {world.phase}</p>
            </section>
          )}
          {app === "games" && (
            <section>
              <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                {(["boxes", "schedule", "roster"] as GameTab[]).map((t) => <button key={t} type="button" onClick={() => setGameTab(t)} style={btn}>{t}</button>)}
                <button type="button" onClick={() => setShowHs((v) => !v)} style={btn}>{showHs ? "College" : "HS Log"}</button>
              </div>
              {showHs ? (
                <table style={table}><tbody>{career.games.map((g, i) => <tr key={i}><td>Wk {g.week}</td><td>{g.opp}</td><td>{g.won ? "W" : "L"} {g.teamPts}-{g.oppPts}</td><td>{g.pts} pts</td></tr>)}</tbody></table>
              ) : gameTab === "boxes" ? (
                <div>
                  {mine.map((r) => {
                    const home = r.homeId === world.playerTeamId;
                    const opp = teamName(home ? r.awayId : r.homeId);
                    const won = home ? r.homeScore > r.awayScore : r.awayScore > r.homeScore;
                    const line = (home ? r.recap?.homeLeaders : r.recap?.awayLeaders)?.find((l) => l.id === you?.id);
                    return (
                      <button key={r.id} type="button" onClick={() => setOpenBox(openBox === r.id ? null : r.id)} style={{ ...card, width: "100%", textAlign: "left", color: "#f3f6fb" }}>
                        <div>{won ? "W" : "L"} {home ? "vs" : "@"} {opp} · {r.homeScore}-{r.awayScore}</div>
                        {line && <div style={{ fontSize: 12, color: "#9aa7bd" }}>{line.min} MIN · {line.pts} PTS · {line.reb} REB · {line.ast} AST · {line.fgm}-{line.fga} FG</div>}
                        {openBox === r.id && (
                          <div style={{ marginTop: 8 }}>
                            <BoxTable title={teamName(r.homeId)} lines={r.recap?.homeLeaders ?? []} youId={you?.id} />
                            <BoxTable title={teamName(r.awayId)} lines={r.recap?.awayLeaders ?? []} youId={you?.id} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : gameTab === "schedule" ? (
                <table style={table}><tbody>{games.map((g) => {
                  const home = g.homeId === world.playerTeamId;
                  const result = world.results.find((r) => r.slotId === g.id);
                  return <tr key={g.id}><td>Wk {g.week}</td><td>{home ? "vs" : "@"} {teamName(home ? g.awayId : g.homeId)}</td><td>{result ? `${result.homeScore}-${result.awayScore}` : "Upcoming"}</td></tr>;
                })}</tbody></table>
              ) : (
                <table style={table}><tbody>{world.players.filter((p) => p.teamId === world.playerTeamId).sort((a, b) => b.mpg - a.mpg).map((p) => (
                  <tr key={p.id} style={p.id === you?.id ? hi : undefined}><td>{p.first} {p.last}{p.id === you?.id ? " YOU" : ""}</td><td>{p.pos}</td><td>Yr {p.year}</td><td>{p.ovr}</td><td>{p.mpg} mpg</td></tr>
                ))}</tbody></table>
              )}
            </section>
          )}
          {app === "rankings" && (
            <section>
              <div style={card}>Your school · AP {myAp ? `#${myAp.rank}` : "NR"} · NET {myNet ? `#${myNet.rank}` : "—"} · KP {myKp ? `#${myKp.rank}` : "—"}</div>
              <div style={{ display: "flex", gap: 6, margin: "8px 0" }}>{(["ap", "net", "kp"] as RankTab[]).map((t) => <button key={t} type="button" onClick={() => setRankTab(t)} style={btn}>{t.toUpperCase()}</button>)}</div>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search school" style={inp} />
              <table style={table}><tbody>
                {(rankTab === "ap" ? data.ap : rankTab === "net" ? data.net : data.kp).filter((r) => teamName(r.id).toLowerCase().includes(q.toLowerCase())).map((r) => (
                  <tr key={r.id} style={r.id === world.playerTeamId ? hi : undefined}>
                    <td>#{r.rank}</td><td>{teamName(r.id)}</td><td>{"wins" in r ? `${r.wins}-${r.losses}` : ""}</td>
                    {rankTab === "kp" && "adjEM" in r && <><td>{r.adjEM.toFixed(1)}</td><td>{r.adjO.toFixed(1)}</td><td>{r.adjD.toFixed(1)}</td><td>{r.adjT.toFixed(1)}</td></>}
                  </tr>
                ))}
              </tbody></table>
            </section>
          )}
          {app === "kpoy" && (
            <section>
              <div style={card}>Your kPOY: #{data.kpoy.userRow?.rank ?? "—"} · {data.kpoy.userRow?.rating}
                <button type="button" onClick={() => document.getElementById("kpoy-you")?.scrollIntoView({ behavior: "smooth", block: "center" })} style={btn}>Jump to Me</button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "8px 0" }}>{["All", "PG", "SG", "SF", "PF", "C"].map((p) => <button key={p} type="button" onClick={() => setPosFilter(p)} style={btn}>{p}</button>)}</div>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search player" style={inp} />
              <table style={table}><tbody>{data.kpoy.top.filter((r) => (posFilter === "All" || r.pos === posFilter) && r.name.toLowerCase().includes(q.toLowerCase())).map((r) => (
                <tr key={r.id} id={r.isUser ? "kpoy-you" : undefined} style={r.isUser ? hi : undefined}><td>#{r.rank}</td><td>{r.name}{r.isUser ? " YOU" : ""}</td><td>{r.school}</td><td>{r.pos}</td><td>{r.rating}</td><td>{r.ppg}</td></tr>
              ))}</tbody></table>
            </section>
          )}
          {app === "leaders" && (
            <section>
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                <button type="button" onClick={() => setLeadScope("nat")} style={btn}>National</button>
                <button type="button" onClick={() => setLeadScope("conf")} style={btn}>Conference</button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>{(["pts", "reb", "ast", "fg", "three"] as LeadCat[]).map((c) => <button key={c} type="button" onClick={() => setLeadCat(c)} style={btn}>{c}</button>)}</div>
              <table style={table}><tbody>{(leadScope === "nat" ? data.leaders : data.confLeaders)[leadCat].slice(0, 25).map((r: LeaderRow, i: number) => (
                <tr key={r.id} style={r.id === you?.id ? hi : undefined}><td>#{i + 1}</td><td>{r.name}{r.id === you?.id ? " YOU" : ""}</td><td>{TEAM_BY_ID[r.teamId]?.name ?? r.abbr}</td><td>{r.val}</td></tr>
              ))}</tbody></table>
            </section>
          )}
          {app === "draft" && (
            <section>
              <div style={card}>Your stock: {data.draft.pick ? `Pick #${data.draft.pick} · Round ${data.draft.round}` : data.draft.band}</div>
              <div style={{ display: "flex", gap: 6, margin: "8px 0" }}>
                <button type="button" onClick={() => setRoundFilter("all")} style={btn}>All</button>
                <button type="button" onClick={() => setRoundFilter(1)} style={btn}>Round 1</button>
                <button type="button" onClick={() => setRoundFilter(2)} style={btn}>Round 2</button>
              </div>
              <table style={table}><tbody>{data.draft.board.filter((p: { round: number }) => roundFilter === "all" || p.round === roundFilter).map((p: { playerId: string; pick: number; name: string; teamId: string; pos: string; ovr: number; round: number }) => (
                <tr key={p.playerId} style={p.playerId === you?.id ? hi : undefined}><td>#{p.pick}</td><td>{p.name}{p.playerId === you?.id ? " YOU" : ""}</td><td>{teamName(p.teamId)}</td><td>{p.pos}</td><td>{p.ovr}</td></tr>
              ))}</tbody></table>
            </section>
          )}
        </main>
        <nav style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", borderTop: "1px solid #1e3354", background: "#0e1728" }}>
          {([["home", "Home"], ["gameday", "Game"], ["gym", "Gym"], ["games", "Boxes"], ["rankings", "Ranks"], ["draft", "Draft"]] as [AppId, string][]).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setApp(id)} style={{ ...dock, background: app === id ? "#163252" : "transparent", color: app === id ? "#f5c16c" : "#f3f6fb" }}>{label}</button>
          ))}
        </nav>
      </div>
      {guide && <PlayerTutorialModal onClose={() => setGuide(false)} />}
    </div>
  );
}

function BoxTable({ title, lines, youId }: { title: string; lines: RecapPlayer[]; youId?: string }) {
  return (
    <div style={{ marginTop: 8 }}>
      <strong>{title}</strong>
      <table style={table}><tbody>{lines.map((l) => (
        <tr key={l.id} style={l.id === youId ? hi : undefined}><td>{l.name}{l.id === youId ? " YOU" : ""}</td><td>{l.min}</td><td>{l.pts}</td><td>{l.reb}</td><td>{l.ast}</td><td>{l.fgm}-{l.fga}</td></tr>
      ))}</tbody></table>
    </div>
  );
}
function AppIcon({ id }: { id: string }) {
  const common = { width: 24, height: 24, fill: "none", stroke: "#fff", strokeWidth: 1.8 };
  if (id === "gameday") return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" /></svg>;
  if (id === "gym") return <svg {...common}><path d="M6 9v6M18 9v6M4 12h16M8 7v10M16 7v10" /></svg>;
  if (id === "games") return <svg {...common}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M8 10h2v4H8zM14 10h2v4h-2z" /></svg>;
  if (id === "rankings") return <svg {...common}><path d="M8 20V10M12 20V6M16 20v-7" /></svg>;
  if (id === "kpoy") return <svg {...common}><path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 16l-4.9 2.2.9-5.5-4-3.9 5.5-.8z" /></svg>;
  if (id === "leaders") return <svg {...common}><path d="M4 16l5-5 3 3 8-8" /></svg>;
  if (id === "draft") return <svg {...common}><path d="M12 3l3 6h-6zM6 21h12M8 9v12M16 9v12" /></svg>;
  if (id === "settings") return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2" /></svg>;
  return <svg {...common}><path d="M6 4h12v16H6z" /><path d="M9 8h6M9 12h6" /></svg>;
}
function Chip({ children }: { children: React.ReactNode }) {
  return <span style={{ background: "#163252", border: "1px solid #f5c16c", borderRadius: 999, padding: "2px 8px", fontSize: 12 }}>{children}</span>;
}

const btn: React.CSSProperties = { background: "#163252", border: "1px solid #1e3354", color: "#f3f6fb", padding: "6px 10px", borderRadius: 8, cursor: "pointer" };
const dock: React.CSSProperties = { border: 0, padding: "12px 2px", fontSize: 11, cursor: "pointer" };
const link: React.CSSProperties = { background: "none", border: 0, color: "#8ab4f8" };
const inp: React.CSSProperties = { width: "100%", marginBottom: 8, background: "#111b2e", border: "1px solid #1e3354", color: "#f3f6fb", padding: 8, borderRadius: 6 };
const table: React.CSSProperties = { width: "100%", borderCollapse: "collapse", fontSize: 13 };
const card: React.CSSProperties = { background: "#111b2e", border: "1px solid #1e3354", borderRadius: 12, padding: 12, marginBottom: 10 };
const hi: React.CSSProperties = { background: "#163252", outline: "1px solid #f5c16c" };
