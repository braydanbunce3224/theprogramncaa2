import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BUILD } from "@/game/sheet";

function mailHref() {
  const body = encodeURIComponent(
    `Build ${BUILD}\nBrowser: ${typeof navigator !== "undefined" ? navigator.userAgent : ""}\n\n\nWhat happened:\n`,
  );
  return `mailto:playdribbleapp@gmail.com?subject=${encodeURIComponent("Dribble feedback")}&body=${body}`;
}

export function ContactSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const addressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  async function copyAddress() {
    const text = "playdribbleapp@gmail.com";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      const el = addressRef.current;
      if (el) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          className="more-sheet-card fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-elevated p-4 outline-none"
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="font-display text-2xl">Contact us</Dialog.Title>
            <Dialog.Close
              aria-label="Close contact sheet"
              className="min-h-11 rounded-lg px-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              Close
            </Dialog.Close>
          </div>
          <p className="mt-3 text-sm text-muted">Bugs, ideas, or just say hi.</p>
          <p className="mt-3 text-sm">
            <span ref={addressRef} className="font-semibold">playdribbleapp@gmail.com</span>
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <a
              href={mailHref()}
              aria-label="Email us at playdribbleapp@gmail.com"
              className="flex min-h-11 items-center justify-center rounded-lg bg-accent font-semibold text-accent-fg focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              Email us
            </a>
            <button
              type="button"
              onClick={copyAddress}
              aria-label="Copy email address"
              className="flex min-h-11 items-center justify-center rounded-lg bg-bg text-sm font-semibold focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              Copy email address
            </button>
            <p className="text-xs text-muted" aria-live="polite">
              {copied ? "Copied" : "No mail app? Copy the address and write from any email."}
            </p>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ContactTrigger({ className, children }: { className?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label="Contact / feedback"
        onClick={() => setOpen(true)}
      >
        {children ?? "Contact / feedback"}
      </button>
      <ContactSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
