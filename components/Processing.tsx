"use client";
import { useState } from "react";
import { fmtSta, LAYERS, PAGES, REGIONS } from "@/lib/model";
import Drawing from "./Drawing";
import { Badge, Card, KV, Table, useApp } from "./ui";

export default function Processing() {
  const { s, set } = useApp();
  const [page, setPage] = useState(1);
  const [regions, setRegions] = useState(true);
  const [draft, setDraft] = useState("200");
  const p = PAGES[page - 1];
  const scanned = p.type.startsWith("Scanned");
  const cal = s.scales[page] ?? p.scale;
  const calValid = Number(draft) > 0;

  return (
    <>
      <div className="grid-pages">
        {PAGES.map((x) => (
          <button key={x.no} className={`thumb ${x.no === page ? "on" : ""}`} onClick={() => setPage(x.no)} aria-pressed={x.no === page}>
            <Drawing page={x.no} />
            <span><b>Page {x.no}</b> · {x.sheet}<small>{fmtSta(x.from)} – {fmtSta(x.to)}<br />{x.type}</small></span>
          </button>
        ))}
      </div>
      <div className="split">
        <Card title={`Page ${page}: ${p.sheet}`} ids={["PDF-02", "PDF-06"]} actions={<label className="check"><input type="checkbox" checked={regions} onChange={(e) => setRegions(e.target.checked)} />Show detected regions</label>}>
          <Drawing page={page} regions={regions} />
          <Table head={["Region", "x", "y", "Width", "Height"]}>
            {REGIONS.map((r) => <tr key={r.name}><td><span className="dot" style={{ background: r.color }} />{r.name}</td>{r.box.map((v, i) => <td key={i} className="mono">{v}</td>)}</tr>)}
          </Table>
        </Card>
        <div className="stack">
          <Card title="PDF information" ids={["PDF-01", "PDF-03"]}>
            <KV rows={[["Producer", "AutoCAD 2024"], ["PDF version", "1.7"], ["Pages", 3], ["Sheet size", '36" × 22.3"'], ["Content", <Badge key="c" v={scanned ? "Review" : "Pass"}>{p.type}</Badge>], ["Text spans", p.textCount], ["Next route", scanned ? "PaddleOCR + VLM" : "PyMuPDF + VLM"]]} />
          </Card>
          <Card title="Drawing scale" ids={["PDF-05"]}>
            {cal ? (
              <div className="row between"><span><b>1" = {cal}'</b><small>{s.scales[page] ? "Manually calibrated" : "Read from title block"}</small></span><Badge v="Pass">Calibrated</Badge></div>
            ) : (
              <form className="form" onSubmit={(e) => { e.preventDefault(); if (calValid) set((st) => ({ scales: { ...st.scales, [page]: Number(draft) } })); }}>
                <div className="note warn">Scale could not be read on this page.</div>
                <label>Feet per inch<input type="number" min={1} value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
                <button className="btn primary" disabled={!calValid}>Calibrate</button>
              </form>
            )}
          </Card>
          <Card title="Layers" ids={["PDF-04"]}>
            {scanned ? <p className="muted">No layer metadata on a scanned page.</p> : (
              <div className="form tight">
                {LAYERS.map((l) => <label key={l} className="check mono"><input type="checkbox" checked={!s.hidden.includes(l)} onChange={(e) => set((st) => ({ hidden: e.target.checked ? st.hidden.filter((h) => h !== l) : [...st.hidden, l] }))} />{l}</label>)}
              </div>
            )}
          </Card>
        </div>
      </div>
      <Card title="Images prepared for AI" ids={["PDF-07"]}>
        <div className="crops">
          {REGIONS.map((r) => <figure key={r.name}><Drawing page={page} crop={r.box} /><figcaption>{r.name} · page{page}_{r.name.split(" ")[0].toLowerCase()}_300dpi.png</figcaption></figure>)}
        </div>
      </Card>
    </>
  );
}
