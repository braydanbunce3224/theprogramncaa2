import { useState } from "react";
import { useGame } from "@/game/store";
import { TeamLogo } from "@/components/game/team-logo";
import { tutorialDone } from "@/game/persist";
import { useEffect } from "react";
import { carouselWaiting } from "@/game/carousel";
import { TEAM_BY_ID, teamOf } from "@/game/teams";
import { identityName, nextYourGame, recruitingProgress, draftWaiting, portalOpen, portalOf, campWaiting, campOf, yourAwards, goatLine, gameOfDay, awardRace, settingsOf, seriesVs, runLabel, staffTease, facilityTease, liveScout, resumeOf, practiceOf, injuredOf, teamLoad, coachRecord } from "@/game/engine";
import { teamChemistry } from "@/game/chemistry";
import { contractLine, contractProgress } from "@/game/contract";
import { complianceLabel, complianceNote } from "@/game/compliance";
import { tapeLine, teamTape } from "@/game/analytics";
import { hangLine, boardLine } from "@/game/market";
import { COACH_AXES } from "@/game/develop";
import { bindTap } from "@/lib/tap";
import { InstallNudge } from "@/components/game/install-nudge";
import { CBI, NCAA, NIT, gameKindShort, phaseLabel, outletLabel, siteWord } from "@/game/brand";
import { leagueName } from "@/game/align";
import { burnerTease } from "@/game/burner";
import { podcastTease } from "@/game/podcast";
import { gymTease } from "@/game/gym";
import { rivalryTease } from "@/game/rivalry";
import { downloadText, seasonReport } from "@/game/sheet";
import { siteRecordLine } from "@/game/present";
import { netHoldLine, netReleased, weekDateLabel, seasonSpan } from "@/game/calendar";
import { marchCall, autoBidLabel } from "@/game/ranks";
import { myEvent } from "@/game/selection";
import { makeExpectations } from "@/game/card";
import type { GameState } from "@/game/types";

