export type Affiliate = "MPG" | "US Pipeline";
export type Project = { name: string; affiliate: Affiliate; drawingNo: string; estimator: string };
export type Box = [number, number, number, number];
export type Kind = "tract" | "feature" | "note" | "reference";
export type Confidence = "Auto-use" | "Review" | "Failed";
export type Decision = "Approved" | "Corrected" | "Rejected";
export type Fields = Record<string, string>;

export type Entry = {
  id: string;
  kind: Kind;
  page: number;
  source: "Native text" | "OCR" | "VLM";
  confidence: number;
  box: Box;
  at: [number, number]; // drawn station span on the sheet
  original: Fields;
  fields: Fields;
  decision?: Decision;
  comment?: string;
};

export type HistoryItem = { time: string; entryId: string; action: string; detail: string; by: string };

export type Page = { no: number; sheet: string; from: number; to: number; type: "Vector (selectable text)" | "Scanned (image)"; scale: number | null; textCount: number };

export const SHEET_W = 1000;
export const SHEET_H = 620;
export const X0 = 140;
export const X1 = 960;
export const BAND_Y = 370;
export const ROW_H = 38;
export const PIPE_Y = 200;

export const REGIONS: { name: string; box: Box; color: string; label: [number, number] }[] = [
  { name: "Station band (ribbon)", box: [40, BAND_Y, 920, ROW_H * 4], color: "#b86a2e", label: [40, BAND_Y + ROW_H * 4] },
  { name: "Plan view", box: [40, 80, 920, 270], color: "#1a3654", label: [820, 334] },
  { name: "Construction notes", box: [40, 30, 600, 40], color: "#1a3654", label: [640, 30] },
  { name: "Title block", box: [600, 545, 360, 50], color: "#b86a2e", label: [460, 579] },
];

export const LAYERS = ["ALIGN-CENTERLINE", "STATION-BAND", "ROW-PROPERTY", "TOPO-FEATURES", "ANNO-NOTES", "SURVEY-ARCHIVE"];

export const PAGES: Page[] = [
  { no: 1, sheet: "AS-101", from: 77000, to: 79000, type: "Vector (selectable text)", scale: 200, textCount: 412 },
  { no: 2, sheet: "AS-102", from: 79000, to: 81000, type: "Vector (selectable text)", scale: 200, textCount: 388 },
  { no: 3, sheet: "AS-103", from: 81000, to: 83000, type: "Scanned (image)", scale: null, textCount: 0 },
];

export const KIND_LABEL: Record<Kind, string> = {
  tract: "Ownership",
  feature: "Feature",
  note: "Special consideration",
  reference: "Drawing reference",
};

export const FIELD_DEFS: Record<Kind, { key: string; label: string; required: boolean }[]> = {
  tract: [
    { key: "owner", label: "Owner", required: true },
    { key: "tract", label: "Tract no.", required: true },
    { key: "row", label: "ROW no.", required: true },
    { key: "begin", label: "Begin station", required: true },
    { key: "end", label: "End station", required: true },
  ],
  feature: [
    { key: "name", label: "Feature name", required: true },
    { key: "type", label: "Feature type", required: true },
    { key: "begin", label: "Begin station", required: true },
    { key: "end", label: "End station", required: true },
    { key: "width", label: "Width (ft)", required: false },
  ],
  note: [{ key: "text", label: "Note", required: true }],
  reference: [
    { key: "sheet", label: "Sheet no.", required: true },
    { key: "ref", label: "Drawing reference", required: true },
  ],
};

export const FEATURE_TYPES = ["Road", "Wetland", "Water body", "HDD", "Foreign pipeline"];

export function fmtSta(n: number) {
  const r = Math.round(n);
  return `${Math.floor(r / 100)}+${String(r % 100).padStart(2, "0")}`;
}
export function parseSta(s: string | undefined): number | null {
  const m = /^\s*(\d{1,5})\+(\d{2})(?:\.(\d+))?\s*$/.exec(s ?? "");
  return m ? Number(m[1]) * 100 + Number(`${m[2]}.${m[3] ?? 0}`) : null;
}
export const xOf = (page: number, sta: number) => {
  const p = PAGES[page - 1];
  return X0 + ((sta - p.from) / (p.to - p.from)) * (X1 - X0);
};

