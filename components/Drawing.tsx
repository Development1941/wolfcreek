"use client";
import { BAND_Y, Box, Entry, fmtSta, LAYERS, PAGES, PIPE_Y, REGIONS, ROW_H, SEED, SHEET_H, SHEET_W, truthOf, X0, X1, xOf } from "@/lib/model";
import { useApp } from "./ui";

type Props = { page: number; regions?: boolean; highlight?: Box; crop?: Box; grid?: boolean; onPick?: (e: Entry) => void };

const FILL: Record<string, string> = { Road: "#d7d1c6", "Water body": "#c9d5e2", Wetland: "#e4ddd2", HDD: "#b86a2e", "Foreign pipeline": "#1a3654" };

export default function Drawing({ page, regions, highlight, crop, grid, onPick }: Props) {
  const { s } = useApp();
  const p = PAGES[page - 1];
  const scanned = p.type.startsWith("Scanned");
  const show = (i: number) => scanned || !s.hidden.includes(LAYERS[i]);
  const items = SEED.filter((e) => e.page === page);
  const tracts = items.filter((e) => e.kind === "tract");
  const feats = items.filter((e) => e.kind === "feature").sort((a, b) => Number(a.original.type === "HDD") - Number(b.original.type === "HDD"));
  const note = truthOf(items.find((e) => e.kind === "note")!);
  const ref = truthOf(items.find((e) => e.kind === "reference")!);
  const vb = crop ? crop.join(" ") : `0 0 ${SHEET_W} ${SHEET_H}`;
  const ink = "#1a3654";
  const copper = "#b86a2e";
  const paper = "#f6f3ec";

  return (
    <svg viewBox={vb} className={`drawing ${crop ? "crop" : ""}`} role="img" aria-label={`Sample alignment sheet ${p.sheet}`}>
      <rect width={SHEET_W} height={SHEET_H} fill={scanned ? paper : "#fff"} />
      <g opacity={scanned ? 0.82 : 1} fontFamily="Arial, sans-serif" fill={ink} fontSize={11}>
        <rect x={14} y={14} width={972} height={592} fill="none" stroke={ink} strokeWidth={2} />
        {!scanned && !s.hidden.includes(LAYERS[5]) && (
          <path d={`M40 330 Q 250 280 420 330 T 960 320`} fill="none" stroke="#1a3654" strokeOpacity={0.35} strokeDasharray="6 5" />
        )}
        {show(4) && (
          <g>
            <text x={44} y={46} fontWeight={700}>SPECIAL CONSIDERATIONS</text>
            <text x={44} y={63}>{note.text}</text>
            <path d="M 930 40 l 8 24 l -8 -6 l -8 6 z" fill={ink} /><text x={934} y={38} textAnchor="middle" fontSize={9}>N</text>
          </g>
        )}
        {show(2) && tracts.slice(1).map((e) => {
          const x = xOf(page, e.at[0]);
          return <path key={e.id} d={`M${x - 18} 85 L${x} ${PIPE_Y} L${x} 350`} stroke={copper} strokeDasharray="10 4 2 4" fill="none" />;
        })}
        {show(3) && feats.map((e, i) => {
          const { type, name } = truthOf(e);
          const a = xOf(page, e.at[0]), b = xOf(page, e.at[1]), m = (a + b) / 2;
          const foreign = type === "Foreign pipeline";
          const ly = type === "HDD" ? 272 : foreign ? 100 + i * 20 : 112;
          return (
            <g key={e.id}>
              {type === "HDD" ? <path d={`M${a} ${PIPE_Y} Q${m} ${PIPE_Y + 90} ${b} ${PIPE_Y}`} fill="none" stroke={FILL.HDD} strokeWidth={3} strokeDasharray="7 4" />
                : foreign ? <path d={`M${a + 4} ${ly} L${a - 4} 345`} stroke={FILL[type]} strokeWidth={2} strokeDasharray="5 3" />
                : type === "Wetland" ? <ellipse cx={m} cy={PIPE_Y} rx={(b - a) / 2} ry={60} fill={FILL[type]} stroke={copper} />
                : <path d={`M${a + 12} 125 L${b + 12} 125 L${b - 12} 300 L${a - 12} 300 Z`} fill={FILL[type]} stroke={type === "Road" ? ink : copper} />}
              <text x={foreign ? a + 14 : m} y={ly} textAnchor={foreign ? "start" : "middle"} fontWeight={600}>{name}</text>
            </g>
          );
        })}
        {show(0) && (
          <g>
            <line x1={X0} x2={X1} y1={PIPE_Y} y2={PIPE_Y} stroke={copper} strokeWidth={3} />
            {[0, 500, 1000, 1500, 2000].map((o) => {
              const x = xOf(page, p.from + o);
              return <g key={o}><line x1={x} x2={x} y1={PIPE_Y - 7} y2={PIPE_Y + 7} stroke={ink} /><text x={x} y={PIPE_Y + 22} textAnchor={o === 2000 ? "end" : "middle"} fontSize={10} stroke="#fff" strokeWidth={3} paintOrder="stroke">{fmtSta(p.from + o)}</text></g>;
            })}
            <text x={X0 - 8} y={PIPE_Y + 4} textAnchor="end" fontSize={10} fill={copper}>PROP. 24" C/L</text>
          </g>
        )}
        {show(1) && (
          <g>
            {["OWNER", "TRACT NO.", "ROW NO.", "STATION"].map((l, r) => (
              <g key={l}>
                <rect x={40} y={BAND_Y + r * ROW_H} width={920} height={ROW_H} fill="none" stroke={ink} />
                <text x={46} y={BAND_Y + r * ROW_H + 23} fontWeight={700} fontSize={10}>{l}</text>
              </g>
            ))}
            <line x1={X0} x2={X0} y1={BAND_Y} y2={BAND_Y + ROW_H * 4} stroke={ink} />
            {tracts.map((e) => {
              const f = truthOf(e), a = xOf(page, e.at[0]), b = xOf(page, e.at[1]);
              return [f.owner, f.tract, f.row, `${f.begin} – ${f.end}`].map((v, r) => (
                <g key={e.id + r}>
                  <line x1={b} x2={b} y1={BAND_Y + r * ROW_H} y2={BAND_Y + (r + 1) * ROW_H} stroke={ink} />
                  {grid && <rect x={a + 3} y={BAND_Y + r * ROW_H + 3} width={b - a - 6} height={ROW_H - 6} fill={copper} fillOpacity={0.1} stroke={copper} strokeDasharray="4 3" />}
                  <text x={(a + b) / 2} y={BAND_Y + r * ROW_H + 23} textAnchor="middle">{v}</text>
                </g>
              ));
            })}
          </g>
        )}
        <text x={44} y={575}>{p.scale ? `SCALE: 1" = ${p.scale}'` : "SCALE: (illegible)"}</text>
        <rect x={600} y={545} width={360} height={50} fill="none" stroke={ink} />
        <text x={608} y={563} fontWeight={700}>{ref.sheet} · {s.project.drawingNo}</text>
        <text x={952} y={563} textAnchor="end">{s.project.affiliate}</text>
        <text x={608} y={584}>{ref.ref} · {page} of 3</text>
      </g>
      {regions && REGIONS.map((r) => (
        <g key={r.name}>
          <rect x={r.box[0]} y={r.box[1]} width={r.box[2]} height={r.box[3]} fill={r.color} fillOpacity={0.08} stroke={r.color} strokeWidth={2.5} strokeDasharray="8 5" />
          <rect x={r.label[0]} y={r.label[1]} width={140} height={16} fill={r.color} />
          <text x={r.label[0] + 6} y={r.label[1] + 12} fill="#fff" fontSize={11}>{r.name}</text>
        </g>
      ))}
      {onPick && items.map((e) => (
        <rect key={e.id} className="pick" x={e.box[0]} y={e.box[1]} width={e.box[2]} height={e.box[3]} onClick={() => onPick(e)}>
          <title>{e.id}</title>
        </rect>
      ))}
      {highlight && <rect className="hl" x={highlight[0] - 5} y={highlight[1] - 5} width={highlight[2] + 10} height={highlight[3] + 10} fill={copper} fillOpacity={0.18} stroke={copper} strokeWidth={3} pointerEvents="none" />}
    </svg>
  );
}
