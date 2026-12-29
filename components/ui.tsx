"use client";
import { createContext, ReactNode, useContext } from "react";
import { Affiliate, EngResult, Entry, HistoryItem, Project, Rules } from "@/lib/model";
import { StepId, TASKS } from "@/lib/tasks";
import { Doc } from "@/lib/doc";

export type SavedBook = { name: string; affiliate: Affiliate; at: string; rev: number };

export type State = {
  project: Project;
  doc: Doc | null;
  visited: StepId[];
  entries: Entry[];
  history: HistoryItem[];
  rules: Rules;
  scales: Record<number, number>;
  hidden: string[];
  revision: number;
  books: SavedBook[];
  reviewDone: boolean;
  handoff: string[];
  selected: string | null;
};

export type Ctx = {
  s: State;
  eng: EngResult;
  /** Simulated job stage; 4 means finished. */
  stage: number;
  set: (fn: (s: State) => Partial<State>) => void;
  /** Update data that feeds the workbook, marking saved workbooks stale. */
  change: (fn: (s: State) => Partial<State>) => void;
  go: (step: StepId) => void;
  start: (project: Project, doc: Doc, next?: StepId) => void;
  openEntry: (id: string) => void;
  reset: () => void;
};

export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export function Card({ title, ids = [], actions, children, className = "" }: { title: string; ids?: string[]; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <header className="card-h">
        <h2>{title}</h2>
        <span className="ids">
          {ids.map((id) => {
            const t = TASKS.find((x) => x.id === id);
            return <span key={id} className="tid" title={t ? `${t.title} · ${t.tech}` : id}>{id}</span>;
          })}
        </span>
        {actions && <div className="actions">{actions}</div>}
      </header>
      {children}
    </section>
  );
}

const TONE: Record<string, string> = {
  "Auto-use": "good", Approved: "good", Correct: "good", Pass: "good", Complete: "good", Resolved: "good",
  Review: "warn", Pending: "warn", Stale: "warn", Queued: "info", Processing: "info", Corrected: "info",
  Failed: "bad", Rejected: "bad", Incorrect: "bad", Missing: "bad", Fail: "bad",
};
export const Badge = ({ v, children }: { v: string; children?: ReactNode }) => <span className={`badge ${TONE[v] ?? ""}`}>{children ?? v}</span>;

export const Stat = ({ label, value, hint, tone = "" }: { label: string; value: ReactNode; hint?: string; tone?: string }) => (
  <div className={`stat ${tone}`}><span>{label}</span><strong>{value}</strong>{hint && <small>{hint}</small>}</div>
);

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: (T | [T, string])[] }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((it) => {
        const [v, l] = Array.isArray(it) ? it : [it, it];
        return <button key={v} role="tab" aria-selected={v === value} className={v === value ? "on" : ""} onClick={() => onChange(v)}>{l}</button>;
      })}
    </div>
  );
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: string | false }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>{empty ? <tr><td colSpan={head.length} className="empty">{empty}</td></tr> : children}</tbody>
      </table>
    </div>
  );
}

export const KV = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="kv">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
);

export const Conf = ({ v }: { v: number }) => (
  <span className={`conf ${v < 0.85 ? "low" : ""}`}><i><b style={{ width: `${v * 100}%` }} /></i>{Math.round(v * 100)}%</span>
);

export const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const fmtSize = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export const num = (n: number) => n.toLocaleString("en-US");