let seq = 0;
function mk(prefix: string, kind: Kind, page: number, source: Entry["source"], confidence: number, at: [number, number], box: Box, fields: Fields): Entry {
  seq += 1;
  return { id: `${prefix}-${String(seq).padStart(2, "0")}`, kind, page, source, confidence, at, box, original: fields, fields: { ...fields } };
}
function tract(page: number, a: number, b: number, owner: string, t: string, row: string, conf: number, over: Fields = {}) {
  const x = xOf(page, a);
  return mk("OWN", "tract", page, page === 3 ? "OCR" : "Native text", conf, [a, b], [x, BAND_Y, xOf(page, b) - x, ROW_H * 4],
    { owner, tract: t, row, begin: fmtSta(a), end: fmtSta(b), ...over });
}
function feat(page: number, a: number, b: number, type: string, name: string, conf: number, width = "", over: Fields = {}) {
  const x = xOf(page, a);
  let box: Box = [x, 125, xOf(page, b) - x, 175];
  if (type === "HDD") box = [x, 235, box[2], 45];
  else if (type === "Water body") box[3] = 105;
  else if (type === "Foreign pipeline") box = [x - 6, 165, 12, 175];
  return mk("FTR", "feature", page, "VLM", conf, [a, b], box,
    { name, type, begin: fmtSta(a), end: fmtSta(b), width, ...over });
}
function note(page: number, text: string, conf: number) {
  return mk("NTE", "note", page, page === 3 ? "OCR" : "Native text", conf, [PAGES[page - 1].from, PAGES[page - 1].to], [40, 30, 600, 40], { text });
}
function ref(page: number, r: string, conf: number) {
  return mk("REF", "reference", page, page === 3 ? "OCR" : "Native text", conf, [PAGES[page - 1].from, PAGES[page - 1].to], [600, 545, 360, 50], { sheet: PAGES[page - 1].sheet, ref: r });
}

export const SEED: Entry[] = [
  tract(1, 77000, 77470, "Harold & June Becker", "TX-WC-014.000", "ROW-2291", 0.98),
  tract(1, 77470, 78310, "Kessler Family Trust", "TX-WC-015.000", "ROW-2292", 0.97),
  tract(1, 78310, 79000, "M. Alvarez", "TX-WC-016.000", "ROW-2293", 0.96),
  tract(2, 79000, 80050, "Pecan Hollow Ranch LLC", "TX-WC-017.000", "ROW-2294", 0.95),
  tract(2, 80050, 81000, "Dana Whitfield", "TX-WC-018.000", "ROW-2295", 0.93),
  tract(3, 81000, 81620, "Ruth 0konkwo", "TX-WC-019.000", "ROW-2296", 0.72),
  tract(3, 81620, 82400, "T. Lindqvist", "TX-WC-020.000", "", 0.81, { end: "824+0O" }),
  tract(3, 82400, 83000, "Cedar Flats Holdings", "TX-WC-021.000", "ROW-2298", 0.89),
  feat(1, 77450, 77510, "Road", "FM 1462", 0.96),
  feat(1, 77800, 77840, "Water body", "Willow Branch", 0.92),
  feat(1, 77700, 78000, "HDD", "Willow Branch HDD", 0.91),
  feat(1, 78500, 78820, "Wetland", "Wetland W-07", 0.88, "75"),
  feat(2, 79300, 79350, "Road", "County Road 48", 0.94),
  feat(2, 80200, 80202, "Foreign pipeline", "8in gas line", 0.9),
  feat(2, 80230, 80232, "Foreign pipeline", "12in crude line", 0.78),
  feat(2, 80260, 80262, "Foreign pipeline", "6in NGL line", 0.87),
  feat(3, 81200, 81560, "Wetland", "Wetland W-11", 0.74),
  feat(3, 81900, 82060, "Water body", "Dry Fork Creek", 0.86),
  feat(3, 82600, 82640, "Road", "Ranch access road", 0.63),
  feat(3, 81850, 82120, "HDD", "Dry Fork HDD", 0.82, "", { begin: "" }),
  note(1, "No construction 0700-0900 within 200 ft of FM 1462. Preserve existing fencing.", 0.97),
  note(2, "Hand dig within 24 in of foreign pipelines. Pothole all crossings.", 0.95),
  note(3, "Seasonal restriction Mar 1 - Jul 31: migratory b1rd nesting.", 0.69),
  ref(1, "See match line AS-100 / AS-102; DWG TY-204", 0.99),
  ref(2, "See match line AS-101 / AS-103; DWG TY-310", 0.99),
  ref(3, "See match line AS-102; DWG HDD-55", 0.9),
];

