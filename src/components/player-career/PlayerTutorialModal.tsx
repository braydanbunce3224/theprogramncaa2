import { useState } from "react";

const STEPS = [
  { title: "Build Your Prospect", body: "Spend all 40 starting skill points. Pick your position, archetype, height, home state, and high school name." },
  { title: "Train & Manage Energy", body: "Each week, train a skill in the gym (costs energy) or rest for +25 energy and +1 IQ. Then play or sim the week to climb the Top 150." },
  { title: "Recruiting, Visits & NIL", body: "As your star rating rises, real D1 schools offer. Take official visits, call coaches, negotiate NIL, and commit. Finish week 14 to enroll." },
  { title: "Your College Smartphone", body: "In college, use the phone apps to sim games, train, open full box scores, check AP / NET / KenPom / kPOY / leaders, and track your mock draft stock." },
];

export function PlayerTutorialModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const cur = STEPS[step]!;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(5,8,15,0.82)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 420, background: "#0e1728", border: "1px solid #1e3354", borderRadius: 16, padding: 20, color: "#f3f6fb", fontFamily: "system-ui, sans-serif" }}>
        <p style={{ margin: 0, color: "#f5c16c", fontSize: 12 }}>How to Play · Player Career (Beta)</p>
        <h2 style={{ margin: "8px 0" }}>{step + 1}. {cur.title}</h2>
        <p style={{ color: "#c5d0e0", lineHeight: 1.5 }}>{cur.body}</p>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
          <button type="button" onClick={onClose} style={ghost}>Skip</button>
          <div style={{ display: "flex", gap: 8 }}>
            {step > 0 && <button type="button" onClick={() => setStep(step - 1)} style={ghost}>Back</button>}
            {step < STEPS.length - 1
              ? <button type="button" onClick={() => setStep(step + 1)} style={primary}>Next</button>
              : <button type="button" onClick={onClose} style={primary}>Start Playing</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

const primary: React.CSSProperties = { background: "#1e3a5f", border: "1px solid #3b6ea5", color: "#fff", padding: "8px 14px", borderRadius: 8, cursor: "pointer" };
const ghost: React.CSSProperties = { background: "transparent", border: "1px solid #1e3354", color: "#c5d0e0", padding: "8px 14px", borderRadius: 8, cursor: "pointer" };
