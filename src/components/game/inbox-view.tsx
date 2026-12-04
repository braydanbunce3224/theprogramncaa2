import { useState } from "react";
import { useGame } from "@/game/store";
import { mailChoices } from "@/game/mail";

export function InboxView() {
  const { state, readMail, replyMail, setView } = useGame();
  const [openId, setOpenId] = useState<string | null>(null);
  if (!state) return null;
  const mail = state.mail.slice(0, 40);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="settings-back text-sm font-semibold text-accent" onClick={() => setView("hub")}>
          ← Gym
        </button>
      </div>
      <h1 className="font-display text-3xl">Inbox</h1>
      <p className="text-sm text-muted">Only the notes that matter. Open one and you can write back once.</p>
      {mail.length === 0 ? (
        <p className="rounded-xl border border-border bg-elevated px-4 py-6 text-sm text-muted">Quiet week. Mail shows up after a big game, not every tip.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {mail.map((m) => {
            const open = openId === m.id;
            const preview = m.body.replace(/\s+/g, " ").trim();
            const choices = open && !m.reply ? mailChoices(m) : [];
            return (
              <li key={m.id} className={`rounded-xl border p-3 ${m.read ? "border-border bg-surface" : "border-accent/40 bg-elevated"}`}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(open ? null : m.id);
                    if (!m.read) readMail(m.id);
                  }}
                  className="w-full text-left"
                >
                  <p className="text-xs tracking-widest text-muted uppercase">{m.from} · wk {m.week}</p>
                  <p className="mt-1 font-semibold">{m.subject}</p>
                  {open ? (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{m.body}</p>
                  ) : (
                    <p className="mt-1 truncate text-sm text-muted">{preview}</p>
                  )}
                </button>
                {open && m.reply && (
                  <p className="mt-3 border-t border-border pt-3 text-sm">{m.reply}</p>
                )}
                {choices.length > 0 && (
                  <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                    <p className="text-[11px] tracking-[0.16em] text-muted uppercase">Write back</p>
                    {choices.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className="min-h-11 rounded-lg border border-border bg-bg px-3 text-left text-sm font-semibold"
                        onClick={() => replyMail(m.id, c.id)}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}