export function Hub() {
  const { state, simWeek, simGame, simSeason, stopSeason, seasonRun, playGame, setView, nextSeason, spendSkill, setAssisted, openContract, openRecap, showTutorial, simToEvent } = useGame();
  const [askTutorial, setAskTutorial] = useState(false);
  useEffect(() => {
    if (state && !tutorialDone()) setAskTutorial(true);
  }, [state]);
  const [cardOn, setCardOn] = useState(false);
  const [confirmSim, setConfirmSim] = useState(false);
  if (!state) return null;
  const t = state.teams[state.playerTeamId];
  const school = teamOf(state.playerTeamId);
  const ev = myEvent(state);
  const toEvent = ev === "nit" || ev === "crown"
    ? { label: ev === "nit" ? "Sim to the NIT" : "Sim to the CBI", go: () => simToEvent(ev) }
    : null;
  if (!t) {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-3xl">Missing team</h1>
        <p className="text-sm text-muted">This save has no gym. Load another save or start a new job.</p>
      </div>
    );
  }
  const next = nextYourGame(state);
  const opp = next ? teamOf(next.homeId === state.playerTeamId ? next.awayId : next.homeId) : null;
  const tipThisWeek = Boolean(next && next.week === state.week);
  const off = state.phase === "offseason";
  const carouselOpen = carouselWaiting(state);
  const stayWaiting = draftWaiting(state);
  const campOpen = campWaiting(state);
  const boardWaiting = Boolean(
    off && state.contractReview && !state.contractReview.resolved && (state.contractReview.decision === "fire" || state.contractReview.decision === "extend"),
  );
  const rec = coachRecord(state);
  const showSims = !off && state.phase !== "preseason";
  const nextStep = seasonRun?.active
    ? { label: "Stop sim", go: stopSeason }
    : off
      ? carouselOpen
        ? { label: "Coaching carousel", go: () => setView("carousel") }
        : stayWaiting
          ? { label: "Players leaving", go: () => setView("draft") }
          : campOpen
            ? { label: "Training camp", go: () => setView("camp") }
            : boardWaiting
              ? { label: "The AD's waiting", go: openContract }
              : { label: "Go to next season", go: nextSeason }
      : state.phase === "preseason"
        ? { label: "Customize schedule", go: () => setView("schedule") }
        : state.phase === "selection" && !state.selection?.revealed
          ? { label: "Watch Selection Sunday", go: () => setView("selection") }
          : tipThisWeek && opp
            ? { label: `Play ${opp.name}`, go: playGame }
            : state.phase === "regular"
              ? { label: "Sim to Selection Sunday", go: simSeason }
        : state.phase === "selection" && state.selection?.revealed && teamIsOut(state)
          ? { label: "Sim to the offseason", go: () => setConfirmSim(true) }
          : state.phase === "selection" && state.selection?.revealed && toEvent ? toEvent
          : state.phase === "selection" && state.selection?.revealed
            ? { label: "Start NCAA Tournament", go: simWeek }
            : (state.phase === "ncaa" || state.phase === "nit" || state.phase === "crown") && teamIsOut(state)
              ? { label: "Sim to the offseason", go: () => setConfirmSim(true) }
            : toEvent && (state.phase === "ncaa" || (state.phase === "nit" && ev === "crown")) ? toEvent
            : state.phase === "ncaa"
              ? nextYourGame(state) ? { label: "Sim game", go: simGame } : { label: "Sim NCAA round", go: simWeek }
            : state.phase === "nit"
              ? nextYourGame(state) ? { label: "Sim game", go: simGame } : { label: "Sim NIT round", go: simWeek }
            : state.phase === "crown"
              ? { label: "Sim CBI round", go: simWeek }
            : nextYourGame(state) ? { label: "Sim game", go: simGame } : { label: "Sim week", go: simWeek };

  return (
    <div className="flex flex-col gap-4">
      <div className="gym-page">
      <div className="gym-main">
      <div className="scoreboard">
        <p className="scoreboard-kicker">
          {identityName(state.identity)} · {headerPhase(state)}
          {state.phase === "regular" ? ` · ${weekDateLabel(state.season, state.week)}` : ` · ${seasonSpan(state.season)}`}
        </p>
        <h1 className="scoreboard-name">{school.name}</h1>
        <div className="scoreboard-leds">
          <div className="led">
            <span>Job</span>
            <b>{rec.jobW}-{rec.jobL}</b>
          </div>
          <div className="led">
            <span>Career</span>
            <b>{rec.careerW}-{rec.careerL}</b>
          </div>
          <div className="led">
            <span>Conf</span>
            <b>{t.confW}-{t.confL}</b>
          </div>
        </div>
        <p className="scoreboard-next">
          {leagueName(t.conference, state.season)} · rating {t.prestige}
          {state.identity.almaMaterId && state.identity.almaMaterId !== state.playerTeamId
            ? ` · alma mater ${TEAM_BY_ID[state.identity.almaMaterId]?.name}`
            : ""}
        </p>
        <p className="scoreboard-next">
          {siteRecordLine(state)}
          {state.history.titles ? ` · ${state.history.titles} national title${state.history.titles === 1 ? "" : "s"}` : ""}
          {state.history.finalFour ? ` · ${state.history.finalFour} F4` : ""}
          {" · "}
          {(() => {
            const n = state.contract?.yearOnJob ?? 1;
            return n === 1 ? "Year 1" : `Year ${n}`;
          })()}
        </p>
      </div>

      <div className="mood-row">
        <Stat label="AD" value={state.adHeat} />
        <Stat label="Fans" value={state.fanMood} />
        <Stat label="Donors" value={state.donorMood} />
      </div>

      {askTutorial && (
        <div className="rounded-xl border border-border bg-elevated p-4">
          <p className="font-display text-2xl">New to Dribble?</p>
          <p className="mt-1 text-sm text-muted">A short tutorial covers the gym, the season, and recruiting.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="min-h-12 flex-1 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => { setAskTutorial(false); showTutorial(); })}>Yes</button>
            <button type="button" className="min-h-12 flex-1 rounded-lg bg-elevated font-semibold" {...bindTap(() => { setAskTutorial(false); useGame.getState().skipTutorial(); })}>Skip</button>
          </div>
        </div>
      )}
      {next && opp && (
        <div className="tip-card">
          <p className="tip-kicker">Next tip</p>
          <div className="mt-2 flex items-center gap-3">
            <TeamLogo teamId={opp.id} size={56} />
            <p className="font-display text-3xl leading-none">{opp.name}</p>
          </div>
          <p className="mt-1 text-sm text-muted">
            {next.homeId === state.playerTeamId ? `vs ${opp.abbr}` : `at ${opp.abbr}`} · Week {next.week} · {gameKindShort(next.kind)}
          </p>
          {(() => {
            const vs = seriesVs(state, state.playerTeamId, opp.id);
            if (!vs) return null;
            const streak = vs.streak === 0 ? "" : vs.streak > 1 ? ` · ${vs.streak} in a row` : vs.streak < -1 ? ` · ${Math.abs(vs.streak)} losses` : "";
            return (
              <p className="mt-1 text-xs text-muted">
                Series {vs.aWins}-{vs.bWins}
                {vs.last ? ` · last ${vs.last}` : ""}
                {streak}
              </p>
            );
          })()}
        </div>
      )}

      <div className="gym-actions">
        {!(confirmSim && nextStep.label === "Sim to the offseason") && (
        <button
          type="button"
          className="next-btn span-2 min-h-14 rounded-lg bg-accent font-semibold text-accent-fg"
          {...bindTap(nextStep.go)}
          disabled={Boolean(seasonRun?.active) && nextStep.label !== "Stop sim"}
        >
          {nextStep.label}
        </button>
        )}
        {nextStep.label.startsWith("Play ") && (
          <p className="span-2 text-sm text-muted">Live play-by-play. Sim game and Sim season skip it.</p>
        )}
        {showSims && confirmSim && (
          <p className="span-2 text-sm text-muted">
            {nextStep.label === "Sim to the offseason"
              ? "Sim the postseason into the offseason? You can stop it."
              : "Sim the rest of the year? It stops on Selection Sunday so you can watch the show."}
          </p>
        )}
        {showSims && confirmSim && state.phase !== "regular" && (
          <>
            <button type="button" className="span-2 min-h-12 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => { setConfirmSim(false); simSeason(); })}>
              Sim to the offseason
            </button>
            <button type="button" className="span-2 min-h-12 rounded-lg bg-elevated font-semibold" {...bindTap(() => setConfirmSim(false))}>
              Stop
            </button>
          </>
        )}
        {showSims && state.phase === "regular" && (
          <>
            <button type="button" className="min-h-12 rounded-lg bg-elevated font-semibold" {...bindTap(nextYourGame(state) ? simGame : simWeek)} disabled={seasonRun?.active}>
              {nextYourGame(state) ? "Sim game" : "Sim week"}
            </button>
            {confirmSim ? (
              <button type="button" className="min-h-12 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => { setConfirmSim(false); simSeason(); })}>
                {nextStep.label === "Sim to the offseason" ? "Sim to the offseason" : "Sim the year"}
              </button>
            ) : (
              <button type="button" className="min-h-12 rounded-lg bg-elevated font-semibold" {...bindTap(() => setConfirmSim(true))} disabled={seasonRun?.active}>
                Sim season
              </button>
            )}
            {confirmSim && (
              <button type="button" className="span-2 min-h-12 rounded-lg bg-elevated font-semibold" {...bindTap(() => setConfirmSim(false))}>
                Cancel
              </button>
            )}
          </>
        )}
      </div>

      {seasonRun && (
        <div className="rounded-xl border border-border bg-elevated p-4">
          <p className="text-xs tracking-[0.16em] text-muted uppercase">{seasonRun.active ? "Simulating the year" : "Season sim"}</p>
          <p className="font-display mt-1 text-2xl">
            {headerPhase(state)}
            {state.phase === "regular" ? ` · ${weekDateLabel(state.season, state.week)}` : ` · ${seasonSpan(state.season)}`} · {t.wins}-{t.losses}
          </p>
          {seasonRun.active && (
            <button type="button" className="mt-3 min-h-12 rounded-lg bg-accent px-4 font-semibold text-accent-fg" {...bindTap(stopSeason)}>
              Stop sim
            </button>
          )}
          {seasonRun.lines.length > 0 && (
            <ul className="mt-3">
              {seasonRun.lines.map((line) => (
                <li key={line.id} className="border-t border-border first:border-t-0">
                  <button
                    type="button"
                    className={`min-h-11 w-full text-left text-sm ${line.win ? "text-win" : "text-loss"}`}
                    {...bindTap(() => {
                      if (seasonRun.active) stopSeason();
                      openRecap(line.id, "hub");
                    })}
                  >
                    {line.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <button type="button" className="min-h-12 rounded-lg bg-elevated font-semibold" {...bindTap(() => setCardOn((v) => !v))}>
        Coach profile
      </button>
      {cardOn && <SeasonCard />}

      {state.phase === "selection" && state.selection && !state.selection.revealed && (
        <div className="tip-card">
          <p className="tip-kicker">Selection Day</p>
          <p className="font-display mt-1 text-2xl">The field is in.</p>
          <button type="button" className="mt-3 min-h-11 rounded-lg bg-accent px-3 font-semibold text-accent-fg" {...bindTap(() => setView("selection"))}>
            Watch Selection Day
          </button>
        </div>
      )}
      {state.phase === "selection" && state.selection?.revealed && (
        <div className="tip-card">
          <p className="tip-kicker">Selection Day</p>
          <p className="font-display mt-1 text-2xl">
            {marchCall(state)}
          </p>
          <button type="button" className="mt-3 min-h-11 text-sm font-semibold underline" {...bindTap(() => setView("bracketology"))}>
            {teamIsOut(state) ? "See the field" : "Open bracketology"}
          </button>
        </div>
      )}
      {(state.phase === "ncaa" || state.phase === "nit" || state.phase === "crown" || (state.phase === "conference" && !state.selection?.confLine)) && (
        <p className="text-sm text-muted">
          {state.phase === "conference" ? "Conference tournament." : state.phase === "ncaa" ? `${NCAA}.` : state.phase === "nit" ? `${NIT}.` : `${CBI}.`}
        </p>
      )}
      {state.selection?.confLine && state.phase !== "regular" && state.phase !== "preseason" && (
        <p className="rounded-xl bg-elevated px-4 py-3 text-sm font-semibold">{state.selection.confLine}</p>
      )}

      {off && <LastRunBanner />}

      {off && state.offseasonReport && (
        <div className="rounded-xl bg-elevated p-4 panel">
          <p className="text-xs tracking-widest text-muted uppercase">Development report</p>
          <p className="font-display mt-1 text-2xl">{seasonSpan(state.season)} film</p>
          <ul className="mt-3 space-y-1 text-sm">
            {state.offseasonReport.grew.length === 0 && <li className="text-muted">No big jumps this summer.</li>}
            {state.offseasonReport.grew.map((g) => (
              <li key={g.id}>
                {g.name}{" "}
                <span className={g.after > g.before ? "text-win" : "text-loss"}>
                  {g.before} → {g.after}
                </span>
              </li>
            ))}
          </ul>
          {state.offseasonReport.graduated.length > 0 && (
            <p className="mt-3 text-xs text-muted">Out: {state.offseasonReport.graduated.map((g) => g.name).join(", ")}</p>
          )}
          {campOpen && (
            <button type="button" className="mt-3 min-h-11 w-full rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => setView("camp"))}>
              Open camp · {campOf(state).points} pts
            </button>
          )}
        </div>
      )}

      </div>
      <div className="gym-side">
      <div className="desk-grid">
        <p className="desk-section">The program</p>
        <WatchList />
        <ChemistryStrip />
        <ResumeStrip />
        <ProgramStrip />
        <ScoutStrip />
        <ContractStrip />
        <GotdStrip />
        <PotwStrip />
        <CardStrip />
        <AwardsStrip />
        <ComplianceStrip />
        <AnalyticsStrip />
        <MarketStrip />
        <PlacesStrip />
        <RecordsStrip />
      </div>

      <details
        className="wire-fold"
        ref={(node) => {
          if (!node || node.dataset.wired) return;
          node.dataset.wired = "1";
          node.open = state.history.log.length > 0;
        }}
      >
        <summary>News · stories, podcasts, the Burner</summary>
        <div className="desk-grid">
          <NewsStrip />
          <PodcastStrip />
          {state.playerTeamId === "kentucky" && <MerchStrip />}
          <BurnerStrip />
        </div>
      </details>
      </div>
      <div className="gym-extra">
      {!off && <RecruitingCard />}
      <PortalStrip />

      {!off && (
        <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl bg-elevated px-3 py-3 panel">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-current"
            checked={Boolean(state.cpuRecruit)}
            onChange={(e) => setAssisted(e.target.checked)}
          />
          <span>
            <span className="block font-semibold">Assisted recruiting</span>
          </span>
        </label>
      )}
      {off && portalOpen(state) && (
        <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl bg-elevated px-3 py-3 panel">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-current"
            checked={Boolean(state.cpuRecruit)}
            onChange={(e) => setAssisted(e.target.checked)}
          />
          <span>
            <span className="block font-semibold">Assisted portal</span>
          </span>
        </label>
      )}

      <div className="rounded-xl bg-elevated p-4 panel">
        <p className="text-xs tracking-widest text-muted uppercase">Coach skills · {state.skillPoints ?? 0} pts</p>
        <div className="mt-3 flex flex-col gap-2">
          {COACH_AXES.map((a) => {
            const v = state.coachSkills?.[a.id] ?? 48;
            return (
              <button
                key={a.id}
                type="button"
                disabled={!state.skillPoints}
                {...bindTap(() => spendSkill(a.id))}
                className="rounded-lg bg-bg px-3 py-2 text-left disabled:opacity-60"
              >
                <span className="flex justify-between text-sm font-semibold">
                  <span>{a.label}</span>
                  <span className="tabular-nums">{v}</span>
                </span>
                <span className="interest-bar mt-1 block">
                  <span style={{ width: `${v}%` }} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      </div>
      </div>

      <NilStrip />

      {state.history.log.length > 0 && (
        <div className="rounded-xl bg-elevated p-4 panel">
          <p className="text-xs tracking-widest text-muted uppercase">Banner room</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {state.history.log.slice().reverse().slice(0, 12).map((y) => (
              <li key={y.season} className="flex flex-wrap justify-between gap-2">
                <span className="font-semibold">{seasonSpan(y.season)}</span>
                <span className="tabular-nums text-muted">
                  {y.wins}-{y.losses}
                  {y.confTitle ? " · conference" : ""}
                  {y.run ? ` · ${runLabel(y.run)}` : y.ncaaBid ? ` · ${NCAA}` : ""}
                  {y.title && y.run !== "title" ? " · title" : ""}
                </span>
              </li>
            ))}
          </ul>
          <button type="button" className="mt-3 min-h-11 text-sm font-semibold text-accent" {...bindTap(() => setView("hof"))}>
            Hall of Fame
          </button>
        </div>
      )}

      {state.retired && (
        <div className="rounded-xl bg-elevated p-4 panel">
          <p className="text-xs tracking-widest text-muted uppercase">Retired</p>
          <p className="font-display mt-1 text-2xl">{goatLine(state)}</p>
        </div>
      )}
      <InstallNudge />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const bar = value >= 75 ? "#34d399" : value >= 50 ? "#f5c451" : "#f87171";
  return (
    <div className="mood-cell" style={{ "--bar": bar, "--bar-w": `${value}%` } as React.CSSProperties}>
      <p>{label}</p>
      <p style={{ fontFamily: "var(--font-hud)", fontVariantNumeric: "tabular-nums" }}>{value}</p>
    </div>
  );
}

function teamIsOut(state: GameState) {
  const sel = state.selection;
  if (!sel?.revealed) return false;
  const id = state.playerTeamId;
  const lost = state.results.some((r) => {
    if (r.homeId !== id && r.awayId !== id) return false;
    const slot = state.schedule.find((g) => g.id === r.slotId);
    if (!slot || (slot.kind !== "ncaa" && slot.kind !== "nit" && slot.kind !== "crown")) return false;
    const youScore = r.homeId === id ? r.homeScore : r.awayScore;
    const oppScore = r.homeId === id ? r.awayScore : r.homeScore;
    return youScore < oppScore;
  });
  if (lost) return true;
  if (sel.ncaa?.some((b) => b.teamId === id)) return false;
  if (sel.nit?.includes(id)) return false;
  if ((sel.crown ?? []).includes(id)) return false;
  return true;
}

function WatchList() {
  const { state, setView } = useGame();
  if (!state) return null;
  const pre = state.watch ?? [];
  const raceOn = state.phase !== "preseason" && state.phase !== "offseason";
  const race = raceOn ? awardRace(state, 3) : [];
  if (!pre.length && !race.length) return null;
  const lead = race[0];
  const yours = pre.find((w) => w.yours) ?? pre[0];
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("awards"))}>
      <p className="desk-kicker">Watch list</p>
      {lead ? (
        <>
          <p className="desk-head">{lead.name}</p>
          <p className="desk-note">
            {lead.ppg.toFixed(1)} PPG{lead.games > 0 ? "" : " · projection"}
            {lead.yours ? " · yours" : ` · ${TEAM_BY_ID[lead.teamId]?.abbr ?? ""}`}
          </p>
        </>
      ) : yours ? (
        <>
          <p className="desk-head">{yours.name}</p>
          <p className="desk-note">
            {yours.yours ? "Yours · " : ""}
            {pre.length} players on the preseason watch list
          </p>
        </>
      ) : null}
      {lead && pre.length > 0 && (
        <p className="desk-note">
          {pre.length} players on the preseason watch list
          {yours?.yours ? ` · ${yours.name} is on it` : ""}
        </p>
      )}
    </button>
  );
}

function LastRunBanner() {
  const { state } = useGame();
  if (!state) return null;
  const last = state.history.log[state.history.log.length - 1];
  if (!last?.run || last.season !== state.season) return null;
  const label = runLabel(last.run);
  if (!label) return null;
  return (
    <div className="tip-card">
      <p className="tip-kicker">{last.run === "title" ? "Champions" : "March"}</p>
      <p className="font-display mt-1 text-3xl">{label}</p>
      <p className="mt-1 text-sm text-muted">
        {last.wins}-{last.losses}
        {last.confTitle ? " · conference title" : ""}
        {last.poy ? ` · ${last.poy} POY` : ""}
      </p>
    </div>
  );
}

function RecruitingCard() {
  const { state, setView } = useGame();
  if (!state) return null;
  const p = recruitingProgress(state);
  const pct = (n: number) => `${(n / p.spots) * 100}%`;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("recruiting"))}
    >
      <p className="desk-kicker">Class</p>
      <p className="desk-head">
        {p.signed} signed · {p.open} open
      </p>
      <div className="class-fill mt-2" aria-hidden>
        {p.returning > 0 && <i className="ret" style={{ width: pct(p.returning) }} />}
        {p.signed > 0 && <i className="sig" style={{ width: pct(p.signed) }} />}
        {p.paper > 0 && <i className="pap" style={{ width: pct(p.paper) }} />}
      </div>
      <p className="desk-note">
        {p.close} close · {p.leaning} leaning · {p.left} scholarship{p.left === 1 ? "" : "s"} left
      </p>
    </button>
  );
}

function PortalStrip() {
  const { state, setView } = useGame();
  if (!state || !portalOpen(state)) return null;
  const p = portalOf(state);
  const live = p.transfers.filter((t) => !t.committedTo);
  const yours = live.filter((t) => t.fromId === state.playerTeamId).length;
  const signed = p.transfers.filter((t) => t.committedTo === state.playerTeamId).length;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("recruiting"))}
    >
      <p className="desk-kicker">{p.window === "winter" ? "Winter portal" : "Spring portal"}</p>
      <p className="desk-head">
        {live.length} names · {p.hours}h
      </p>
      <p className="desk-note">
        {yours ? `${yours} of yours in the portal. ` : "None of yours entered. "}
        {signed ? `${signed} signed here.` : "Uses its own hours."}
      </p>
    </button>
  );
}

function ChemistryStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const c = teamChemistry(state, state.playerTeamId);
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("roster"))}
    >
      <p className="desk-kicker">Chemistry</p>
      <p className="desk-head">
        {c.score} · {c.label}
      </p>
      <p className="desk-note">{c.note}</p>
    </button>
  );
}