export function titleOf(e: Entry) {
  const f = e.fields;
  return f.owner || f.name || f.sheet || f.text || e.id;
}

export function issues(e: Entry, f: Fields = e.fields): string[] {
  const out: string[] = [];
  for (const d of FIELD_DEFS[e.kind]) {
    const v = (f[d.key] ?? "").trim();
    const req = d.required || (d.key === "width" && f.type === "Wetland");
    if (req && !v) out.push(`${d.label} is missing`);
    else if (v && (d.key === "begin" || d.key === "end") && parseSta(v) === null) out.push(`${d.label} "${v}" is not a valid station`);
    else if (v && d.key === "width" && !(Number(v) > 0)) out.push("Width must be a positive number");
    else if (v && d.key === "type" && !FEATURE_TYPES.includes(v)) out.push(`Unknown feature type "${v}"`);
  }
  const a = parseSta(f.begin), b = parseSta(f.end);
  if (a !== null && b !== null && b <= a) out.push("End station must be after begin station");
  return out;
}

export const THRESHOLD = 0.85;

/** Classification before review, based on the extracted values. */
export function initialClass(e: Entry): Confidence {
  if (issues(e, e.original).length) return "Failed";
  return e.confidence < THRESHOLD ? "Review" : "Auto-use";
}
/** Classification reflecting review decisions. */
export function currentClass(e: Entry): Confidence {
  if (issues(e).length) return "Failed";
  return e.decision ? "Auto-use" : initialClass(e);
}
export const needsReview = (e: Entry) => !e.decision && initialClass(e) !== "Auto-use";
export const live = (es: Entry[], kind: Kind) => es.filter((e) => e.kind === kind && e.decision !== "Rejected");

export function span(e: Entry): [number, number] | null {
  const a = parseSta(e.fields.begin), b = parseSta(e.fields.end);
  return a !== null && b !== null && b > a ? [a, b] : null;
}

export function relationships(es: Entry[]) {
  const fs = live(es, "feature").filter((e) => span(e));
  const ts = live(es, "tract").filter((e) => span(e));
  const out: { a: Entry; rel: string; b: Entry }[] = [];
  for (const a of fs) {
    const [s, t] = span(a)!;
    for (const tr of ts) {
      const [u, v] = span(tr)!;
      if (s < v && t > u) out.push({ a, rel: "lies within", b: tr });
    }
    if (a.fields.type === "HDD")
      for (const b of fs) {
        const [u, v] = span(b)!;
        if (b !== a && u >= s && v <= t) out.push({ a, rel: "passes beneath", b });
      }
  }
  const fl = fs.filter((e) => e.fields.type === "Foreign pipeline");
  fl.slice(1).forEach((b, i) => out.push({ a: b, rel: `runs parallel, ${span(b)![0] - span(fl[i])![0]} ft from`, b: fl[i] }));
  return out;
}

/* ---------- Engineering ---------- */
export type Rules = { tieIns: number; hddTieIns: number; proximity: number; roadAllow: number; waterAllow: number; hddFactor: number };

