"use client";
import { useState } from "react";
import { BENCHMARK, compare, score } from "@/lib/model";
import { Badge, Card, Stat, Table, Tabs, useApp } from "./ui";

export const Bar = ({ v }: { v: number }) => <span className="bar"><i style={{ width: `${v}%` }} /></span>;

export default function Accuracy() {
  const { s, openEntry } = useApp();
  const [mode, setMode] = useState<"extracted" | "reviewed">("extracted");
  const [all, setAll] = useState(false);
  const cmp = compare(s.entries, mode);
  const sc = score(cmp);
  const fields = [...new Set(cmp.map((c) => c.field))].map((f) => ({ f, ...score(cmp.filter((c) => c.field === f)) })).sort((a, b) => a.correct - b.correct);
  const shown = all ? cmp : cmp.filter((c) => c.result !== "Correct");

  return (
    <>
      <div className="card between finish">
        <div><b>Baseline: Clint_WolfCreek_Takeoff_Final.xlsx</b><small>Built-in sample standing in for a completed historical takeoff.</small></div>
      </div>
      <Tabs value={mode} onChange={setMode} items={[["extracted", "Before review (AI output)"], ["reviewed", "After review"]]} />
      <div className="stats">
        <Stat label="Fields compared" value={sc.total} />
        <Stat label="Correct" value={`${sc.correct}%`} tone="good" />
        <Stat label="Incorrect" value={`${sc.incorrect}%`} tone="bad" />
        <Stat label="Missing" value={`${sc.missing}%`} tone="warn" />
      </div>
      <div className="grid2">
        <Card title="Field-wise accuracy" ids={["REV-07"]}>
          <Table head={["Field", "Accuracy", "Correct", "Incorrect", "Missing"]}>
            {fields.map((f) => <tr key={f.f}><td>{f.f}</td><td className="barcell"><Bar v={f.correct} /></td><td>{f.correct}%</td><td>{f.incorrect}%</td><td>{f.missing}%</td></tr>)}
          </Table>
        </Card>
        <Card title="Technology benchmark (illustrative)" ids={["REV-08"]}>
          <Table head={["Approach", "Accuracy", "Hours / project"]}>
            {BENCHMARK.map((b) => <tr key={b.name}><td><b>{b.name}</b><small>{b.note}</small></td><td className="barcell"><Bar v={b.accuracy} />{b.accuracy}%</td><td>{b.hours}</td></tr>)}
          </Table>
          <p className="muted">Placeholder figures. Real values come from the benchmark exercise.</p>
        </Card>
      </div>
      <Card title="Comparison with historical takeoff" ids={["REV-06"]} actions={<label className="check"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Include correct fields</label>}>
        <Table head={["Record", "Field", "Historical", "Pipeline output", "Result"]} empty={!shown.length && "Every field matches the historical takeoff."}>
          {shown.map((c) => <tr key={c.entry.id + c.field}><td><button className="link" onClick={() => openEntry(c.entry.id)}>{c.entry.id}</button></td><td>{c.field}</td><td>{c.expected}</td><td>{c.actual || "—"}</td><td><Badge v={c.result} /></td></tr>)}
        </Table>
      </Card>
    </>
  );
}