function ResumeStrip() {
  const { state, openRanks } = useGame();
  if (!state || state.phase === "preseason") return null;
  const r = resumeOf(state);
  const locked = Boolean(state.selection?.ncaa?.length);
  const inCbi = state.phase === "crown" || (state.selection?.crown ?? []).includes(state.playerTeamId);
  const over = state.phase === "offseason";
  const bid = autoBidLabel(state, r.path);
  const tag = over
    ? "Season over"
    : inCbi
      ? "CBI"
      : locked
        ? marchCall(state)
        : r.path === "auto"
          ? bid
          : r.path === "at-large"
            ? `In as a ${r.seed}`
            : r.path === "bubble"
              ? "On the bubble"
              : r.path === "nit"
                ? "NIT"
                : "Outside the field";
  return (
    <button type="button" className="desk-tile" {...bindTap(() => openRanks("bubble"))}>
      <p className="desk-kicker">Résumé</p>
      <p className="desk-head">{tag}</p>
      <p className="desk-note">
        {netReleased(state) ? `NET ${r.net}` : "NET not out"} · KP {r.kenpom}
        {netReleased(state) ? ` · Q1 ${r.q1}` : ""}
        {netReleased(state) && r.quadNext ? ` · next Q${r.quadNext}` : ""} · {netReleased(state) ? r.need : netHoldLine(state.season)}
      </p>
    </button>
  );
}

function ProgramStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const staff = staffTease(state);
  const fac = facilityTease(state);
  const plan = practiceOf(state);
  const hurt = injuredOf(state);
  const load = teamLoad(state);
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("program"))}>
      <p className="desk-kicker">Program</p>
      <p className="desk-head">{staff.head}</p>
      <p className="desk-note">
        {fac.note} · {plan}
        {hurt.length ? ` · ${hurt.length} injured` : ""}
        {load.tired ? ` · ${load.tired} tired` : ""}
      </p>
    </button>
  );
}

function ScoutStrip() {
  const { state, setView, scoutOpp } = useGame();
  if (!state || state.phase === "preseason" || state.phase === "offseason") return null;
  const card = liveScout(state);
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => (card ? setView("analytics") : scoutOpp()))}
    >
      <p className="desk-kicker">Scout</p>
      <p className="desk-head">{card ? card.identity : "Scout opponent"}</p>
      <p className="desk-note">{card ? card.keys[0] : "Use a recruiting hour to scout the next opponent."}</p>
    </button>
  );
}

function ContractStrip() {
  const { state, openContract } = useGame();
  if (!state?.contract) return null;
  const review = state.contractReview;
  const live = contractProgress(state);
  const open = live.filter((r) => !r.met).length;
  const title = review && !review.resolved
    ? review.decision === "fire"
      ? "You're out"
      : review.decision === "extend"
      ? "They want you back"
        : "The AD called"
    : Math.max(1, state.contract.remaining) <= 1 ? "Final year" : `${Math.max(1, state.contract.remaining)} yr left`;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(openContract)}
    >
      <p className="desk-kicker">Contract</p>
      <p className="desk-head">{title}</p>
      <p className="desk-note">
        {review && !review.resolved
          ? review.letter
          : live.map((r) => r.kind === "wins" || r.kind === "confWins" ? `${r.actual}/${r.target} ${r.kind === "wins" ? "wins" : "conf"}` : r.label).join(" · ") || contractLine(state.contract)}
      </p>
    </button>
  );
}

function CardStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const card = state.reportCard;
  const exp = state.expectations;
  if (card) {
    return (
      <button type="button" className="desk-tile" {...bindTap(() => setView("contract"))}>
        <p className="desk-kicker">Season review</p>
        <p className="desk-head">{card.overall} · {seasonSpan(card.season)}</p>
        <p className="desk-note">{card.letter}</p>
      </button>
    );
  }
  if (!exp) return null;
  const need = state.contract?.clauses.find((c) => c.kind === "wins")?.target;
  const live = makeExpectations(state);
  return (
    <div className="desk-tile">
      <p className="desk-kicker">Expectations</p>
      <p className="desk-head">{live.wins} projected{need != null ? ` · ${need} required` : ""}</p>
      <p className="desk-note">
        {live.note}
        {need != null ? ` The contract asks for ${need}.` : ""}
      </p>
    </div>
  );
}

function AwardsStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const mine = yourAwards(state);
  const last = (state.awards ?? []).filter((a) => a.kind === "poy").slice(-1)[0];
  if (!mine.length && !last) return null;
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("awards"))}>
      <p className="desk-kicker">Awards</p>
      <p className="desk-head">{mine.length ? `${mine.length} honor${mine.length === 1 ? "" : "s"}` : last ? last.name : "Lists"}</p>
      <p className="desk-note">{mine[0] ? `${mine[0].name} · ${mine[0].kind}` : last ? `National player of the year · ${seasonSpan(last.season)}` : "No awards yet."}</p>
    </button>
  );
}