export const RULE_DEFS: { key: keyof Rules; task: string; name: string; desc: string; unit: string; step: number }[] = [
  { key: "hddFactor", task: "ENG-03", name: "HDD geometry factor", desc: "Multiplier on station distance for the curved HDD profile", unit: "×", step: 0.01 },
  { key: "tieIns", task: "ENG-04", name: "Tie-in welds per road crossing", desc: "Welds added for each road crossing", unit: "ea", step: 1 },
  { key: "hddTieIns", task: "ENG-04", name: "Tie-in welds per HDD", desc: "Welds added for each HDD", unit: "ea", step: 1 },
  { key: "proximity", task: "ENG-05", name: "Proximity grouping distance", desc: "Foreign pipelines within this distance count as one crossing", unit: "ft", step: 5 },
  { key: "roadAllow", task: "ENG-06", name: "Road crossing allowance", desc: "Added to each side of a road crossing", unit: "ft", step: 5 },
  { key: "waterAllow", task: "ENG-06", name: "Water crossing allowance", desc: "Added to each side of an open-cut water crossing", unit: "ft", step: 5 },
];
export const DEFAULT_RULES: Rules = { tieIns: 2, hddTieIns: 2, proximity: 50, roadAllow: 10, waterAllow: 20, hddFactor: 1.02 };

export type Qty = { id: string; entry: Entry; item: string; category: string; qty: number; unit: string; rule: string; input: string; formula: string };
export type EngResult = { qtys: Qty[]; exceptions: { entry: Entry; msg: string }[]; groups: Entry[][] };

export function compute(es: Entry[], r: Rules): EngResult {
  const qtys: Qty[] = [];
  const exceptions: EngResult["exceptions"] = [];
  const add = (entry: Entry, category: string, qty: number, unit: string, rule: string, input: string, formula: string, item = entry.fields.name || entry.fields.tract) =>
    qtys.push({ id: `${entry.id}-${qtys.length}`, entry, item, category, qty: Math.round(qty * 10) / 10, unit, rule, input, formula });

  for (const e of live(es, "tract")) {
    const s = span(e);
    if (!s) { issues(e).forEach((msg) => exceptions.push({ entry: e, msg })); continue; }
    add(e, "Pipeline length", s[1] - s[0], "ft", "ENG-02 Station distance", `${e.fields.end} − ${e.fields.begin}`, `${s[1]} − ${s[0]}`);
  }

  const feats: Entry[] = [];
  for (const e of live(es, "feature")) {
    const iss = issues(e);
    if (iss.length) iss.forEach((msg) => exceptions.push({ entry: e, msg }));
    else feats.push(e);
  }
  const hdds = feats.filter((e) => e.fields.type === "HDD").map((e) => ({ e, s: span(e)! }));
  const foreign: Entry[] = [];

  for (const e of feats) {
    const [a, b] = span(e)!;
    const d = b - a;
    const inp = `${e.fields.begin} to ${e.fields.end}`;
    const under = hdds.find((h) => a >= h.s[0] && b <= h.s[1]);
    switch (e.fields.type) {
      case "Road":
        add(e, "Road crossing", d + 2 * r.roadAllow, "ft", "ENG-06 Road crossing", `${inp}, allowance ${r.roadAllow} ft/side`, `${d} + 2 × ${r.roadAllow}`);
        add(e, "Tie-in welds", r.tieIns, "ea", "ENG-04 Road tie-ins", "1 road crossing", `1 × ${r.tieIns}`);
        break;
      case "Water body":
        if (under) add(e, "Water crossing (open cut)", 0, "ft", "ENG-06 Water crossing", `${inp}, covered by ${under.e.fields.name}`, "Carried in HDD footage");
        else add(e, "Water crossing (open cut)", d + 2 * r.waterAllow, "ft", "ENG-06 Water crossing", `${inp}, allowance ${r.waterAllow} ft/side`, `${d} + 2 × ${r.waterAllow}`);
        break;
      case "HDD":
        add(e, "HDD length", d * r.hddFactor, "ft", "ENG-03 HDD geometry", `${inp}, factor ${r.hddFactor}`, `${d} × ${r.hddFactor}`);
        add(e, "Tie-in welds", r.hddTieIns, "ea", "ENG-04 HDD tie-ins", "1 HDD", `1 × ${r.hddTieIns}`);
        break;
      case "Wetland":
        add(e, "Wetland length", d, "ft", "ENG-07 Wetland footage", inp, `${b} − ${a}`);
        add(e, "Wetland area", d * Number(e.fields.width), "sq ft", "ENG-07 Wetland area", `${inp}, width ${e.fields.width} ft`, `${d} × ${e.fields.width}`);
        break;
      default:
        foreign.push(e);
    }
  }
  foreign.sort((p, q) => span(p)![0] - span(q)![0]);
  const groups: Entry[][] = [];
  for (const e of foreign) {
    const g = groups[groups.length - 1];
    if (g && span(e)![0] - span(g[g.length - 1])![0] <= r.proximity) g.push(e);
    else groups.push([e]);
  }
  for (const g of groups) {
    add(g[0], "Foreign pipeline crossing", 1, "ea", "ENG-05 Proximity grouping", g.map((e) => `${e.fields.name} @ ${e.fields.begin}`).join(", "),
      `${g.length} line(s) within ${r.proximity} ft → 1 crossing`, g.length > 1 ? `Group of ${g.length} foreign lines` : g[0].fields.name);
  }
  return { qtys, exceptions, groups };
}

