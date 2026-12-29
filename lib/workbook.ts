import { Affiliate, currentClass, EngResult, Entry, live, PAGES, span, totals } from "./model";

export type Cell = string | number | { f: string; v: number };
export type Sheet = { name: string; cols: string[]; rows: Cell[][]; classes: (string | null)[]; totals?: Cell[] };
export type Mapping = { field: string; source: string; col: string };

export const colLetter = (i: number) => String.fromCharCode(65 + i);
export const cellValue = (c: Cell) => (typeof c === "object" ? c.v : c);

const TEMPLATES: Record<Affiliate, { band: string; takeoff: string; notes: string; bandCols: string[]; takeoffCols: string[] }> = {
  MPG: {
    band: "Station Band", takeoff: "Takeoff", notes: "Considerations",
    bandCols: ["Sheet", "Tract No.", "ROW No.", "Landowner", "Begin Sta", "End Sta", "Length (ft)", "Status"],
    takeoffCols: ["Sheet", "Category", "Description", "Begin Sta", "Quantity", "Unit", "Rule", "Status"],
  },
  "US Pipeline": {
    band: "Line List", takeoff: "Bid Quantities", notes: "Special Conditions",
    bandCols: ["Dwg Sheet", "Parcel ID", "Easement No.", "Owner Name", "Sta From", "Sta To", "Footage", "QA Flag"],
    takeoffCols: ["Dwg Sheet", "Work Item", "Item Detail", "Sta From", "Qty", "UOM", "Basis", "QA Flag"],
  },
};

export function mapping(a: Affiliate): { sheet: string; rows: Mapping[] }[] {
  const t = TEMPLATES[a];
  const status: [string, string] = ["AI confidence + estimator decision", "review.status"];
  const zip = (cols: string[], src: [string, string][]) => cols.map((col, i) => ({ col, source: src[i][0], field: src[i][1] }));
  return [
    { sheet: t.band, rows: zip(t.bandCols, [["PDF page", "page.sheet"], ["Ownership", "tract.tract"], ["Ownership", "tract.row"], ["Ownership", "tract.owner"], ["Station band", "tract.begin"], ["Station band", "tract.end"], ["Engineering engine (ENG-02)", "tract.end − tract.begin"], status]) },
    { sheet: t.takeoff, rows: zip(t.takeoffCols, [["PDF page", "page.sheet"], ["Engineering engine", "qty.category"], ["Feature detection", "qty.item"], ["Feature station", "feature.begin"], ["Engineering engine", "qty.value"], ["Engineering engine", "qty.unit"], ["Audit trail", "qty.rule"], status]) },
  ];
}

const statusOf = (e: Entry) => e.decision ?? currentClass(e);

export function buildWorkbook(a: Affiliate, es: Entry[], eng: EngResult): Sheet[] {
  const t = TEMPLATES[a];
  const sh = (e: Entry) => PAGES[e.page - 1].sheet;
  const tracts = live(es, "tract");
  const total = tracts.reduce((s, e) => { const r = span(e); return s + (r ? r[1] - r[0] : 0); }, 0);
  const q = eng.qtys.filter((x) => x.category !== "Pipeline length");

  const summary: Cell[][] = [
    ["Pipeline length", { f: `'${t.band}'!G${tracts.length + 2}`, v: total }, "ft"],
    ...totals(q).map((s, i): Cell[] => [s.category, { f: `SUMIF('${t.takeoff}'!B2:B${q.length + 1},A${i + 3},'${t.takeoff}'!E2:E${q.length + 1})`, v: s.qty }, s.unit]),
  ];

  const notes = live(es, "note");
  return [
    {
      name: t.band, cols: t.bandCols,
      rows: tracts.map((e) => { const r = span(e); const f = e.fields; return [sh(e), f.tract, f.row, f.owner, f.begin, f.end, r ? r[1] - r[0] : "", statusOf(e)]; }),
      classes: tracts.map(currentClass),
      totals: ["Total", "", "", "", "", "", { f: `SUM(G2:G${tracts.length + 1})`, v: total }, ""],
    },
    {
      name: t.takeoff, cols: t.takeoffCols,
      rows: q.map((x) => [sh(x.entry), x.category, x.item, x.entry.fields.begin, x.qty, x.unit, x.rule, statusOf(x.entry)]),
      classes: q.map((x) => currentClass(x.entry)),
    },
    { name: "Summary", cols: ["Category", "Total", "Unit"], rows: summary, classes: summary.map(() => null) },
    { name: t.notes, cols: ["Sheet", "Note", "Status"], rows: notes.map((e) => [sh(e), e.fields.text, statusOf(e)]), classes: notes.map(currentClass) },
    { name: "Exceptions", cols: ["Record ID", "Sheet", "Issue", "Status"], rows: eng.exceptions.map((x) => [x.entry.id, sh(x.entry), x.msg, "Failed"]), classes: eng.exceptions.map(() => "Failed") },
  ];
}