function ComplianceStrip() {
  const { state, setView } = useGame();
  if (!state?.compliance || state.eraDecade === 1960) return null;
  const c = state.compliance;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("compliance"))}
    >
      <p className="desk-kicker">Compliance</p>
      <p className="desk-head">
        APR {c.apr} · {complianceLabel(c)}
      </p>
      <p className="desk-note">{complianceNote(state)}</p>
    </button>
  );
}

function AnalyticsStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const tape = teamTape(state, state.playerTeamId);
  if (!tape.games) return null;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("analytics"))}
    >
      <p className="desk-kicker">Stats</p>
      <p className="desk-head">
        {tape.kp ? `${tape.kp.adjEM >= 0 ? "+" : ""}${tape.kp.adjEM.toFixed(1)} AdjEM` : "Advanced"}
      </p>
      <p className="desk-note">{tapeLine(tape)}</p>
    </button>
  );
}

function headerPhase(state: { phase: string; week: number; playerTeamId: string; selection?: { nit?: string[]; crown?: string[] } | null }): string {
  const inIt = (list?: string[]) => (list ?? []).includes(state.playerTeamId);
  if (state.phase === "crown" && !inIt(state.selection?.crown)) return "Postseason";
  if (state.phase === "nit" && !inIt(state.selection?.nit)) return "Postseason";
  return phaseLabel(state.phase, state.week);
}

function MarketStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  if (state.eraDecade != null && state.eraDecade < 1980) return null;
  const next = nextYourGame(state);
  const line = next ? hangLine(state, next) : null;
  const home = line ? TEAM_BY_ID[line.homeId] : null;
  const away = line ? TEAM_BY_ID[line.awayId] : null;
  const fav = line && home && away ? boardLine(line, home.abbr, away.abbr) : null;
  if (!fav) return null;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("market"))}
    >
      <p className="desk-kicker">Betting odds</p>
      <p className="desk-head">
        {fav ?? "Lines"}
      </p>
      <p className="desk-note">{line ? `O/U ${line.total} · ${Math.round(line.pHome * 100)}% home` : "Spread, moneyline, total"}</p>
    </button>
  );
}

function NewsStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const a = state.news[0];
  if (!a) return null;
  return (
    <button
      type="button"
      className="desk-tile"
      {...bindTap(() => setView("news"))}
    >
      <p className="desk-kicker">{a?.kicker === "Takes" ? "Takes" : "News"}</p>
      <p className="desk-head">{a?.headline ?? "No stories yet"}</p>
      <p className="desk-note">{a ? `${outletLabel(a.outlet)} · ${a.kicker}` : "Nothing new."}</p>
    </button>
  );
}

function PodcastStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const tease = podcastTease(state);
  if (tease.note.startsWith("No episode")) return null;
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("podcasts"))}>
      <p className="desk-kicker">Podcasts</p>
      <p className="desk-head">{tease.head}</p>
      <p className="desk-note">{tease.note}</p>
    </button>
  );
}

function MerchStrip() {
  const { setView } = useGame();
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("merch"))}>
      <p className="desk-kicker">The Catican</p>
      <p className="desk-head">Merch</p>
      <p className="desk-note">Tees, a hoodie, and a mug.</p>
    </button>
  );
}

function PlacesStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const tease = gymTease(state);
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("places"))}>
      <p className="desk-kicker">Toughest places</p>
      <p className="desk-head">{tease.head}</p>
      <p className="desk-note">{tease.note}</p>
    </button>
  );
}

function RecordsStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const tease = rivalryTease(state);
  const rivals = state.schedule.filter((g) => g.resultId && (g.homeId === state.playerTeamId || g.awayId === state.playerTeamId));
  const h2h = rivals.length ? `${rivals.filter((g) => { const r = state.results.find((x) => x.id === g.resultId); return r && ((r.homeId === state.playerTeamId && r.homeScore > r.awayScore) || (r.awayId === state.playerTeamId && r.awayScore > r.homeScore)); }).length}-${rivals.length - rivals.filter((g) => { const r = state.results.find((x) => x.id === g.resultId); return r && ((r.homeId === state.playerTeamId && r.homeScore > r.awayScore) || (r.awayId === state.playerTeamId && r.awayScore > r.homeScore)); }).length}` : tease.note;
  const line = h2h;
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("records"))}>
      <p className="desk-kicker">Record book</p>
      <p className="desk-head">{tease.head}</p>
      <p className="desk-note">{line}</p>
    </button>
  );
}

function BurnerStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const tease = burnerTease(state);
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("burner"))}>
      <p className="desk-kicker">The Burner</p>
      <p className="desk-head">{tease.head}</p>
      <p className="desk-note">{tease.note}</p>
    </button>
  );
}

function NilStrip() {
  const { state, answerNil, setView } = useGame();
  if (!state || !settingsOf(state).nilOn) return null;
  const open = (state.nilAsks ?? []).filter((a) => !a.resolved);
  const donor = (state.donors ?? [])[0];
  if (!open.length && !donor) return null;
  return (
    <div className="rounded-xl bg-elevated p-4 panel">
      <p className="desk-kicker">NIL</p>
      <p className="font-display mt-1 text-2xl">Pool {state.nilCap}</p>
      {donor && (
        <p className="mt-1 text-xs text-muted">
          {donor.name} moved {donor.gift >= 0 ? "+" : ""}
          {donor.gift}. Cap sits at {state.nilCap}.
        </p>
      )}
      {open.map((a) => (
        <div key={a.playerId} className="mt-3">
          <p className="text-sm font-semibold">
            {a.name} wants {a.ask}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="min-h-11 rounded-lg bg-accent text-sm font-semibold text-accent-fg" {...bindTap(() => answerNil(a.playerId, true))}>
              Pay it
            </button>
            <button type="button" className="min-h-11 rounded-lg bg-bg text-sm font-semibold" {...bindTap(() => answerNil(a.playerId, false))}>
              Pass
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="mt-3 min-h-11 text-sm font-semibold text-accent" {...bindTap(() => setView("settings"))}>
        NIL settings
      </button>
    </div>
  );
}

function GotdStrip() {
  const { state, setView } = useGame();
  if (!state || state.phase === "preseason" || state.phase === "offseason") return null;
  const g = gameOfDay(state);
  if (!g) return null;
  const home = TEAM_BY_ID[g.homeId];
  const away = TEAM_BY_ID[g.awayId];
  const res = state.results.find((r) => r.slotId === g.id);
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("news"))}>
      <p className="desk-kicker">Game of the week</p>
      <p className="desk-head">
        {away?.abbr ?? "AWAY"} at {home?.abbr ?? "HOME"}
      </p>
      <p className="desk-note">
        {res ? `${res.awayScore}–${res.homeScore} final` : `Week ${g.week} · national TV`}
      </p>
    </button>
  );
}

function PotwStrip() {
  const { state, setView } = useGame();
  if (!state) return null;
  const p = (state.potw ?? []).find((row) => row.season === state.season);
  return (
    <button type="button" className="desk-tile" {...bindTap(() => setView("awards"))}>
      <p className="desk-kicker">Player of the week</p>
      {p ? (
        <>
          <p className="desk-head">{p.name}</p>
          <p className="desk-note">
            {p.line}
            {p.yours ? " · yours" : ` · ${TEAM_BY_ID[p.teamId]?.abbr ?? ""}`}
          </p>
        </>
      ) : (
        <>
          <p className="desk-head">No pick yet</p>
          <p className="desk-note">{(state.teams[state.playerTeamId]?.wins ?? 0) + (state.teams[state.playerTeamId]?.losses ?? 0) === 0 ? "Week 1 has not been played." : "The weekly pick lands after the games."}</p>
        </>
      )}
    </button>
  );
}

function SeasonCard() {
  const { state } = useGame();
  const [note, setNote] = useState("");
  if (!state) return null;
  const md = seasonReport(state);
  return (
    <div className="rounded-xl border border-border bg-elevated p-4">
      <p className="text-xs tracking-[0.18em] text-muted uppercase">Coach profile</p>
      <pre className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{md}</pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="min-h-11 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-fg"
          {...bindTap(() => {
            void navigator.clipboard?.writeText(md).then(() => setNote("Copied. Paste it anywhere.")).catch(() => setNote(md));
          })}
        >
          Copy
        </button>
        <button
          type="button"
          className="min-h-11 rounded-lg bg-bg px-3 text-sm font-semibold"
          {...bindTap(() => downloadText(`dribble-${state.season}-resume.md`, md, "text/markdown"))}
        >
          Download
        </button>
      </div>
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
    </div>
  );
}

