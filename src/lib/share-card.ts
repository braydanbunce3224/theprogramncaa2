export interface CardSpec {
  kicker: string;
  headline: string;
  sub: string;
  lines: string[];
  footer?: string;
}

export async function renderCard(spec: CardSpec): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1350;
  const g = c.getContext("2d")!;
  g.fillStyle = "#160c28";
  g.fillRect(0, 0, 1080, 1350);
  g.fillStyle = "#ffe14a";
  g.font = "bold 64px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("DRIBBLE", 540, 120);
  g.fillStyle = "#c9a86a";
  g.font = "28px system-ui, sans-serif";
  g.fillText(spec.kicker.toUpperCase(), 540, 180);
  g.fillStyle = "#fff4c8";
  g.font = "bold 52px system-ui, sans-serif";
  wrap(g, spec.headline, 540, 280, 960, 64);
  g.fillStyle = "#f0d48a";
  g.font = "32px system-ui, sans-serif";
  g.fillText(spec.sub, 540, 520);
  g.fillStyle = "#fff4c8";
  g.font = "36px system-ui, sans-serif";
  spec.lines.forEach((line, i) => g.fillText(line, 540, 620 + i * 56));
  g.fillStyle = "#c9a86a";
  g.font = "28px system-ui, sans-serif";
  g.fillText(spec.footer ?? "playdribble.app", 540, 1280);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > max && line) {
      g.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else line = test;
  }
  if (line) g.fillText(line, x, yy);
}

export async function shareCard(spec: CardSpec, text: string, toast: (m: string) => void) {
  const blob = await renderCard(spec);
  const file = new File([blob], "dribble-card.png", { type: "image/png" });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return; } catch {}
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "dribble-card.png";
  a.click();
  toast("Card saved — ready to share");
}

export function copyText(text: string, toast: (m: string) => void) {
  navigator.clipboard.writeText(text).then(() => toast("Copied")).catch(() => toast("Copy failed"));
}
