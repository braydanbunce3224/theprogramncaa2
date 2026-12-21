import { useState } from "react";
import { useGame } from "@/game/store";
import { dailyTeam, todayLabel, todayKey, loadDaily, saveDaily, shareText, dailyBracket, roundResult, loadPicks, savePicks, PLANS, ROUNDS, type Plan, type DailyResult } from "@/game/daily";
import { bindTap } from "@/lib/tap";

export function DailyView() {
  const { setView } = useGame();
  const team = dailyTeam();
  const bracket = dailyBracket();
  const existing = loadDaily();
  const saved = loadPicks();
  const [picks, setPicks] = useState<Plan[]>(saved);
  const [done, setDone] = useState<DailyResult | null>(existing);
  const [last, setLast] = useState("");

  const round = picks.length;
  const opp = bracket[round];

  const choose = (plan: Plan) => {
    if (!opp || done) return;
    const res = roundResult(todayKey(), round, team.seed, opp.seed, plan, opp.counter);
    const next = [...picks, plan];
    setPicks(next);
    savePicks(next);
    setLast(`${res.win ? "W" : "L"} ${res.score}`);
    if (!res.win || round === 5) {
      const grid = next.map((_, i) => {
        const r = roundResult(todayKey(), i, team.seed, bracket[i]!.seed, next[i]!, bracket[i]!.counter);
        return r.win ? (i === 5 ? "🏆" : "🏀") : "❌";
      }).join("");
      const label = res.win ? "National Champs" : ROUNDS[round]!;
      const result = saveDaily({
        date: todayKey(),
        teamId: team.id,
        teamName: team.name,
        seed: team.seed,
        round: label,
        grid,
        score: `${res.win ? "Won" : "Lost"} ${res.score}`,
      });
      setDone(result);
    }
  };

  const share = async () => {
    if (!done) return;
    const text = shareText(done);
    if (navigator.share) { try { await navigator.share({ text }); return; } catch {} }
    await navigator.clipboard.writeText(text);
  };

  if (done) {
    return (
      <div className="flex flex-col gap-4 px-5 py-8">
        <p className="text-xs tracking-[0.18em] text-muted uppercase">Daily Challenge · {todayLabel()}</p>
        <h1 className="font-display text-3xl">#{done.seed} {done.teamName}</h1>
        <p className="text-lg">{done.round}</p>
        <p className="text-2xl">{done.grid}</p>
        <p className="text-sm text-muted">{done.score}</p>
        <p className="text-sm">Streak: {done.streak} · Best: {done.best}</p>
        <button type="button" className="min-h-12 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(share)}>Share result</button>
        <button type="button" className="min-h-12 rounded-lg bg-elevated" {...bindTap(() => setView("title"))}>Back</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-5 py-8">
      <p className="text-xs tracking-[0.18em] text-muted uppercase">Daily Challenge · {todayLabel()}</p>
      <h1 className="font-display text-3xl">#{team.seed} {team.name}</h1>
      <p className="text-muted">{ROUNDS[round]} · vs #{opp?.seed} {opp?.name}</p>
      <p className="text-sm italic text-subtle">{opp?.line}</p>
      {last && <p className="text-sm text-win">{last}</p>}
      <div className="flex flex-col gap-2">
        {PLANS.map((p) => (
          <button key={p.id} type="button" className="min-h-12 rounded-lg bg-elevated text-left px-3" {...bindTap(() => choose(p.id))}>
            <span className="font-semibold">{p.label}</span>
            <span className="ml-2 text-xs text-muted">{p.hint}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-subtle">Same bracket for everyone today. One official attempt.</p>
      <button type="button" className="min-h-11 text-sm text-muted" {...bindTap(() => setView("title"))}>Back to title</button>
    </div>
  );
}
