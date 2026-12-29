"use client";
import { useRef, useState } from "react";
import { DocInput, inspectFile, isValid, JOB_STAGES, makeDoc, SAMPLE_FILE, SAMPLE_PROJECT } from "@/lib/doc";
import { Affiliate, Project } from "@/lib/model";
import { Badge, Card, fmtSize, KV, useApp } from "./ui";

const Checks = ({ d }: { d: DocInput }) => (
  <ul className="checks">{d.checks.map((c) => <li key={c.name}><Badge v={c.ok ? "Pass" : "Fail"} /><b>{c.name}</b><span>{c.detail}</span></li>)}</ul>
);

export default function Upload() {
  const { s, start, stage } = useApp();
  const [p, setP] = useState<Project>(s.project);
  const [file, setFile] = useState<DocInput | null>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { doc } = s;

  if (doc) {
    return (
      <div className="grid2">
        <Card title="Processing job" ids={["UP-07"]} actions={<Badge v={stage >= 4 ? "Complete" : stage ? "Processing" : "Queued"} />}>
          <ol className="stages">
            {JOB_STAGES.map((j, i) => <li key={j} className={i < stage ? "done" : i === stage ? "cur" : ""}><i>{i < stage ? "✓" : i + 1}</i>{j}<span>{i < stage ? "Done" : i === stage ? "Running…" : "Waiting"}</span></li>)}
          </ol>
          <KV rows={[["Job ID", doc.jobId], ["Project", s.project.name], ["Affiliate", s.project.affiliate], ["Drawing no.", s.project.drawingNo], ["Estimator", s.project.estimator || "—"], ["Created", doc.createdAt]]} />
        </Card>
        <div className="stack">
          <Card title="Validation report" ids={["UP-06"]}><Checks d={doc} /></Card>
          <Card title="Document record (simulated storage)" ids={["UP-03", "UP-04", "UP-05"]}>
            <KV rows={[["API", "POST /api/documents → 201 Created"], ["File", `${doc.name} (${fmtSize(doc.size)})`], ["Document ID", <code key="i">{doc.id}</code>], ["Storage path", <code key="p">originals/{doc.id}.pdf</code>]]} />
          </Card>
        </div>
      </div>
    );
  }

  const pick = async (f?: File) => {
    if (!f) return;
    setErr(""); setBusy(true); setFile(null);
    try {
      if (f.size > 200e6) setErr("Choose a file smaller than 200 MB.");
      else setFile(await inspectFile(f));
    } catch { setErr("Could not read that file."); }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  const set = (k: keyof Project) => (e: { target: { value: string } }) => setP({ ...p, [k]: e.target.value });
  const ready = !!file && isValid(file) && !!p.name.trim() && !!p.drawingNo.trim();

  return (
    <div className="grid2">
      <Card title="Pipeline drawing" ids={["UP-01", "UP-06"]}>
        <div className={`drop ${drag ? "over" : ""}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}>
          <input ref={input} type="file" accept="application/pdf,.pdf" hidden aria-label="PDF file" onChange={(e) => pick(e.target.files?.[0])} />
          <b>{busy ? "Checking file…" : "Drop an alignment sheet PDF here"}</b>
          <span className="muted">The file stays in your browser.</span>
          <div className="row center">
            <button className="btn primary" onClick={() => { setErr(""); setFile(SAMPLE_FILE); setP({ ...SAMPLE_PROJECT, affiliate: p.affiliate }); }}>Use sample drawing</button>
            <button className="btn" onClick={() => input.current?.click()}>Choose file</button>
          </div>
        </div>
        {err && <div className="note bad" role="alert">{err}</div>}
        {file && (
          <>
            <div className="between file"><span><b>{file.name}</b> <span className="muted">{fmtSize(file.size)}</span></span><button className="btn sm" onClick={() => setFile(null)}>Remove</button></div>
            <Checks d={file} />
          </>
        )}
      </Card>
      <Card title="Project details" ids={["UP-02"]}>
        <form className="form" onSubmit={(e) => { e.preventDefault(); if (ready) start({ ...p, name: p.name.trim(), drawingNo: p.drawingNo.trim(), estimator: p.estimator.trim() }, makeDoc(file!)); }}>
          <label>Project name<input required value={p.name} onChange={set("name")} /></label>
          <label>Affiliate<select value={p.affiliate} onChange={set("affiliate")}>{(["MPG", "US Pipeline"] as Affiliate[]).map((a) => <option key={a}>{a}</option>)}</select></label>
          <label>Drawing number<input required value={p.drawingNo} onChange={set("drawingNo")} /></label>
          <label>Estimator (optional)<input value={p.estimator} onChange={set("estimator")} /></label>
          <button className="btn primary" disabled={!ready}>Upload &amp; start processing</button>
          {!ready && <small className="muted">Add a valid PDF, a project name and a drawing number.</small>}
        </form>
      </Card>
    </div>
  );
}
