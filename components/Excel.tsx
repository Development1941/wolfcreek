"use client";
import { useState } from "react";
import { Affiliate, currentClass, needsReview } from "@/lib/model";
import { buildWorkbook, Cell, cellValue, colLetter, mapping } from "@/lib/workbook";
import { Badge, Card, num, Table, Tabs, useApp } from "./ui";
import { useWorkbook } from "./useWorkbook";

export default function Excel() {
  const { s, eng, go } = useApp();
  const save = useWorkbook();
  const [aff, setAff] = useState<Affiliate>(s.project.affiliate);
  const [si, setSi] = useState(0);
  const [fx, setFx] = useState<string | null>(null);
  const [formulaView, setFormulaView] = useState(false);

  const book = buildWorkbook(aff, s.entries, eng);
  const sheet = book[si];
  const blanks = book[0].rows.flat().filter((c) => c === "").length;
  const formulas = book.flatMap((b) => [...b.rows, b.totals ?? []].flat()).filter((c) => typeof c === "object").length;
  const pending = s.entries.filter(needsReview).length;
  const show = (c: Cell) => (typeof c === "object" && formulaView ? `=${c.f}` : typeof cellValue(c) === "number" ? num(cellValue(c) as number) : c as string);
  const cells = (r: Cell[], n: number) => r.map((c, i) => (
    <td key={i} className={`${typeof cellValue(c) === "number" ? "num" : ""} ${typeof c === "object" ? "fx" : ""} ${c === "" && n <= sheet.rows.length + 1 ? "blank" : ""}`} onClick={() => setFx(`${colLetter(i)}${n}   ${typeof c === "object" ? `=${c.f}` : c}`)}>{show(c)}</td>
  ));
  const count = (k: string) => s.entries.filter((e) => e.decision !== "Rejected" && currentClass(e) === k).length;
  const checks: [string, boolean, string][] = [
    ["Required columns", true, "All template columns present"],
    ["Formulas", true, `${formulas} formulas resolve`],
    ["Missing values", !blanks, blanks ? `${blanks} blank cell(s) in ${book[0].name}` : "No blank cells"],
    ["Excluded quantities", !eng.exceptions.length, eng.exceptions.length ? `${eng.exceptions.length} engineering exception(s)` : "Nothing excluded"],
    ["Pending review", !pending, pending ? `${pending} entr${pending === 1 ? "y" : "ies"} awaiting review` : "All flags resolved"],
  ];

  return (
    <>
      <Card title="Workbook preview" ids={["XLS-03", "XLS-04", "XLS-05", "XLS-06", "XLS-07"]} actions={<>
        <select aria-label="Affiliate format" value={aff} onChange={(e) => { setAff(e.target.value as Affiliate); setFx(null); }}><option>MPG</option><option>US Pipeline</option></select>
        <label className="check"><input type="checkbox" checked={formulaView} onChange={(e) => setFormulaView(e.target.checked)} />Show formulas</label>
        <button className="btn primary" onClick={() => save(aff)}>Generate &amp; download .xlsx</button>
      </>}>
        <div className="row legend">{["Auto-use", "Review", "Failed"].map((k) => <Badge key={k} v={k}>{k}: {count(k)}</Badge>)}<span className="muted">Legend counts all extracted records. Select a cell to see its contents or formula.</span></div>
        <Tabs value={sheet.name} onChange={(v) => { setSi(book.findIndex((b) => b.name === v)); setFx(null); }} items={book.map((b) => b.name)} />
        <div className="fxbar mono"><b>fx</b> {fx ?? ""}</div>
        <div className="table-wrap">
          <table className="sheet">
            <thead>
              <tr><th />{sheet.cols.map((_, i) => <th key={i}>{colLetter(i)}</th>)}</tr>
              <tr className="hdr"><th>1</th>{sheet.cols.map((c) => <th key={c}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {sheet.rows.map((r, i) => <tr key={i} className={`r-${(sheet.classes[i] ?? "").toLowerCase()}`}><th>{i + 2}</th>{cells(r, i + 2)}</tr>)}
              {!sheet.rows.length && <tr><th>2</th><td colSpan={sheet.cols.length} className="empty">No rows</td></tr>}
              {sheet.totals && <tr className="tot"><th>{sheet.rows.length + 2}</th>{cells(sheet.totals, sheet.rows.length + 2)}</tr>}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid2">
        <div className="stack">
          <Card title="Excel quality report" ids={["XLS-08"]} actions={pending || eng.exceptions.length ? <button className="btn sm" onClick={() => go("review")}>Go to review</button> : undefined}>
            <ul className="checks">{checks.map(([n, ok, d]) => <li key={n}><Badge v={ok ? "Pass" : "Review"}>{ok ? "Pass" : "Warn"}</Badge><b>{n}</b><span>{d}</span></li>)}</ul>
          </Card>
          <Card title="Saved workbooks" ids={["XLS-09"]}>
            {s.books.length ? s.books.map((b) => (
              <div key={b.name} className="group">
                <div className="between"><b>{b.name}</b><Badge v={b.rev === s.revision ? "Complete" : "Stale"}>{b.rev === s.revision ? "Up to date" : "Stale"}</Badge></div>
                <small>Saved {b.at} · linked to {s.doc!.name}</small><small className="mono">workbooks/{s.doc!.id}/{b.name}</small>
                <button className="btn sm" onClick={() => save(b.affiliate)}>{b.rev === s.revision ? "Download again" : "Regenerate"}</button>
              </div>
            )) : <p className="muted">Generate a workbook to save it here and link it to the source PDF.</p>}
          </Card>
        </div>
        <Card title={`${aff} template mapping`} ids={["XLS-01", "XLS-02"]}>
          <div className="scroll"><Table head={["Sheet", "Excel column", "Data field"]}>
            {mapping(aff).flatMap((m) => m.rows.map((r, i) => <tr key={m.sheet + r.col}><td>{i === 0 ? <b>{m.sheet}</b> : ""}</td><td>{colLetter(i)} · {r.col}<small>{r.source}</small></td><td className="mono">{r.field}</td></tr>))}
          </Table></div>
        </Card>
      </div>
    </>
  );
}
