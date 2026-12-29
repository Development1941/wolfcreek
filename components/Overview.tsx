"use client";
import { useState } from "react";
import { makeDoc, SAMPLE_FILE, SAMPLE_PROJECT } from "@/lib/doc";
import { STEPS, StepId, TASKS } from "@/lib/tasks";
import { Card, Table, Tabs, useApp } from "./ui";

const MODE: Partial<Record<StepId, string>> = {
  upload: "User input", processing: "Automated", ai: "Automated", engineering: "Automated + config",
  excel: "Automated", review: "User review", accuracy: "Validation", handoff: "Output",
};

export default function Overview() {
  const { s, go, start, stage } = useApp();
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");
  const open = (id: StepId) => (s.doc ? go(id) : start(SAMPLE_PROJECT, makeDoc(SAMPLE_FILE), id));
  const rows = TASKS.filter((t) =>
    (filter === "All" || (filter === "User-facing" ? t.owner.includes("UI") : t.bluebeam !== "—")) &&
    `${t.id} ${t.phase} ${t.title} ${t.tech} ${t.output}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="hero">
        <div>
          <small className="hero-kicker">Pipeline takeoff workflow</small>
          <h1>From alignment sheet to takeoff workbook</h1>
          <p>Walk the planned flow end to end with a sample pipeline drawing. Everything runs in your browser on simulated data.</p>
          <div className="hero-meta">
            <span><b>{STEPS.length}</b> workflow steps</span>
            <span><b>{TASKS.length}</b> plan tasks</span>
            <span><b>2</b> affiliate formats</span>
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => open(s.doc ? s.visited[s.visited.length - 1] ?? "upload" : "processing")}>{s.doc ? "Resume walkthrough" : "Skip ahead with sample"}</button>
          <button className="btn primary" onClick={() => go("upload")}>{s.doc ? "View upload" : "Start walkthrough →"}</button>
        </div>
      </div>

      <ol className="flow">
        {STEPS.map((x, i) => {
          const ts = TASKS.filter((t) => t.step === x.id);
          const user = MODE[x.id]?.startsWith("User");
          return (
            <li key={x.id} className={user ? "user" : ""}>
              <button onClick={() => (x.id === "upload" ? go("upload") : open(x.id))} disabled={!!s.doc && stage < 4 && x.id !== "upload"}>
                <div className="between"><span className="flow-n">{i + 1}</span><span className={`badge ${user ? "info" : ""}`}>{MODE[x.id]}</span></div>
                <b>{x.title}</b>
                <span>{x.blurb}</span>
                <small>{ts[0].id}{ts.length > 1 ? ` – ${ts[ts.length - 1].id}` : ""} · {ts.length} task{ts.length > 1 ? "s" : ""}</small>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="note">↺ Corrections made in <b>Estimator Review</b> flow back into the engineering quantities and the workbook, which can then be regenerated.</div>

      <Card title={`Task coverage (${TASKS.length})`} actions={<input type="search" placeholder="Search tasks" aria-label="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} />}>
        <Tabs value={filter} onChange={setFilter} items={["All", "User-facing", "Bluebeam touchpoints"]} />
        <div className="scroll">
          <Table head={["ID", "Phase", "Task", "Technology", "Bluebeam Revu", "In this POC"]} empty={!rows.length && "No matching tasks"}>
            {rows.map((t) => <tr key={t.id}><td><span className="tid">{t.id}</span></td><td>{t.phase}</td><td><b>{t.title}</b><small>{t.work}</small></td><td>{t.tech}</td><td>{t.bluebeam}</td><td>{t.owner.includes("UI") ? "Interactive" : "Simulated output"}</td></tr>)}
          </Table>
        </div>
      </Card>
    </>
  );
}
