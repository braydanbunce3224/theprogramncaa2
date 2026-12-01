import { useState } from "react";
import { useGame } from "@/game/store";
import { TEAM_BY_ID } from "@/game/teams";
import { bindTap } from "@/lib/tap";
import { seasonSpan } from "@/game/calendar";

export function HistoryView() {
  const { state, setView } = useGame();
  const [tab, setTab] = useState<"coach" | "program" | "leaders" | "champs">("coach");
  const [q, setQ] = useState("");

  if (!state) return null;
  const log = state.history?.log ?? [];
  const you = state.playerTeamId;
  const school = TEAM_BY_ID[you];

  const filtered = log.filter((s) => !q || String(s.season).includes(q) || (s as any).coach?.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="px-4 py-6 text-fg">
      <div className="mx-auto max-w-lg">
        <button type="button" className="min-h-11 text-xs tracking-[0.18em] text-muted uppercase" {...bindTap(() => setView("hub"))}>
          Back
        </button>
        <h1 className="font-display mt-1 text-4xl">History</h1>

        <div className="mt-4 flex gap-2 overflow-x-auto">
          {(["coach", "program", "leaders", "champs"] as const).map((t) => (
            <button key={t} type="button" className={`min-h-11 rounded-lg px-3 text-sm ${tab === t ? "bg-accent text-accent-fg" : "bg-elevated"}`} {...bindTap(() => setTab(t))}>
              {t === "coach" ? "Coach" : t === "program" ? "Program" : t === "leaders" ? "Leaders" : "Champions"}
            </button>
          ))}
        </div>

        {tab === "coach" && (
          <div className="mt-4">
            <p className="text-sm text-muted">{`${state.identity?.first ?? ""} ${state.identity?.last ?? ""}`.trim() || "Coach"} · {log.length} seasons</p>
            <ul className="mt-3 flex flex-col gap-2">
              {log.map((s) => (
                <li key={s.season} className="rounded-lg border border-border bg-elevated p-3 text-sm">
                  {seasonSpan(s.season)} · {s.wins}-{s.losses} · {(s as any).postseason ?? "—"}
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "program" && (
          <div className="mt-4">
            <p className="text-sm text-muted">{school?.name ?? you}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {log.map((s) => (
                <li key={s.season} className="rounded-lg border border-border bg-elevated p-3 text-sm">
                  {seasonSpan(s.season)} · {s.wins}-{s.losses} · {(s as any).coach ?? "—"} · {(s as any).postseason ?? "—"}
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "leaders" && (
          <div className="mt-4 text-sm text-muted">
            All-time leaders are tracked in the record book. Open Records from the menu for per-school and national lists.
          </div>
        )}

        {tab === "champs" && (
          <div className="mt-4">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search year or coach" className="min-h-12 w-full rounded-lg border border-border bg-elevated px-3" />
            <ul className="mt-3 flex flex-col gap-2">
              {filtered.filter((s) => (s as any).postseason === "national" || (s as any).title).map((s) => (
                <li key={s.season} className="rounded-lg border border-border bg-elevated p-3 text-sm">
                  {seasonSpan(s.season)} · {school?.name} · {(s as any).coach ?? ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
