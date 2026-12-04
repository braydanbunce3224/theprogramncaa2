import { useState } from "react";
import { useGame } from "@/game/store";
import { SKILL_LABEL, minutePlan } from "@/game/develop";
import { teamChemistry } from "@/game/chemistry";
import { classLabel, canRedshirt, playedThisSeason, isOut, FOCUS_OPTS, PROMISE_OPTS, livePromises, traitOf, isStarter, captainOf, fatigueOf } from "@/game/engine";
import { seasonSpan } from "@/game/calendar";
import { bindTap } from "@/lib/tap";
import { OVR_LEGEND, ovrMark, scoutConfidence } from "@/components/game/rating";
import type { GameState, Player } from "@/game/types";

function sharedLast(p: { id: string; first: string; last: string }, roster: { id: string; last: string }[]) {
  const clash = roster.some((o) => o.id !== p.id && o.last === p.last);
  return clash ? `${p.first.slice(0, 1)}. ${p.last}` : p.last;
}

function qty(n: number, one: string) {
  return `${n} ${n === 1 ? one : `${one}s`}`;
}

function OvrBadge({
  p,
  className,
}: {
  p: { ovr: number; year?: number; seasonGames?: number; careerGames?: number; portalFrom?: string | null; teamId?: string };
  className: string;
}) {
  const read = ovrMark(p.ovr, 99);
  return (
    <span className={`${className} ${read.tone}`} title={read.title} aria-label={read.title}>
      {read.text}
    </span>
  );
}

