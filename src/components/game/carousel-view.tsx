import { useGame } from "@/game/store";
import { TEAM_BY_ID } from "@/game/teams";
import { seasonSpan } from "@/game/calendar";
import { bindTap } from "@/lib/tap";

const KIND: Record<string, string> = {
  fired: "Fired",
  nba: "NBA",
  jumped: "Better job",
  promoted: "Assistant promoted",
};

export function CarouselView() {
  const { state, advanceCarousel, declineCarouselOffer, takeJob, skipCarousel } = useGame();
  if (!state?.carousel) return null;
  const session = state.carousel;
  const beat = session.beats[Math.min(session.index, session.beats.length - 1)];
  if (!beat || session.done) return null;

  const jobsOnly = session.beats.filter((b) => !b.recap && !b.quiet && !(b.yours && (b.decision === "fire" || b.decision === "offer")));
  const jobN = jobsOnly.length;
  const jobAt = jobsOnly.filter((b) => session.beats.indexOf(b) <= session.index).length;
  const choosing = Boolean(beat.yours && (beat.decision === "fire" || beat.decision === "offer"));
  const here = TEAM_BY_ID[state.playerTeamId];
  const jobs = (state.contractReview?.jobs ?? []).filter((j) => j.teamId !== state.playerTeamId && TEAM_BY_ID[j.teamId]);
  const moves = (state.coachMoves ?? []).filter((m) => m.season === state.season);
  const left = state.snake?.season === state.season;

  return (
    <div className="app-frame sel-show">
      <div className="sel-bar" />
      <div className="app-scroll sel-inner">
        <p className="sel-kicker">Coaching carousel · {seasonSpan(state.season)}</p>
        <div className="sel-progress" aria-hidden>
          <span style={{ width: `${Math.round((session.index / Math.max(1, session.beats.length - 1)) * 100)}%` }} />
        </div>
        {beat.recap ? (
          <>
            <p className="sel-kicker">Recap</p>
            <h1 className="sel-title">{left ? `You took ${state.snake?.to}` : state.contractReview?.decision === "fire" ? `You're out at ${here?.name ?? "your school"}` : `You stayed at ${here?.name ?? "your school"}`}</h1>
            <p className="sel-copy">{moves.length ? `${moves.length} job${moves.length === 1 ? "" : "s"} changed.` : "No other job changed."}</p>
            <ul className="mt-4 flex flex-col gap-3">
              {state.contractReview?.decision === "fire" && !moves.some((m) => m.teamId === state.playerTeamId) && (
                <li key="you-out">
                  <p className="font-semibold">{here?.name ?? "Your school"}</p>
                  <p className="text-sm text-muted">You're out. The job is open.</p>
                </li>
              )}
              {moves.map((m) => (
                <li key={`${m.teamId}-${m.inName}`}>
                  <p className="font-semibold">{m.school}</p>
                  <p className="text-sm text-muted">{m.note}</p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="sel-kicker">
              {beat.recap ? "Recap" : choosing ? "Your seat" : beat.quiet ? "Quiet week" : `${jobAt} of ${jobN}`}
              {!beat.quiet && !beat.recap && !choosing ? ` · ${KIND[beat.kind] ?? "Move"}` : ""}
            </p>
            <h1 className="sel-title">{choosing ? "Your call" : beat.school}</h1>
            <p className="sel-copy">{beat.note}</p>
            {choosing && (
              <div className="mt-4 flex flex-col gap-2">
                {jobs.map((j) => {
                  const t = TEAM_BY_ID[j.teamId];
                  if (!t) return null;
                  return (
                    <button key={j.teamId} type="button" className="sel-btn" {...bindTap(() => takeJob(j.teamId))}>
                      {t.name}
                      <span className="mt-1 block text-xs font-normal">
                        {t.mascot} · rating {t.prestige} · {j.contract.years} years
                      </span>
                    </button>
                  );
                })}
                {!jobs.length && <p className="sel-copy">{beat.decision === "fire" ? "No jobs called. Retire, or wait for the next opening." : "No jobs called. You can stay."}</p>}
              </div>
            )}
          </>
        )}
      </div>
      <div className="sel-actions">
        {choosing && beat.decision !== "fire" && (
          <button type="button" className="sel-btn" {...bindTap(declineCarouselOffer)}>
            Stay at {here?.name ?? "your school"}
          </button>
        )}
        {choosing && beat.decision === "fire" && (
          <p className="sel-copy">You're out. Take one of these jobs, or retire.</p>
        )}
        {!choosing && !beat.recap && (
          <button type="button" className="sel-btn" {...bindTap(skipCarousel)}>
            Skip to recap
          </button>
        )}
        {!choosing && (
          <button type="button" className="sel-btn" {...bindTap(advanceCarousel)}>
            {beat.recap ? "Back to the gym" : "Next opening"}
          </button>
        )}
      </div>
    </div>
  );
}