export const workbookName = (a: Affiliate, dwg: string) => `${a.replace(/\s+/g, "")}_Takeoff_${slug(dwg)}.xlsx`;
export const slug = (s: string) => s.trim().replace(/[^a-zA-Z0-9._-]+/g, "_") || "drawing";

/* ---------- download helpers ---------- */
export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function toCsv(rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    let s = String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

/* ---------- minimal .xlsx writer ---------- */
const xml = (s: string | number) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const STYLE: Record<string, number> = { "Auto-use": 2, Review: 3, Failed: 4 };

function sheetXml(s: Sheet) {
  const row = (cells: Cell[], r: number, st: number) =>
    `<row r="${r}">` + cells.map((c, i) => {
      const a = `r="${colLetter(i)}${r}" s="${st}"`;
      if (typeof c === "object") return `<c ${a}><f>${xml(c.f)}</f><v>${c.v}</v></c>`;
      if (typeof c === "number") return `<c ${a}><v>${c}</v></c>`;
      return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${xml(c)}</t></is></c>`;
    }).join("") + `</row>`;
  const body = [row(s.cols, 1, 1), ...s.rows.map((c, i) => row(c, i + 2, STYLE[s.classes[i] ?? ""] ?? 0)), ...(s.totals ? [row(s.totals, s.rows.length + 2, 1)] : [])].join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="${s.cols.length}" width="24" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`;
}

export function toXlsx(sheets: Sheet[]) {
  const H = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`;
  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const P = "http://schemas.openxmlformats.org/package/2006/relationships";
  const M = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const fill = (c: string) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf = (f: number, fillId = 0) => `<xf numFmtId="0" fontId="${f}" fillId="${fillId}" borderId="0" xfId="0" applyFont="1" applyFill="1"/>`;
  const files: Record<string, string> = {
    "[Content_Types].xml": `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${M}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${M}.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `${H}<Relationships xmlns="${P}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${xml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `${H}<Relationships xmlns="${P}">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${H}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("D9E1EA")}${fill("E3F4E8")}${fill("FDF0D5")}${fill("FADCDC")}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(1, 2)}${xf(0, 3)}${xf(0, 4)}${xf(0, 5)}</cellXfs></styleSheet>`,
  };
  sheets.forEach((s, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(s)));
  return zip(files);
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(b: Uint8Array) { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function zip(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let off = 0;
  const head = (sig: number, len: number) => { const d = new DataView(new ArrayBuffer(len)); d.setUint32(0, sig, true); return d; };
  for (const [n, content] of Object.entries(files)) {
    const name = enc.encode(n), data = enc.encode(content), crc = crc32(data);
    const fillCommon = (d: DataView, o: number) => {
      d.setUint16(o, 20, true); d.setUint16(o + 8, 0x21, true);
      d.setUint32(o + 10, crc, true); d.setUint32(o + 14, data.length, true); d.setUint32(o + 18, data.length, true); d.setUint16(o + 22, name.length, true);
    };
    const l = head(0x04034b50, 30); fillCommon(l, 4);
    const c = head(0x02014b50, 46); c.setUint16(4, 20, true); fillCommon(c, 6); c.setUint32(42, off, true);
    parts.push(new Uint8Array(l.buffer), name, data);
    central.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + data.length;
  }
  const size = central.reduce((s, b) => s + b.length, 0);
  const n = Object.keys(files).length;
  const e = head(0x06054b50, 22);
  e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(e.buffer)];
  const out = new Uint8Array(off + size + 22);
  let p = 0; for (const b of all) { out.set(b, p); p += b.length; }
  return out;
}
