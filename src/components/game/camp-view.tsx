import { useState } from "react";
import { useGame } from "@/game/store";
import { FOCUS_OPTS, campOf, classLabel } from "@/game/engine";
import { draftWaiting } from "@/game/college";
import { seasonSpan } from "@/game/calendar";
import { bindTap } from "@/lib/tap";

export function CampView() {
  const { state, setView, setFocus, spendCampPt, lockCampNow, redshirt } = useGame();
  const [confirmLock, setConfirmLock] = useState(false);
  if (!state) return null;
  if (draftWaiting(state)) {
    return (
      <div className="flex flex-col gap-4">
        <button type="button" className="settings-back" {...bindTap(() => setView("hub"))}>← Gym</button>
        <p className="font-display text-3xl">Stay or go first</p>
        <p className="text-sm text-muted">Camp opens after the draft decisions. An underclassman is still deciding.</p>
        <button type="button" className="min-h-12 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => setView("draft"))}>Open stay or go</button>
      </div>
    );
  }
  const camp = campOf(state);
  const roster = state.players.filter((p) => p.teamId === state.playerTeamId).sort((a, b) => (b.potential - b.ovr) - (a.potential - a.ovr) || b.ovr - a.ovr);
  const locked = camp.locked;

  return (
    <div className="flex flex-col gap-4">
      <button type="button" className="settings-back" {...bindTap(() => setView("hub"))}>
        ← Gym
      </button>
      <div>
        <p className="text-xs tracking-[0.18em] text-muted uppercase">{seasonSpan(state.season)} · training camp</p>
        <h1 className="font-display mt-1 text-3xl">Camp</h1>
        <p className="mt-1 text-sm text-muted">
          {locked
            ? "Camp's over. Redshirt if you're sitting somebody."
            : `${camp.points} point${camp.points === 1 ? "" : "s"} left. Pick a skill to work on, then spend. Three max on one guy.`}
        </p>
      </div>
      {!locked && (
        confirmLock && camp.points > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-loss">{camp.points} point{camp.points === 1 ? "" : "s"} unspent. They will not be spent.</p>
            <button type="button" className="min-h-12 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(lockCampNow)}>
              Lock and leave them
            </button>
            <button type="button" className="min-h-11 text-sm font-semibold" {...bindTap(() => setConfirmLock(false))}>
              Keep spending
            </button>
          </div>
        ) : (
          <button type="button" className="min-h-12 rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => camp.points > 0 ? setConfirmLock(true) : lockCampNow())}>
            Lock camp
          </button>
        )
      )}
      {locked && camp.jumps.length > 0 && (
        <div className="rounded-xl border border-border bg-elevated p-4">
          <p className="text-xs tracking-[0.18em] text-muted uppercase">Improvement</p>
          <ul className="mt-2 space-y-1 text-sm">
            {camp.jumps.slice(0, 8).map((j) => (
              <li key={j.id} className="flex justify-between gap-2">
                <span>{j.name}{j.skill === "natural" ? " · natural" : ""}</span>
                <span className={j.after > j.before ? "text-win" : "text-loss"}>
                  {j.before} → {j.after}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {roster.map((p) => {
          const spent = camp.spent[p.id] ?? 0;
          const focus = camp.focuses[p.id] ?? p.focus ?? "balanced";
          return (
            <li key={p.id} className="rounded-xl border border-border bg-elevated p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-semibold">
                  {p.first} {p.last}{" "}
                  <span className="text-xs font-normal text-muted">
                    {classLabel(p)} · {p.ovr} now · ceiling {p.potential}{camp.spent[p.id] ? ` · +${camp.spent[p.id]} expected` : ""}
                  </span>
                </p>
                <p className="text-xs tabular-nums text-muted">{locked ? `${spent} spent` : `${spent}/3`}</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {FOCUS_OPTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    disabled={locked}
                    className={`min-h-10 rounded-lg px-2 text-xs font-semibold ${focus === f.id ? "bg-accent text-accent-fg" : "bg-bg"}`}
                    {...bindTap(() => setFocus(p.id, f.id))}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {!locked && (
                <div className="mt-2 flex items-center gap-2">
                  <button type="button" className="min-h-11 min-w-11 rounded-lg bg-bg font-semibold" {...bindTap(() => spendCampPt(p.id, -1))}>−</button>
                  <span className="text-sm">{spent} pts</span>
                  <button type="button" className="min-h-11 min-w-11 rounded-lg bg-bg font-semibold" {...bindTap(() => spendCampPt(p.id, 1))}>+</button>
                </div>
              )}
              {locked && (p.year < 4 && !p.usedRedshirt) && (
                <button
                  type="button"
                  className="mt-2 min-h-11 w-full rounded-lg bg-bg text-sm font-semibold"
                  {...bindTap(() => redshirt(p.id, !p.redshirt))}
                >
                  {p.redshirt ? "End redshirt" : "Redshirt after camp"}
                </button>
              )}
              {p.growth && p.growth.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  History: {p.growth.slice(-4).map((g, i, arr) => {
                    const prev = i > 0 ? arr[i - 1].ovr : g.ovr - (g.jump || 0);
                    const gain = g.ovr - prev;
                    return `${seasonSpan(g.season)} ${g.ovr}${gain !== 0 ? `(${gain > 0 ? "+" : ""}${gain})` : ""}`;
                  }).join(" · ")}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
