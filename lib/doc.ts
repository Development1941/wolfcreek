import { Project } from "./model";

export type Check = { name: string; ok: boolean; detail: string };
export type DocInput = { name: string; size: number; pages: number | null; sample: boolean; checks: Check[] };
export type Doc = DocInput & { id: string; jobId: string; createdAt: string };

export const SAMPLE_PROJECT: Project = { name: "Wolf Creek Lateral Expansion", affiliate: "MPG", drawingNo: "WC-24-AL-001", estimator: "Sample Estimator" };
export const JOB_STAGES = ["Queued", "PDF processing", "AI extraction", "Engineering rules"];

const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;

export function makeDoc(d: DocInput): Doc {
  return { ...d, id: uid(), jobId: `JOB-${uid().slice(0, 6).toUpperCase()}`, createdAt: new Date().toLocaleTimeString() };
}

export const SAMPLE_FILE: DocInput = {
  name: "WC-24-AL-001_Alignment_Sheets.pdf", size: 8_400_000, pages: 3, sample: true,
  checks: [
    { name: "File format", ok: true, detail: "PDF 1.7 header found" },
    { name: "File integrity", ok: true, detail: "File structure is complete" },
    { name: "Password protection", ok: true, detail: "Not encrypted" },
    { name: "Page count", ok: true, detail: "3 pages" },
  ],
};

/** Lightweight client-side checks standing in for the PyMuPDF validator. */
export async function inspectFile(file: File): Promise<DocInput> {
  const text = new TextDecoder("latin1").decode(await file.arrayBuffer());
  const ver = /%PDF-(\d\.\d)/.exec(text.slice(0, 1024));
  const base = { name: file.name, size: file.size, sample: false, pages: null };
  if (!ver) return { ...base, checks: [{ name: "File format", ok: false, detail: "This file is not a PDF" }] };
  const intact = text.slice(-2048).includes("%%EOF");
  const locked = /\/Encrypt\s*(\d+\s+\d+\s+R|<<)/.test(text);
  const counted = text.match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
  const compressed = text.includes("/ObjStm");
  const pages = counted && !compressed ? counted : null;
  const pagesOk = pages !== null || compressed;
  return {
    ...base, pages,
    checks: [
      { name: "File format", ok: true, detail: `PDF ${ver[1]} header found` },
      { name: "File integrity", ok: intact, detail: intact ? "End-of-file marker found" : "File appears truncated or corrupt" },
      { name: "Password protection", ok: !locked, detail: locked ? "File is encrypted" : "Not encrypted" },
      { name: "Page count", ok: pagesOk, detail: pages ? `${pages} page${pages > 1 ? "s" : ""}` : compressed ? "Compressed structure; backend would count pages" : "No pages found" },
    ],
  };
}

export const isValid = (d: DocInput) => d.checks.every((c) => c.ok);
