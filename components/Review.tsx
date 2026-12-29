"use client";
import { useState } from "react";
import { Decision, Entry, FEATURE_TYPES, FIELD_DEFS, Fields, initialClass, issues, KIND_LABEL, needsReview, PAGES, titleOf } from "@/lib/model";
import Drawing from "./Drawing";
import { Badge, Card, Conf, now, Stat, Table, Tabs, useApp } from "./ui";
import { useWorkbook } from "./useWorkbook";

type Filter = "Flagged" | "Resolved" | "All";
const EntryBadge = ({ e }: { e: Entry }) => <Badge v={e.decision ?? initialClass(e)} />;

export default function Review() {
  const { s, set, change, go } = useApp();
  const save = useWorkbook();
  const [filter, setFilter] = useState<Filter>(() => {
    const e = s.entries.find((x) => x.id === s.selected);
    return e && !needsReview(e) ? "All" : "Flagged";
  });
  const [sel, setSel] = useState<string | null>(() => s.selected ?? s.entries.find(needsReview)?.id ?? null);

  const list = (f: Filter) => s.entries.filter((e) => (f === "All" ? true : f === "Flagged" ? needsReview(e) : !!e.decision));
  const rows = list(filter);
  const entry = s.entries.find((e) => e.id === sel);
  const flagged = s.entries.filter((e) => initialClass(e) !== "Auto-use");
  const pending = list("Flagged");

  const decide = (e: Entry, decision: Decision | undefined, fields: Fields, comment: string) => {
    const diff = FIELD_DEFS[e.kind].filter((d) => e.fields[d.key] !== fields[d.key]).map((d) => `${d.label}: "${e.fields[d.key]}" → "${fields[d.key]}"`);
    const detail = [...diff, comment].filter(Boolean).join("; ") || "No changes";
    change((st) => ({
      reviewDone: false,
      entries: st.entries.map((x) => (x.id === e.id ? { ...x, fields, decision, comment: decision ? comment : "" } : x)),
      history: [{ time: now(), entryId: e.id, action: decision ?? "Reopened", detail, by: st.project.estimator || "Estimator" }, ...st.history],
    }));
    if (decision && filter === "Flagged") setSel(pending.find((x) => x.id !== e.id)?.id ?? null);
  };

  return (
    <>
      <div className="stats">
        <Stat label="Total records" value={s.entries.length} />
        <Stat label="Auto-use" value={s.entries.length - flagged.length} tone="good" />
        <Stat label="Awaiting review" value={pending.length} tone={pending.length ? "warn" : ""} hint={`${pending.filter((e) => initialClass(e) === "Failed").length} failed, ${pending.filter((e) => initialClass(e) === "Review").length} low confidence`} />
        <Stat label="Decisions made" value={list("Resolved").length} />
      </div>

      <div className="card between finish">
        <div>
          <b>{s.reviewDone ? "Review complete" : pending.length ? `${pending.length} flagged entr${pending.length === 1 ? "y" : "ies"} left` : "All flagged entries resolved"}</b>
          <small>{s.reviewDone ? "The workbook has been regenerated with your decisions." : "Completing the review regenerates the workbook with your corrections."}</small>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go("excel")}>Open workbook</button>
          <button className="btn primary" disabled={!!pending.length || s.reviewDone} onClick={() => { const affs = new Set([s.project.affiliate, ...s.books.map((b) => b.affiliate)]); affs.forEach((a) => save(a, false)); set(() => ({ reviewDone: true })); }}>
            {s.reviewDone ? "✓ Completed" : "Complete review"}
          </button>
        </div>
      </div>

      <div className="review">
        <Card title="Queue" ids={["REV-01", "REV-02"]}>
          <Tabs<Filter> value={filter} onChange={(f) => { setFilter(f); setSel(list(f)[0]?.id ?? null); }} items={(["Flagged", "Resolved", "All"] as Filter[]).map((f) => [f, `${f} ${list(f).length}`])} />
          <ul className="queue">
            {rows.map((e) => (
              <li key={e.id}><button className={e.id === sel ? "on" : ""} onClick={() => setSel(e.id)}>
                <span className="between"><span className="mono muted">{e.id} · p.{e.page}</span><EntryBadge e={e} /></span>
                <b className="clip">{titleOf(e)}</b>
                <small>{issues(e)[0] ?? `${KIND_LABEL[e.kind]} · ${Math.round(e.confidence * 100)}% confidence`}</small>
              </button></li>
            ))}
          </ul>
          {!rows.length && <p className="empty">Nothing here.</p>}
        </Card>
        {entry ? <Editor key={`${entry.id}-${entry.decision}`} e={entry} onDecide={decide} onPick={(e) => { const x = s.entries.find((y) => y.id === e.id)!; if (!rows.includes(x)) setFilter("All"); setSel(x.id); }} />
          : <div className="card empty">Select a record to inspect it on the drawing.</div>}
      </div>

      <Card title="Review history" ids={["REV-05"]}>
        <Table head={["Time", "Record", "Action", "Details", "By"]} empty={!s.history.length && "No decisions recorded yet."}>
          {s.history.map((h, i) => <tr key={i}><td className="nowrap">{h.time}</td><td><button className="link" onClick={() => { setFilter("All"); setSel(h.entryId); window.scrollTo(0, 0); }}>{h.entryId}</button></td><td><Badge v={h.action} /></td><td>{h.detail}</td><td>{h.by}</td></tr>)}
        </Table>
      </Card>
    </>
  );
}

