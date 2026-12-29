"use client";
import { Fragment, useState } from "react";
import { DEFAULT_RULES, RULE_DEFS, totals } from "@/lib/model";
import { Card, num, Stat, Table, useApp } from "./ui";

export default function Engineering() {
  const { s, eng, change, openEntry } = useApp();
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  const tots = totals(eng.qtys);
  const active = tots.some((t) => t.category === cat) ? cat : "All";
  const rows = eng.qtys.filter((q) => active === "All" || q.category === active);

  return (
    <>
      <div className="note info">Rule values here are placeholders. The production rule library would hold Clint-approved rules.</div>
      <div className="stats">
        {tots.map((t) => <Stat key={t.category} label={t.category} value={<>{num(t.qty)} <em>{t.unit}</em></>} />)}
      </div>
      <Card title="Missing engineering information" ids={["ENG-08"]}>
        {eng.exceptions.length ? (
          <ul className="checks">{eng.exceptions.map((x, i) => <li key={i}><span className="badge bad">{x.entry.id}</span><b>{x.entry.fields.name ?? x.entry.fields.tract}</b><span className="grow">{x.msg}</span><button className="btn sm" onClick={() => openEntry(x.entry.id)}>Fix in review</button></li>)}</ul>
        ) : <div className="note good">All inputs needed for calculations are present.</div>}
      </Card>
      <Card title="Quantities & audit trail" ids={["ENG-02", "ENG-03", "ENG-04", "ENG-06", "ENG-07", "ENG-09"]} actions={<select aria-label="Category" value={active} onChange={(e) => setCat(e.target.value)}><option>All</option>{tots.map((t) => <option key={t.category}>{t.category}</option>)}</select>}>
        <Table head={["Item", "Category", "Quantity", "Rule", ""]}>
          {rows.map((q) => (
            <Fragment key={q.id}>
              <tr><td>{q.item}</td><td>{q.category}</td><td className="mono nowrap">{num(q.qty)} {q.unit}</td><td>{q.rule}</td><td><button className="link" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)}>{open === q.id ? "Hide" : "Explain"}</button></td></tr>
              {open === q.id && <tr className="detail"><td colSpan={5}><b>Input:</b> {q.input} &nbsp; <b>Calculation:</b> <code>{q.formula} = {num(q.qty)} {q.unit}</code> &nbsp; <button className="link" onClick={() => openEntry(q.entry.id)}>View source {q.entry.id}</button></td></tr>}
            </Fragment>
          ))}
        </Table>
      </Card>
      <div className="grid2">
        <Card title="Rule library" ids={["ENG-01"]} actions={<button className="btn sm" onClick={() => change(() => ({ rules: DEFAULT_RULES }))}>Reset</button>}>
          <div className="rules">
            {RULE_DEFS.map((r) => (
              <label key={r.key}><span><b>{r.name}</b> <span className="tid">{r.task}</span><small>{r.desc}</small></span>
                <span className="row nowrap"><input type="number" min={0} step={r.step} value={s.rules[r.key]} onChange={(e) => { const v = Math.max(0, Number(e.target.value)); change((st) => ({ rules: { ...st.rules, [r.key]: v } })); }} />{r.unit}</span>
              </label>
            ))}
          </div>
        </Card>
        <Card title="Grouped foreign pipeline crossings" ids={["ENG-05"]}>
          {eng.groups.map((g, i) => <div key={g[0].id} className="group"><b>Crossing {i + 1}</b> <span className="muted">· {g.length} line{g.length > 1 ? "s" : ""}</span><ul>{g.map((e) => <li key={e.id}><span className="mono">{e.fields.begin}</span> {e.fields.name}</li>)}</ul></div>)}
          {!eng.groups.length && <p className="muted">No foreign pipeline crossings.</p>}
        </Card>
      </div>
    </>
  );
}
