import { useEffect, useState } from "react";

/** Short SpecMagic Games logo screen. Skippable with any key or tap. */
export function SplashLogo({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!visible) return;
    const finish = () => {
      setVisible(false);
      onDone();
    };
    const onKey = () => finish();
    const onPointer = () => finish();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    const t = window.setTimeout(finish, 1800);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
      window.clearTimeout(t);
    };
  }, [visible, onDone]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#120c08] text-fg"
      role="dialog"
      aria-label="SpecMagic Games"
    >
      <div className="text-center">
        <div className="font-display text-5xl tracking-tight text-accent">SpecMagic</div>
        <div className="mt-1 text-xs tracking-[0.3em] text-muted uppercase">Games</div>
        <div className="mt-6 text-sm text-muted">Dribble</div>
      </div>
      <p className="absolute bottom-8 text-xs text-muted">Tap or press any key to skip</p>
    </div>
  );
}
