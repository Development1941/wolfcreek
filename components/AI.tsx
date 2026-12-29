"use client";
import { useState } from "react";
import { Entry, fmtSta, Kind, PAGES, parseSta, relationships, SEED } from "@/lib/model";
import { download } from "@/lib/workbook";
import Drawing from "./Drawing";
import { Badge, Card, Conf, Stat, Table, Tabs, useApp } from "./ui";

type Tab = "text" | "stations" | "owners" | "notes" | "ribbon" | "features" | "rels" | "json";
const of = (...k: Kind[]) => SEED.filter((e) => k.includes(e.kind));
const NOISE: Record<string, string> = { "774+70": "STA. 774+70.00", "800+50": "800 + 50", "810+00": "STA 810+00" };
const V = ({ v }: { v: string }) => (v ? <>{v}</> : <span className="missing">missing</span>);

export default function AI() {
  const { s, openEntry } = useApp();
  const [tab, setTab] = useState<Tab>("owners");
  const [pg, setPg] = useState(1);
  const [src, setSrc] = useState("All");
  const [hl, setHl] = useState<Entry | undefined>();

  const words = SEED.filter((e) => e.source !== "VLM" && (src === "All" || e.source === src)).flatMap((e) =>
    Object.entries(e.original).filter(([, v]) => v).map(([k, v], i) => ({ id: `${e.id}-${k}`, text: v, e, x: Math.round(e.box[0] + 12), y: Math.round(e.box[1] + 12 + i * 28) })));

  const stations = new Map<string, Entry>();
  SEED.forEach((e) => [e.original.begin, e.original.end].forEach((v) => v && stations.set(`${e.page}|${v}`, e)));
  const json = JSON.stringify({
    document_id: s.doc?.id, project: s.project.name, affiliate: s.project.affiliate, drawing_number: s.project.drawingNo,
    pages: PAGES.map((p) => ({ page: p.no, sheet: p.sheet, content_type: p.type, records: SEED.filter((e) => e.page === p.no).map((e) => ({ id: e.id, kind: e.kind, source: e.source, confidence: e.confidence, bbox: e.box.map(Math.round), ...e.original })) })),
  }, null, 2);
  const link = (e: Entry) => <button className="link" onClick={() => openEntry(e.id)}>{e.id}</button>;
  const tail = (e: Entry) => <><td>{e.page}</td><td><Conf v={e.confidence} /></td></>;

  return (
    <>
      <div className="stats">
        <Stat label="Stations found" value={stations.size} />
        <Stat label="Tracts" value={of("tract").length} />
        <Stat label="Features" value={of("feature").length} />
        <Stat label="Avg. confidence" value={`${Math.round((SEED.reduce((a, e) => a + e.confidence, 0) / SEED.length) * 100)}%`} />
      </div>
      <Tabs<Tab> value={tab} onChange={setTab} items={[["text", "Raw text"], ["stations", "Stations"], ["owners", "Ownership"], ["notes", "Notes & refs"], ["ribbon", "Ribbon structure"], ["features", "Features"], ["rels", "Relationships"], ["json", "JSON"]]} />

      {tab === "text" && <Card title="Extracted text with coordinates" ids={["AI-01", "AI-02"]} actions={<select aria-label="Text source" value={src} onChange={(e) => setSrc(e.target.value)}><option>All</option><option>Native text</option><option>OCR</option></select>}>
        <div className="scroll"><Table head={["Text", "Source", "X", "Y", "Page", "Confidence"]}>{words.map((w) => <tr key={w.id}><td>{w.text}</td><td><span className="badge">{w.e.source}</span></td><td className="mono">{w.x}</td><td className="mono">{w.y}</td>{tail(w.e)}</tr>)}</Table></div>
      </Card>}

      {tab === "stations" && <Card title="Station records" ids={["AI-03"]} actions={<code>{"\\b\\d{1,5}\\+\\d{2}\\b"}</code>}>
        <div className="scroll"><Table head={["Detected", "Standardised", "Feet", "Page", "Status"]}>
          {[...stations].map(([k, e]) => { const raw = k.split("|")[1]; const n = parseSta(raw); return <tr key={k}><td className="mono">{NOISE[raw] ?? raw}</td><td className="mono">{n === null ? "—" : fmtSta(n)}</td><td className="mono">{n ?? "—"}</td><td>{e.page}</td><td>{n === null ? <button className="link" onClick={() => openEntry(e.id)}>Invalid, open {e.id}</button> : <Badge v="Pass">Valid</Badge>}</td></tr>; })}
        </Table></div>
      </Card>}

      {tab === "owners" && <Card title="Owner-to-tract mapping" ids={["AI-04", "AI-08"]}>
        <Table head={["ID", "Owner", "Tract", "ROW", "Begin", "End", "Page", "Confidence"]}>
          {of("tract").map((e) => <tr key={e.id}><td>{link(e)}</td>{["owner", "tract", "row", "begin", "end"].map((k) => <td key={k}><V v={e.original[k]} /></td>)}{tail(e)}</tr>)}
        </Table>
      </Card>}

      {tab === "notes" && <Card title="Special considerations & drawing references" ids={["AI-05", "AI-06"]}>
        <Table head={["ID", "Type", "Content", "Page", "Confidence"]}>
          {of("note", "reference").map((e) => <tr key={e.id}><td>{link(e)}</td><td>{e.kind === "note" ? "Special consideration" : `Reference ${e.original.sheet}`}</td><td>{e.original.text ?? e.original.ref}</td>{tail(e)}</tr>)}
        </Table>
      </Card>}

      {tab === "ribbon" && <Card title="Ribbon structure: 4 rows" ids={["AI-07"]} actions={<select aria-label="Ribbon page" value={pg} onChange={(e) => { setPg(Number(e.target.value)); setHl(undefined); }}>{PAGES.map((p) => <option key={p.no} value={p.no}>Page {p.no}</option>)}</select>}>
        <Drawing page={pg} grid crop={[30, 360, 940, 172]} />
        <Table head={["Row", ...of("tract").filter((e) => e.page === pg).map((e, i) => `Column ${i + 1} (${e.id})`)]}>
          {[["Owner", "owner"], ["Tract no.", "tract"], ["ROW no.", "row"], ["Begin", "begin"], ["End", "end"]].map(([l, k]) => <tr key={k}><td><b>{l}</b></td>{of("tract").filter((e) => e.page === pg).map((e) => <td key={e.id}><V v={e.original[k]} /></td>)}</tr>)}
        </Table>
      </Card>}

      {tab === "features" && <Card title="Construction features mapped to stations" ids={["AI-09", "AI-10"]}>
        {hl && <div className="hl-wrap"><Drawing page={hl.page} highlight={hl.box} /></div>}
        <Table head={["ID", "Type", "Feature", "Begin", "End", "Page", "Confidence", ""]}>
          {of("feature").map((e) => <tr key={e.id} className={hl?.id === e.id ? "sel" : ""}><td>{link(e)}</td><td>{e.original.type}</td><td>{e.original.name}</td><td><V v={e.original.begin} /></td><td><V v={e.original.end} /></td>{tail(e)}<td><button className="btn sm" onClick={() => { setHl(e); window.scrollTo({ top: 120, behavior: "smooth" }); }}>Locate</button></td></tr>)}
        </Table>
      </Card>}

      {tab === "rels" && <Card title="Feature relationships" ids={["AI-11"]}>
        <Table head={["Feature", "Relationship", "Related to"]}>
          {relationships(SEED).map((r, i) => <tr key={i}><td>{r.a.fields.name}</td><td><span className="badge info">{r.rel}</span></td><td>{r.b.fields.name ?? `${r.b.fields.tract} (${r.b.fields.owner})`}</td></tr>)}
        </Table>
      </Card>}

      {tab === "json" && <Card title="Structured dataset" ids={["AI-12"]} actions={<button className="btn sm" onClick={() => download("extracted.json", json, "application/json")}>Download JSON</button>}><pre className="code">{json}</pre></Card>}
    </>
  );
}
