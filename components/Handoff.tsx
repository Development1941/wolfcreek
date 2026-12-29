"use client";
import { compare, currentClass, initialClass, needsReview, PAGES, score, titleOf } from "@/lib/model";
import { download, slug, toCsv } from "@/lib/workbook";
import { Badge, Card, num, Stat, Table, useApp } from "./ui";
import { useWorkbook } from "./useWorkbook";

const LIMITS = ["Scanned pages produce most low-confidence results.", "Layer inspection works only when the PDF carries layer metadata.", "All figures in this POC are simulated."];
const STEPS = ["CSV or workbook exported", "File handed to the agreed import workflow", "Values verified downstream"];
const HEAD = ["Subject", "Page Label", "Author", "Status", "Comments", "Length", "Record ID", "Begin Sta", "End Sta", "Quantity", "Unit"];

export default function Handoff() {
  const { s, eng, set, go } = useApp();
  const save = useWorkbook();
  const before = score(compare(s.entries, "extracted"));
  const after = score(compare(s.entries, "reviewed"));
  const flagged = s.entries.filter((e) => initialClass(e) !== "Auto-use");
  const failed = s.entries.filter((e) => initialClass(e) === "Failed").length;
  const pending = s.entries.filter(needsReview).length;
  const dec = (d: string) => s.entries.filter((e) => e.decision === d).length;
  const name = slug(s.project.drawingNo);

  const summary: [string, string | number][] = [
    ["Accuracy before review (%)", before.correct], ["Accuracy after review (%)", after.correct], ["Records extracted", s.entries.length],
    ["Flagged records", flagged.length], ["Initially failed", failed], ["Approved", dec("Approved")], ["Corrected", dec("Corrected")], ["Rejected", dec("Rejected")],
    ["Awaiting review", pending], ["Open engineering exceptions", eng.exceptions.length],
  ];
  const rows = eng.qtys.map((q) => {
    const e = q.entry;
    return [q.category, PAGES[e.page - 1].sheet, s.project.estimator || "Takeoff POC", e.decision ?? currentClass(e), `${q.item}: ${q.formula}`, q.unit === "ft" ? q.qty : "", e.id, e.fields.begin, e.fields.end, q.qty, q.unit];
  });
  const toggle = (k: string, on: boolean) => set((st) => ({ handoff: on ? [...new Set([...st.handoff, k])] : st.handoff.filter((x) => x !== k) }));

  return (
    <>
      {!s.reviewDone && <div className="note warn between no-print"><span>Estimator review is not complete{pending ? ` (${pending} pending)` : ""}. These outputs are drafts.</span><button className="btn sm" onClick={() => go("review")}>Back to review</button></div>}
      <div className="stats">
        <Stat label="Accuracy before review" value={`${before.correct}%`} />
        <Stat label="Accuracy after review" value={`${after.correct}%`} tone="good" />
        <Stat label="Flagged / failed" value={`${flagged.length} / ${failed}`} tone="warn" />
        <Stat label="Corrected / rejected" value={`${dec("Corrected")} / ${dec("Rejected")}`} />
      </div>
      <div className="grid2">
        <Card title="Performance report" ids={["REV-09"]} actions={<span className="row no-print"><button className="btn sm" onClick={() => window.print()}>Print</button><button className="btn sm" onClick={() => download(`${name}_performance.csv`, toCsv([["Metric", "Value"], ...summary, ...LIMITS.map((l) => ["Limitation", l])]), "text/csv")}>Download CSV</button></span>}>
          <Table head={["Metric", "Value"]}>{summary.map(([k, v]) => <tr key={k}><td>{k}</td><td className="mono">{v}</td></tr>)}</Table>
          <h3>Limitations</h3><ul className="plain">{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul>
        </Card>
        <Card title="Exceptions & outcomes">
          <Table head={["Record", "Initial", "Outcome"]}>{flagged.map((e) => <tr key={e.id}><td>{e.id}<small className="clip">{titleOf(e)}</small></td><td><Badge v={initialClass(e)} /></td><td><Badge v={e.decision ?? "Pending"} /></td></tr>)}</Table>
        </Card>
      </div>
      <Card title="Bluebeam / downstream handoff" ids={["REV-10"]} actions={s.handoff.length === STEPS.length ? <Badge v="Complete">Handoff verified</Badge> : undefined}>
        <div className="row no-print" style={{ marginBottom: 14 }}>
          <button className="btn primary" onClick={() => { download(`${name}_bluebeam.csv`, toCsv([HEAD, ...rows]), "text/csv"); toggle(STEPS[0], true); }}>Export Bluebeam CSV</button>
          <button className="btn" onClick={() => { save(s.project.affiliate); toggle(STEPS[0], true); }}>Export {s.project.affiliate} workbook</button>
        </div>
        <div className="row checks-row">{STEPS.map((k, i) => <label key={k} className="check"><input type="checkbox" checked={s.handoff.includes(k)} onChange={(e) => toggle(k, e.target.checked)} />{i + 1}. {k}</label>)}</div>
        <div className="scroll"><Table head={HEAD}>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{typeof c === "number" ? num(c) : c}</td>)}</tr>)}</Table></div>
        <p className="muted">Indicative column layout. The final format depends on the agreed Bluebeam or downstream import path.</p>
      </Card>
    </>
  );
}
