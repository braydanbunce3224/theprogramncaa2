import { useEffect, useState } from "react";
import { bindTap } from "@/lib/tap";

const KEY = "dribble-install-dismissed";

export function InstallNudge() {
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(KEY)) return;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    if (standalone) return;
    const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
    if (!mobile) return;
    const games = Number(localStorage.getItem("dribble-games") ?? "0");
    if (games < 1) return;
    setShow(true);
    setIos(/iPhone|iPad/i.test(navigator.userAgent) && !(window as any).MSStream);
  }, []);
  if (!show) return null;
  const dismiss = () => { localStorage.setItem(KEY, "1"); setShow(false); };
  const install = async () => {
    const p = (window as any).__bip;
    if (p) { p.prompt(); await p.userChoice; dismiss(); }
    else if (ios) setIos(true);
    else dismiss();
  };
  return (
    <div className="fixed inset-x-0 bottom-20 z-40 mx-auto max-w-md px-4">
      <div className="rounded-lg border border-border bg-elevated p-3 shadow-xl">
        <p className="text-sm font-semibold">Play Dribble like an app</p>
        <p className="mt-1 text-xs text-muted">Add to Home Screen</p>
        {ios && <p className="mt-2 text-xs text-subtle">Tap Share → Add to Home Screen</p>}
        <div className="mt-2 flex gap-2">
          <button type="button" className="min-h-10 flex-1 rounded-lg bg-accent text-sm font-semibold text-accent-fg" {...bindTap(install)}>Add</button>
          <button type="button" className="min-h-10 rounded-lg bg-bg px-3 text-sm" {...bindTap(dismiss)}>Not now</button>
        </div>
      </div>
    </div>
  );
}