export function RosterView() {
  const { state, pep, bumpMinutes, setMinutes, setRotation, bumpUsage, redshirt, setFocus, promise, hold, openPlayer } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  if (!state) return null;
  const roster = state.players.filter((p) => p.teamId === state.playerTeamId).sort((a, b) => b.ovr - a.ovr);
  const chem = teamChemistry(state, state.playerTeamId);
  const cap = captainOf(state);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-3xl">Roster</h1>
        <p className="mt-1 text-sm text-muted">
          Set the minutes below. A game is 200 minutes to hand out.
        </p>
        <p className="ovr-legend">{OVR_LEGEND}</p>
      </div>
      <div className="minutes-phone">
        <MinutesBoard roster={roster} setMinutes={setMinutes} onAuto={() => setRotation(minutePlan(roster, state.depth?.starters))} />
      </div>
      <div className="roster-desk rounded-xl bg-elevated p-4 panel">
        <MinutesDesk roster={roster} onAuto={() => setRotation(minutePlan(roster, state.depth?.starters))} />
        <RosterTable roster={roster} state={state} setMinutes={setMinutes} openPlayer={openPlayer} />
      </div>
      {roster.length === 0 && (
        <p className="text-sm text-muted">No players on this file. Load another save or start a new job.</p>
      )}
      <div className="rounded-xl bg-elevated p-4 panel">
        <p className="text-xs tracking-[0.18em] text-muted uppercase">Chemistry</p>
        <p className="font-display mt-1 text-2xl">
          {chem.score} · {chem.label}
        </p>
        <p className="mt-1 text-xs text-muted">{chem.note}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Pillar label="Roles" value={chem.roles} />
          <Pillar label="Continuity" value={chem.continuity} />
          <Pillar label="Locker room" value={chem.locker} />
          <Pillar label="Trust" value={chem.trust} />
        </div>
        {chem.voice && (
          <p className="mt-3 text-xs text-muted">
            Voice: {chem.voice.first} {chem.voice.last}
            {chem.hog ? ` · hog: ${chem.hog.first}` : ""}
          </p>
        )}
      </div>
      <ul className="jersey-list roster-cards">
        {roster.map((p) => {
          const room = p.potential - p.ovr;
          const on = open === p.id;
          const isVoice = chem.voice?.id === p.id;
          const out = isOut(p);
          const usage = p.usage != null && p.usage > 0 ? p.usage : null;
          const live = livePromises(state, p.id);
          const trait = traitOf(p);
          const starter = isStarter(state, p.id);
          const fat = fatigueOf(state, p.id);
          const tags = [
            cap?.id === p.id ? "Captain" : isVoice ? "Leader" : "",
            starter ? "Starter" : "",
            trait ?? "",
          ].filter(Boolean);
          const read = ovrMark(p.ovr, scoutConfidence({ ...p, teamId: state.playerTeamId }, state.playerTeamId));
          const aria = [`${p.first} ${p.last}`, ...tags, read.title].join(", ");
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-label={aria}
                {...bindTap(() => setOpen(on ? null : p.id))}
                className={`jersey-card ${on ? "is-open" : ""}`}
              >
                <span className="jersey-num">{p.pos}</span>
                <span className="jersey-body">
                  <span className="jersey-name">{sharedLast(p, roster).toUpperCase()}</span>
                  {tags.length > 0 && (
                    <span className="jersey-tags">
                      {tags.map((tag) => (
                        <span key={tag} className="jersey-tag">{tag}</span>
                      ))}
                    </span>
                  )}
                  <span className="jersey-meta">
                    {p.first} · {classLabel(p)}{p.height ? ` · ${p.height}` : ""}{p.country && p.country !== "US" ? ` · ${p.country}` : ""}{p.freakTag && p.freakTag !== trait ? ` · ${p.freakTag}` : ""}
                    {out ? " · out" : ` · ${p.mpg} min/g`}
                    {p.stats && p.stats.g > 0 ? ` · ${(p.stats.pts / p.stats.g).toFixed(1)} ppg` : ""}
                    {usage != null ? ` · ${usage} usage` : ""}
                    {p.injury && p.injury.weeksLeft > 0 ? ` · ${p.injury.part}` : ""}
                    {fat > 60 ? " · tired" : ""}
                  </span>
                </span>
                <span className="jersey-min" aria-label={out || p.redshirt ? "Not playing" : qty(p.mpg, "minute")}>
                  <b>{out || p.redshirt ? "—" : p.mpg}</b>
                  <span>min</span>
                </span>
                <OvrBadge p={p} className="jersey-ovr" />
              </button>
              {on && (
                <div className="mt-2 rounded-xl bg-surface p-4 panel">
                  <p className="text-xs text-muted">
                    <span className={`min-ovr ${read.tone}`} title={read.title}>{read.text}</span> overall · {p.potential} potential{room > 0 ? ` · +${room} upside` : " · at his ceiling"} · morale {p.morale}
                    {p.focus && p.focus !== "balanced" ? ` · ${p.focus}` : ""}
                    {" · "}{p.seasonMinutes} min this year
                    {p.path === "juco" ? " · JUCO" : ""}
                    {p.injury && p.injury.weeksLeft > 0 ? ` · ${p.injury.part} (${p.injury.weeksLeft} week${p.injury.weeksLeft === 1 ? "" : "s"})` : ""}
                  </p>
                  {p.growth && p.growth.length > 0 && (
                    <p className="mt-1 text-xs text-muted">
                      Growth: {p.growth.slice(-3).map((g) => g.note || `${seasonSpan(g.season)} ${g.ovr}`).join(" · ")}
                    </p>
                  )}
                  <div className="mt-3 flex flex-col gap-2">
                    {SKILL_LABEL.map((s) => {
                      const v = p.skills?.[s.id] ?? p.ovr;
                      return (
                        <div key={s.id}>
                          <div className="flex justify-between text-xs tracking-wide text-muted uppercase">
                            <span>{s.label}</span>
                            <span className="tabular-nums text-fg">{v}</span>
                          </div>
                          <div className="interest-bar mt-1">
                            <span style={{ width: `${v}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-4 text-xs tracking-[0.16em] text-muted uppercase">Skill work</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {FOCUS_OPTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`min-h-10 rounded-lg px-2 text-xs font-semibold ${(p.focus ?? "balanced") === f.id ? "bg-accent text-accent-fg" : "bg-bg"}`}
                        {...bindTap(() => setFocus(p.id, f.id))}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    <span className="text-xs text-muted">Minutes</span>
                    <button type="button" className="min-h-11 min-w-11 rounded-lg bg-bg font-semibold" {...bindTap(() => bumpMinutes(p.id, -2))}>−</button>
                    <span className="tabular-nums font-semibold">{p.mpg}</span>
                    <button type="button" className="min-h-11 min-w-11 rounded-lg bg-bg font-semibold" {...bindTap(() => bumpMinutes(p.id, 2))}>+</button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-muted">Usage</span>
                    <button type="button" className="min-h-11 min-w-11 rounded-lg bg-bg font-semibold" {...bindTap(() => bumpUsage(p.id, -2))}>−</button>
                    <span className="tabular-nums font-semibold">{usage}</span>
                    <button type="button" className="min-h-11 min-w-11 rounded-lg bg-bg font-semibold" {...bindTap(() => bumpUsage(p.id, 2))}>+</button>
                  </div>
                  {(canRedshirt(state, p) || p.redshirt) && (
                    <button
                      type="button"
                      className="mt-3 min-h-12 w-full rounded-lg bg-elevated font-semibold"
                      {...bindTap(() => redshirt(p.id, !p.redshirt))}
                    >
                      {p.redshirt ? "End redshirt" : "Redshirt"}
                    </button>
                  )}
                  {!p.redshirt && !canRedshirt(state, p) && playedThisSeason(state, p) && state.phase !== "offseason" && (
                    <p className="mt-3 text-xs text-muted">Played this season — redshirt is closed.</p>
                  )}
                  <button type="button" className="mt-3 min-h-12 w-full rounded-lg bg-accent font-semibold text-accent-fg" {...bindTap(() => pep(p.id))}>
                    Check in
                  </button>
                  <button type="button" className="mt-2 min-h-12 w-full rounded-lg bg-elevated font-semibold" {...bindTap(() => openPlayer(p.id))}>
                    Full page
                  </button>
                  <button type="button" className="mt-2 min-h-12 w-full rounded-lg bg-elevated font-semibold" {...bindTap(() => hold(p.id))}>
                    Hold him to the film
                  </button>
                  <p className="mt-3 text-xs tracking-[0.16em] text-muted uppercase">Promises</p>
                  {live.length > 0 && (
                    <p className="mt-1 text-xs text-muted">{live.map((x) => x.text).join(" ")}</p>
                  )}
                  <div className="mt-2 flex flex-col gap-1">
                    {PROMISE_OPTS.filter((o) => !o.needNil || state.nilCap > 0).map((o) => (
                      <button
                        key={o.kind}
                        type="button"
                        className="min-h-11 w-full rounded-lg bg-bg text-sm font-semibold"
                        {...bindTap(() => promise(p.id, o.kind))}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MinutesBoard({
  roster,
  setMinutes,
  onAuto,
}: {
  roster: Player[];
  setMinutes: (id: string, mpg: number) => void;
  onAuto: () => void;
}) {
  const playing = roster.filter((p) => !p.redshirt && !(p.injury && p.injury.weeksLeft > 0));
  const sitting = roster.filter((p) => p.redshirt || (p.injury && p.injury.weeksLeft > 0));
  const used = playing.reduce((n, p) => n + p.mpg, 0);
  const left = 200 - used;
  const note = left === 0
    ? "The night adds up. Five players, 40 minutes."
    : left > 0
      ? `${qty(left, "minute")} still open.`
      : `Rotation is ${qty(Math.abs(left), "minute")} over the 200-minute game limit.`;
  const ordered = [...playing].sort((a, b) => b.mpg - a.mpg || a.last.localeCompare(b.last));
  return (
    <div className="rounded-xl bg-elevated p-4 panel">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.18em] text-muted uppercase">Minutes</p>
          <p className="font-display mt-1 text-2xl tabular-nums">{used}<span className="text-muted">/200</span></p>
        </div>
        <button type="button" className="min-h-11 shrink-0 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-fg" {...bindTap(onAuto)}>
          Auto rotation
        </button>
      </div>
      <p className={`mt-1 text-xs ${left < 0 ? "text-loss" : "text-muted"}`}>{note}</p>
      <div className="min-stack mt-3" aria-hidden>
        {ordered.map((p) => (
          <i key={p.id} style={{ width: `${Math.max(0, (p.mpg / Math.max(used, 200)) * 100)}%` }} />
        ))}
      </div>
      <ul className="mt-2">
        {ordered.map((p) => (
          <li key={p.id} className="min-row">
            <span className="min-name">{sharedLast(p, roster)}</span>
            <span className="min-pos">{p.pos}</span>
            <OvrBadge p={p} className="min-ovr" />
            <button type="button" className="min-step" aria-label={`Fewer minutes for ${p.first} ${p.last}`} {...bindTap(() => setMinutes(p.id, p.mpg - 1))}>−</button>
            <span className="min-num">{p.mpg}</span>
            <button type="button" className="min-step" aria-label={`More minutes for ${p.first} ${p.last}`} {...bindTap(() => setMinutes(p.id, p.mpg + 1))}>+</button>
            <input
              type="range"
              min={0}
              max={38}
              step={1}
              value={p.mpg}
              aria-label={`${p.first} ${p.last} minutes`}
              onChange={(e) => setMinutes(p.id, Number(e.target.value))}
            />
          </li>
        ))}
        {sitting.map((p) => (
          <li key={p.id} className="min-row is-out">
            <span className="min-name">{sharedLast(p, roster)}</span>
            <span className="min-pos">{p.redshirt ? "RS" : "Out"}</span>
            <OvrBadge p={p} className="min-ovr" />
            <span className="min-num">—</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MinutesDesk({ roster, onAuto }: { roster: Player[]; onAuto: () => void }) {
  const playing = roster.filter((p) => !p.redshirt && !(p.injury && p.injury.weeksLeft > 0));
  const used = playing.reduce((n, p) => n + p.mpg, 0);
  const left = 200 - used;
  const note = left === 0
    ? "The night adds up. Five players, 40 minutes."
    : left > 0
      ? `${qty(left, "minute")} still open.`
      : `Rotation is ${qty(Math.abs(left), "minute")} over the 200-minute game limit.`;
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <p className={`font-display text-2xl tabular-nums ${left < 0 ? "text-loss" : ""}`}>Minutes {used}/200</p>
        <p className={`mt-1 text-xs ${left < 0 ? "text-loss" : "text-muted"}`}>{note}</p>
      </div>
      <button type="button" className="min-h-11 shrink-0 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-fg" {...bindTap(onAuto)}>
        Auto rotation
      </button>
    </div>
  );
}

type SortKey = "name" | "pos" | "ovr" | "min" | "ppg" | "status";

function playerStatus(p: Player, starter: boolean) {
  if (p.injury && p.injury.weeksLeft > 0) return "Out";
  if (p.redshirt) return "Redshirt";
  if (starter) return "Starter";
  return "Bench";
}

function RosterTable({
  roster,
  state,
  setMinutes,
  openPlayer,
}: {
  roster: Player[];
  state: GameState;
  setMinutes: (id: string, mpg: number) => void;
  openPlayer: (id: string) => void;
}) {
  const [sort, setSort] = useState<SortKey>("ovr");
  const [dir, setDir] = useState<1 | -1>(-1);
  function tapSort(key: SortKey) {
    if (sort === key) setDir((d) => (d === 1 ? -1 : 1));
    else {
      setSort(key);
      setDir(key === "name" || key === "pos" || key === "status" ? 1 : -1);
    }
  }
  const rows = [...roster].sort((a, b) => {
    const ppg = (p: Player) => (p.stats && p.stats.g > 0 ? p.stats.pts / p.stats.g : -1);
    const status = (p: Player) => playerStatus(p, isStarter(state, p.id));
    const av = sort === "name" ? a.last : sort === "pos" ? a.pos : sort === "ovr" ? a.ovr : sort === "min" ? a.mpg : sort === "ppg" ? ppg(a) : status(a);
    const bv = sort === "name" ? b.last : sort === "pos" ? b.pos : sort === "ovr" ? b.ovr : sort === "min" ? b.mpg : sort === "ppg" ? ppg(b) : status(b);
    if (av < bv) return -dir;
    if (av > bv) return dir;
    return a.last.localeCompare(b.last);
  });
  const heads: [SortKey, string][] = [["name", "Name"], ["pos", "Pos"], ["ovr", "OVR"], ["min", "Min"], ["ppg", "PPG"], ["status", "Status"]];
  return (
    <table className="roster-table">
      <thead>
        <tr>
          {heads.map(([key, label]) => (
            <th key={key}>
              <button type="button" className="th" {...bindTap(() => tapSort(key))}>
                {label}{sort === key ? (dir < 0 ? " ↓" : " ↑") : ""}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => {
          const ppg = p.stats && p.stats.g > 0 ? (p.stats.pts / p.stats.g).toFixed(1) : "—";
          return (
            <tr key={p.id}>
              <td className="font-semibold"><button type="button" className="min-h-11 text-left font-semibold underline-offset-2 hover:underline" {...bindTap(() => openPlayer(p.id))}>{sharedLast(p, roster)}</button></td>
              <td>{p.pos}</td>
              <td><OvrBadge p={p} className="min-ovr" /></td>
              <td>
                <input
                  className="min-mpg"
                  type="number"
                  min={0}
                  max={38}
                  value={p.mpg}
                  aria-label={`${p.first} ${p.last} minutes`}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n)) setMinutes(p.id, n);
                  }}
                />
              </td>
              <td className="tabular-nums">{ppg}</td>
              <td>{playerStatus(p, isStarter(state, p.id))}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Pillar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-muted">
        <span>{label}</span>
        <span className="tabular-nums">{value}</span>
      </div>
      <div className="interest-bar mt-1">
        <span style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