export function totals(qtys: Qty[]) {
  const m = new Map<string, { category: string; unit: string; qty: number; count: number }>();
  for (const q of qtys) {
    const t = m.get(q.category) ?? { category: q.category, unit: q.unit, qty: 0, count: 0 };
    t.qty = Math.round((t.qty + q.qty) * 10) / 10;
    t.count += 1;
    m.set(q.category, t);
  }
  return [...m.values()];
}

/* ---------- Accuracy ---------- */
const TRUTH: Record<string, Fields> = {
  "Ruth 0konkwo": { owner: "Ruth Okonkwo" },
  "T. Lindqvist": { row: "ROW-2297", end: "824+00" },
  "Cedar Flats Holdings": { owner: "Cedar Flats Holdings LP" },
  "Wetland W-11": { width: "75", end: "815+80" },
  "Dry Fork HDD": { begin: "818+50" },
  "Ranch access road": { end: "826+50" },
  "AS-103": { ref: "See match line AS-102 / AS-104; DWG HDD-55" },
  "Seasonal restriction Mar 1 - Jul 31: migratory b1rd nesting.": { text: "Seasonal restriction Mar 1 - Jul 31: migratory bird nesting." },
};
export function truthOf(e: Entry): Fields {
  const key = e.original.owner || e.original.name || e.original.sheet || e.original.text;
  return { ...e.original, ...(TRUTH[key] ?? {}) };
}

export type Cmp = { entry: Entry; field: string; expected: string; actual: string; result: "Correct" | "Incorrect" | "Missing" };
export function compare(es: Entry[], mode: "extracted" | "reviewed"): Cmp[] {
  return es.flatMap((e) => {
    const t = truthOf(e);
    const f = mode === "extracted" ? e.original : e.fields;
    return FIELD_DEFS[e.kind].filter((d) => t[d.key]).map((d) => {
      const actual = mode === "reviewed" && e.decision === "Rejected" ? "" : (f[d.key] ?? "").trim();
      const expected = t[d.key];
      return { entry: e, field: d.label, expected, actual, result: !actual ? "Missing" : actual === expected ? "Correct" : "Incorrect" } as Cmp;
    });
  });
}
export function score(c: Cmp[]) {
  const n = (r: Cmp["result"]) => c.filter((x) => x.result === r).length;
  const pct = (k: number) => (c.length ? Math.round((k / c.length) * 1000) / 10 : 0);
  return { total: c.length, correct: pct(n("Correct")), incorrect: pct(n("Incorrect")), missing: pct(n("Missing")) };
}

export const BENCHMARK = [
  { name: "Bluebeam alone", accuracy: 96, hours: 14, note: "Manual baseline" },
  { name: "OCR only", accuracy: 78, hours: 3.5, note: "Weak on structure" },
  { name: "VLM only", accuracy: 84, hours: 3, note: "Occasional station errors" },
  { name: "Combined (native + OCR + VLM)", accuracy: 93, hours: 2, note: "Best balance" },
];
