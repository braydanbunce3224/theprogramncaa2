import { useState } from "react";
import { useGame } from "@/game/store";
import { dailyTeam, todayLabel, loadDaily, saveDaily, shareText, type DailyResult } from "@/game/daily";
import { TEAM_BY_ID } from "@/game/teams";
import { bindTap } from "@/lib/tap";

const ROUNDS = ["Round of 64", "Round of 32", "Sweet 16", "Elite Eight", "Final Four", "National Champs"];

export function DailyView() {
  const { setView } = useGame();
  const team = dailyTeam();
  const existing = loadDaily();
  const [round, setRound] = useState(0);
  const [wins, setWins] = useState<boolean[]>([]);
  const [done, setDone] = useState<DailyResult | null>(existing);
  const [score, setScore] = useState("");

  const play = (win: boolean) => {
    const next = [...wins, win];
    setWins(next);
    if (!win || round === 5) {
      const grid = next.map((w, i) => (w ? (i === 5 ? "🏆" : "🏀") : "❌")).join("");
      const label = win ? "National Champs" : ROUNDS[round]!;
      const opp = `Opponent ${round + 1}`;
      const sc = win ? "Won the title" : `Lost in the ${label}`;
      setScore(sc);
      const result = saveDaily({
        date: new Date().toISOString().slice(0, 10),
        teamId: team.id,
        teamName: team.name,
        seed: team.seed,
        round: label,
        grid,
        score: sc,
      });
      setDone(result);
    } else {
      setRound(round + 1);
    }
  };

  const share = async () => {
    if (!done) return;
    const text = shareText(done);
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch {}
    }
    await navigator.clipboard.writeText(text);
  };

  if (done && existing) {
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
      <p className="text-muted">{ROUNDS[round]}</p>
      <div className="flex gap-2">
        <button type="button" className="min-h-12 flex-1 rounded-lg bg-win font-semibold" {...bindTap(() => play(true))}>Win</button>
        <button type="button" className="min-h-12 flex-1 rounded-lg bg-loss font-semibold" {...bindTap(() => play(false))}>Loss</button>
      </div>
      <p className="text-sm text-subtle">Same team and path for everyone today. One official attempt.</p>
      <button type="button" className="min-h-11 text-sm text-muted" {...bindTap(() => setView("title"))}>Back to title</button>
    </div>
  );
}