function Editor({ e, onDecide, onPick }: { e: Entry; onDecide: (e: Entry, d: Decision | undefined, f: Fields, c: string) => void; onPick: (e: Entry) => void }) {
  const [f, setF] = useState<Fields>(e.fields);
  const [comment, setComment] = useState(e.comment ?? "");
  const [zoom, setZoom] = useState(false);
  const defs = FIELD_DEFS[e.kind];
  const clean = Object.fromEntries(defs.map((d) => [d.key, (f[d.key] ?? "").trim()]));
  const errs = issues(e, clean);
  const edited = defs.some((d) => clean[d.key] !== e.original[d.key]);
  const [x, y, w, h] = e.box;
  const cw = Math.max(w + 120, 360), ch = Math.max(h + 80, cw * 0.45);
  const cx = Math.min(Math.max(0, x + w / 2 - cw / 2), 1000 - cw), cy = Math.min(Math.max(0, y + h / 2 - ch / 2), Math.max(0, 620 - ch));
  const locked = !!e.decision;

  return (
    <div className="stack">
      <Card title={`Source: page ${e.page} (${PAGES[e.page - 1].sheet})`} ids={["REV-03"]} actions={<button className="btn sm" onClick={() => setZoom(!zoom)}>{zoom ? "Show full page" : "Zoom to source"}</button>}>
        <Drawing page={e.page} highlight={e.box} crop={zoom ? [cx, cy, cw, ch] : undefined} onPick={onPick} />
      </Card>
      <Card title={`${e.id} · ${KIND_LABEL[e.kind]}`} ids={["REV-04"]} actions={<><span className="muted">{e.source}</span><Conf v={e.confidence} /><EntryBadge e={e} /></>}>
        {errs.length > 0 && e.decision !== "Rejected" && <div className="note bad" role="alert">{errs.join(" · ")}</div>}
        {!locked && initialClass(e) === "Review" && <div className="note warn">Confidence is below the 85% auto-use threshold. Check these values against the drawing.</div>}
        <form className="form cols" onSubmit={(ev) => { ev.preventDefault(); if (!errs.length) onDecide(e, edited ? "Corrected" : "Approved", clean, comment.trim()); }}>
          {defs.filter((d) => d.key !== "width" || f.type === "Wetland").map((d) => {
            const props = { value: f[d.key], disabled: locked, onChange: (ev: { target: { value: string } }) => setF({ ...f, [d.key]: ev.target.value }) };
            return (
              <label key={d.key} className={d.key === "text" || d.key === "ref" ? "wide" : ""}>{d.label}
                {d.key === "type" ? <select {...props}>{FEATURE_TYPES.map((t) => <option key={t}>{t}</option>)}</select> : d.key === "text" ? <textarea rows={2} {...props} /> : <input {...props} />}
                {clean[d.key] !== e.original[d.key] && <small>Original: {e.original[d.key] || "(empty)"}</small>}
              </label>
            );
          })}
          <label className="wide">Comment (required to reject)<input value={comment} disabled={locked} onChange={(ev) => setComment(ev.target.value)} /></label>
          <div className="row wide">
            {locked ? <button type="button" className="btn" onClick={() => onDecide(e, undefined, e.fields, "")}>Reopen</button> : <>
              <button className="btn primary" disabled={!!errs.length}>{edited ? "Save correction" : "Approve"}</button>
              <button type="button" className="btn danger" disabled={!comment.trim()} onClick={() => onDecide(e, "Rejected", e.fields, comment.trim())}>Reject</button>
            </>}
          </div>
        </form>
      </Card>
    </div>
  );
}
