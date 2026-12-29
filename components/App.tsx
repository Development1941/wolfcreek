"use client";
import { useEffect, useMemo, useState } from "react";
import { compute, DEFAULT_RULES, LAYERS, needsReview, SEED } from "@/lib/model";
import { STEPS, StepId, TASKS } from "@/lib/tasks";
import { AppCtx, Ctx, State } from "./ui";
import Overview from "./Overview";
import Upload from "./Upload";
import Processing from "./Processing";
import AI from "./AI";
import Engineering from "./Engineering";
import Excel from "./Excel";
import Review from "./Review";
import Accuracy from "./Accuracy";
import Handoff from "./Handoff";

const initial = (): State => ({
  project: { name: "", affiliate: "MPG", drawingNo: "", estimator: "" },
  doc: null, visited: [], entries: SEED.map((e) => ({ ...e, fields: { ...e.fields } })), history: [],
  rules: DEFAULT_RULES, scales: {}, hidden: [LAYERS[5]], revision: 0, books: [], reviewDone: false, handoff: [], selected: null,
});

const VIEWS: Record<StepId, () => React.ReactNode> = {
  overview: Overview, upload: Upload, processing: Processing, ai: AI, engineering: Engineering, excel: Excel, review: Review, accuracy: Accuracy, handoff: Handoff,
};

export default function App() {
  const [s, setS] = useState<State>(initial);
  const [step, setStep] = useState<StepId>("overview");
  const [running, setRunning] = useState(0);
  const eng = useMemo(() => compute(s.entries, s.rules), [s.entries, s.rules]);
  const docId = s.doc?.id;

  // Simulates the background job progressing through its stages.
  useEffect(() => {
    if (!docId) return;
    let r = 0;
    const t = setInterval(() => { r += 1; setRunning(r); if (r >= 4) clearInterval(t); }, 450);
    return () => clearInterval(t);
  }, [docId]);

  const go = (to: StepId) => {
    setStep(to);
    if (to !== "overview") setS((p) => (p.visited.includes(to) ? p : { ...p, visited: [...p.visited, to] }));
    window.scrollTo(0, 0);
  };
  const ctx: Ctx = {
    s, eng, go, stage: running,
    set: (fn) => setS((p) => ({ ...p, ...fn(p) })),
    change: (fn) => setS((p) => ({ ...p, ...fn(p), revision: p.revision + 1 })),
    start: (project, doc, next = "upload") => { setS({ ...initial(), project, doc, visited: next === "upload" ? ["upload"] : ["upload", next] }); setStep(next); window.scrollTo(0, 0); },
    openEntry: (id) => { setS((p) => ({ ...p, selected: id })); go("review"); },
    reset: () => { setS(initial()); go("upload"); },
  };
  const jobReady = !s.doc || running >= 4;
  const locked = (id: StepId) => id !== "overview" && id !== "upload" && (!s.doc || !jobReady);
  const idx = STEPS.findIndex((x) => x.id === step);
  const cur = STEPS[idx];
  const View = VIEWS[step];
  const pending = s.entries.filter(needsReview).length;
  const tasks = TASKS.filter((t) => t.step === step);

  return (
    <AppCtx.Provider value={ctx}>
      <div className="shell">
        <aside className="side">
          <div className="brand"><b>WC</b><div>Wolf Creek<small>Takeoff workflow</small></div></div>
          <nav aria-label="Workflow">
            <button className={step === "overview" ? "on" : ""} aria-current={step === "overview" ? "step" : undefined} onClick={() => go("overview")}><i>≡</i>Flow overview</button>
            <hr />
            {STEPS.map((x, i) => (
              <button key={x.id} disabled={locked(x.id)} className={step === x.id ? "on" : ""} aria-current={step === x.id ? "step" : undefined} onClick={() => go(x.id)} title={locked(x.id) ? "Upload a drawing to unlock" : x.blurb}>
                <i className={s.visited.includes(x.id) && step !== x.id ? "done" : ""}>{s.visited.includes(x.id) && step !== x.id ? "✓" : i + 1}</i>
                {x.title}
                {x.id === "review" && s.doc && pending > 0 && <em>{pending}</em>}
              </button>
            ))}
          </nav>
          {s.doc && (
            <div className="side-doc">
              <strong>{s.project.name}</strong>
              <span>{s.project.affiliate} · {s.project.drawingNo}</span>
              <span>{s.doc.jobId} · {jobReady ? "Ready for review" : "Processing…"}</span>
              <button className="btn sm" onClick={ctx.reset}>Start new upload</button>
            </div>
          )}
          <p className="side-foot">Frontend only. Backend, AI and storage steps use simulated data.</p>
        </aside>
        <main>
          {cur && (
            <div className="page-h">
              <small>Step {idx + 1} of {STEPS.length}</small>
              <h1>{cur.title}</h1>
              <p>{cur.blurb}</p>
              <details>
                <summary>{tasks.length} plan tasks covered ({tasks[0].id}{tasks.length > 1 ? ` to ${tasks[tasks.length - 1].id}` : ""})</summary>
                <ul className="tasklist">
                  {tasks.map((t) => <li key={t.id}><span className="tid">{t.id}</span><div><b>{t.title}</b> — {t.work}<small>{t.tech} → {t.output}{t.bluebeam !== "—" ? ` · Bluebeam: ${t.bluebeam}` : ""}</small></div><span className="badge">{t.owner}</span></li>)}
                </ul>
              </details>
              {s.doc && !s.doc.sample && step !== "upload" && <div className="note info">You uploaded <b>{s.doc.name}</b>. This POC shows simulated results for a 3-page sample drawing in its place.</div>}
            </div>
          )}
          <View key={`${step}-${docId}`} />
          {cur && (
            <footer className="pager">
              <button className="btn" onClick={() => go(idx === 0 ? "overview" : STEPS[idx - 1].id)}>← {idx === 0 ? "Flow overview" : STEPS[idx - 1].title}</button>
              {idx < STEPS.length - 1 && (
                <button className="btn primary" disabled={locked(STEPS[idx + 1].id)} onClick={() => go(STEPS[idx + 1].id)}>
                  {!s.doc && idx === 0 ? "Upload to continue" : !jobReady ? "Processing…" : `Next: ${STEPS[idx + 1].title} →`}
                </button>
              )}
            </footer>
          )}
        </main>
      </div>
    </AppCtx.Provider>
  );
}
