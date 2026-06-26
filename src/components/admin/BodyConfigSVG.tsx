import { BodyConfig, CalculatedPiece } from '../../lib/types';

interface Props {
  config: BodyConfig;
  pieces: CalculatedPiece[];
}

const PIECE_COLORS: Record<string, { fill: string; stroke: string }> = {
  laterala_s: { fill: '#dbeafe', stroke: '#3b82f6' },
  fund:       { fill: '#fef3c7', stroke: '#f59e0b' },
  capac:      { fill: '#fed7aa', stroke: '#f97316' },
  legatura_o: { fill: '#ccfbf1', stroke: '#14b8a6' },
  legatura_v: { fill: '#ccfbf1', stroke: '#14b8a6' },
  polita:     { fill: '#dcfce7', stroke: '#22c55e' },
  spate:      { fill: '#f1f5f9', stroke: '#94a3b8' },
  sertar_corp:{ fill: '#ffe4e6', stroke: '#f43f5e' },
};

const PAD = 55;
const SECTION_GAP = 50;

export default function BodyConfigSVG({ config }: Props) {
  const {
    width_mm: W,
    height_mm: H,
    depth_mm: D,
    material_thickness_mm: T,
    strip_width_mm: SW,
    bottom_placement,
    top_type,
    back_material,
    back_pal_height_mm,
    shelf_count,
    drawer_count,
    front_strip_width_mm,
    back_strip_width_mm,
  } = config;

  // Scale so front view fits in ~280 x 300 px
  const maxW = 260;
  const maxH = 300;
  const scale = Math.min(maxW / W, maxH / H);

  const fw = W * scale;   // front view width
  const fh = H * scale;   // front view height
  const dd = D * scale;   // section depth
  const ft = T * scale;   // material thickness
  const sw = SW * scale;  // strip width
  const fsw = front_strip_width_mm * scale;
  const bsw = back_strip_width_mm * scale;

  const svgW = PAD * 2 + fw + SECTION_GAP + dd + 20;
  const svgH = PAD + fh + 55; // bottom margin for dimension + legend

  // Front view origin (top-left corner of cabinet outline)
  const ox = PAD;
  const oy = PAD;

  // Side section origin
  const sx = ox + fw + SECTION_GAP;
  const sy = oy;

  // ── Derived geometry ────────────────────────────────────────────────────────

  // Lateral height (from top of cabinet down, excluding fund if exterior)
  const latH = bottom_placement === 'exterior' ? fh - ft : fh;

  // Fund position & size
  const fundY = bottom_placement === 'exterior' ? oy + fh - ft : oy + fh - ft;
  const fundX = bottom_placement === 'exterior' ? ox          : ox + ft;
  const fundW = bottom_placement === 'exterior' ? fw          : fw - 2 * ft;

  // Inner cavity
  const innerX  = ox + ft;
  const innerW  = fw - 2 * ft;
  // Top of inner cavity (below capac/fasii)
  const cavityTop =
    top_type === 'capac'  ? oy + ft :
    top_type === 'fasii'  ? oy + sw :
    oy; // fasii_v: full height (no horizontal top piece)
  // Bottom of inner cavity (top surface of fund)
  const cavityBottom = fundY;
  const cavityH = cavityBottom - cavityTop;

  // ── Helper renderers ────────────────────────────────────────────────────────

  function lbl(x: number, y: number, text: string, small = false) {
    return (
      <text x={x} y={y} fontSize={small ? 7 : 9} fill="#1e293b" textAnchor="middle"
        dominantBaseline="middle" fontWeight="600">
        {text}
      </text>
    );
  }

  function dimW(x1: number, x2: number, y: number, text: string) {
    const my = y + 14;
    return (
      <g>
        <line x1={x1} y1={y} x2={x1} y2={my + 3} stroke="#64748b" strokeWidth="0.5" strokeDasharray="2,2" />
        <line x1={x2} y1={y} x2={x2} y2={my + 3} stroke="#64748b" strokeWidth="0.5" strokeDasharray="2,2" />
        <line x1={x1} y1={my} x2={x2} y2={my} stroke="#64748b" strokeWidth="0.8" />
        <line x1={x1} y1={my - 3} x2={x1} y2={my + 3} stroke="#64748b" strokeWidth="0.8" />
        <line x1={x2} y1={my - 3} x2={x2} y2={my + 3} stroke="#64748b" strokeWidth="0.8" />
        <text x={(x1 + x2) / 2} y={my + 10} fontSize="8" fill="#475569" textAnchor="middle">{text}</text>
      </g>
    );
  }

  function dimH(x: number, y1: number, y2: number, text: string, side: 'left' | 'right' = 'left') {
    const off = side === 'left' ? -16 : 16;
    const mx = x + off;
    return (
      <g>
        <line x1={x} y1={y1} x2={mx} y2={y1} stroke="#64748b" strokeWidth="0.5" strokeDasharray="2,2" />
        <line x1={x} y1={y2} x2={mx} y2={y2} stroke="#64748b" strokeWidth="0.5" strokeDasharray="2,2" />
        <line x1={mx} y1={y1} x2={mx} y2={y2} stroke="#64748b" strokeWidth="0.8" />
        <line x1={mx - 3} y1={y1} x2={mx + 3} y2={y1} stroke="#64748b" strokeWidth="0.8" />
        <line x1={mx - 3} y1={y2} x2={mx + 3} y2={y2} stroke="#64748b" strokeWidth="0.8" />
        <text
          x={mx + (side === 'left' ? -3 : 3)}
          y={(y1 + y2) / 2}
          fontSize="8"
          fill="#475569"
          textAnchor="middle"
          dominantBaseline="middle"
          transform={`rotate(-90, ${mx + (side === 'left' ? -3 : 3)}, ${(y1 + y2) / 2})`}
        >{text}</text>
      </g>
    );
  }

  const C = PIECE_COLORS;

  return (
    <svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      className="w-full"
      style={{ maxHeight: 440 }}
    >
      {/* ── SECTION LABELS ─────────────────────────────────────────────────── */}
      <text x={ox + fw / 2} y={oy - 12} fontSize="9" fill="#64748b" textAnchor="middle" fontWeight="600" letterSpacing="0.5">VEDERE FRONTALA</text>
      <text x={sx + dd / 2} y={sy - 12} fontSize="9" fill="#64748b" textAnchor="middle" fontWeight="600" letterSpacing="0.5">SECTIUNE LATERALA</text>

      {/* ════════════════════════════════════════════════════════════════════
          FRONT VIEW
      ════════════════════════════════════════════════════════════════════ */}

      {/* LATERALE */}
      <rect x={ox}          y={oy} width={ft} height={latH} fill={C.laterala_s.fill} stroke={C.laterala_s.stroke} strokeWidth="1" />
      {lbl(ox + ft / 2, oy + latH / 2, 'LS')}
      <rect x={ox + fw - ft} y={oy} width={ft} height={latH} fill={C.laterala_s.fill} stroke={C.laterala_s.stroke} strokeWidth="1" />
      {lbl(ox + fw - ft / 2, oy + latH / 2, 'LD')}

      {/* FUND */}
      <rect x={fundX} y={fundY} width={fundW} height={ft} fill={C.fund.fill} stroke={C.fund.stroke} strokeWidth="1" />
      {lbl(fundX + fundW / 2, fundY + ft / 2, 'F')}

      {/* TOP: CAPAC */}
      {top_type === 'capac' && (
        <>
          <rect x={innerX} y={oy} width={innerW} height={ft} fill={C.capac.fill} stroke={C.capac.stroke} strokeWidth="1" />
          {lbl(innerX + innerW / 2, oy + ft / 2, 'C')}
        </>
      )}

      {/* TOP: 2 FASII ORIZONTALE - in vedere frontala se vede doar fasie fata */}
      {top_type === 'fasii' && (
        <>
          <rect x={innerX} y={oy} width={innerW} height={sw} fill={C.legatura_o.fill} stroke={C.legatura_o.stroke} strokeWidth="1" />
          {lbl(innerX + innerW / 2, oy + sw / 2, 'Fasie')}
        </>
      )}

      {/* TOP: FASII VERTICALE (chiuveta) - fata si spate vizibile ca dreptunghiuri sus */}
      {top_type === 'fasii_v' && (
        <>
          {/* fasie verticala fata (culoare solida) */}
          <rect x={innerX} y={oy} width={fsw} height={latH}
            fill={C.legatura_v.fill} stroke={C.legatura_v.stroke} strokeWidth="1" />
          {lbl(innerX + fsw / 2, oy + latH / 2, 'FV-F', true)}
          {/* fasie verticala spate (hasurata - nu se vede din fata, e in spate) */}
          <rect x={ox + fw - ft - bsw} y={oy} width={bsw} height={latH}
            fill={C.legatura_v.fill} stroke={C.legatura_v.stroke} strokeWidth="1"
            strokeDasharray="4,2" opacity="0.5" />
          {lbl(ox + fw - ft - bsw / 2, oy + latH / 2, 'FV-S', true)}
        </>
      )}

      {/* POLITE */}
      {shelf_count > 0 && cavityH > 0 && (() => {
        const spacing = cavityH / (shelf_count + 1);
        return Array.from({ length: shelf_count }).map((_, i) => {
          const sy_shelf = cavityTop + spacing * (i + 1);
          const shelfThickness = Math.max(ft * 0.7, 3);
          return (
            <g key={i}>
              <rect
                x={innerX + 2} y={sy_shelf - shelfThickness / 2}
                width={innerW - 4} height={shelfThickness}
                fill={C.polita.fill} stroke={C.polita.stroke} strokeWidth="0.8"
              />
              {lbl(innerX + innerW / 2, sy_shelf, `P${i + 1}`, true)}
            </g>
          );
        });
      })()}

      {/* SERTARE */}
      {drawer_count > 0 && cavityH > 0 && (() => {
        const dH = cavityH / drawer_count;
        return Array.from({ length: drawer_count }).map((_, i) => {
          const dy = cavityTop + dH * i;
          return (
            <g key={i}>
              <rect
                x={innerX + 2} y={dy + 2} width={innerW - 4} height={dH - 4}
                fill={C.sertar_corp.fill} stroke={C.sertar_corp.stroke} strokeWidth="0.8" rx="2"
              />
              {lbl(innerX + innerW / 2, dy + dH / 2, `S${i + 1}`, true)}
            </g>
          );
        });
      })()}

      {/* DIMENSION LINES - FRONT */}
      {dimW(ox, ox + fw, oy + fh + 2, `${W} mm`)}
      {dimH(ox, oy, oy + fh, `${H} mm`, 'left')}

      {/* ════════════════════════════════════════════════════════════════════
          SIDE SECTION VIEW (looking from right → left)
          X axis = depth (front=left, back=right)
          Y axis = height (top=top, bottom=bottom)
      ════════════════════════════════════════════════════════════════════ */}

      {/* LATERAL in sectiune = se vede ca dreptunghi ft lat pe front */}
      <rect x={sx} y={sy} width={ft} height={latH}
        fill={C.laterala_s.fill} stroke={C.laterala_s.stroke} strokeWidth="1" opacity="0.6" />

      {/* FUND in sectiune */}
      {bottom_placement === 'exterior' ? (
        <rect x={sx} y={sy + fh - ft} width={dd} height={ft}
          fill={C.fund.fill} stroke={C.fund.stroke} strokeWidth="1" />
      ) : (
        <rect x={sx + ft} y={sy + fh - ft} width={dd - 2 * ft} height={ft}
          fill={C.fund.fill} stroke={C.fund.stroke} strokeWidth="1" />
      )}

      {/* SPATE HDF in sectiune - linie subtire la dreapta */}
      {back_material === 'hdf' && (
        <rect x={sx + dd - 2.5} y={sy} width={2.5} height={latH}
          fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.8" />
      )}

      {/* SPATE PAL partial in sectiune */}
      {back_material === 'pal' && back_pal_height_mm > 0 && (
        <rect
          x={sx + dd - ft}
          y={sy + fh - ft - back_pal_height_mm * scale}
          width={ft} height={back_pal_height_mm * scale}
          fill={C.fund.fill} stroke={C.fund.stroke} strokeWidth="0.8"
        />
      )}

      {/* TOP in sectiune */}
      {top_type === 'capac' && (
        <rect x={sx + ft} y={sy} width={dd - 2 * ft} height={ft}
          fill={C.capac.fill} stroke={C.capac.stroke} strokeWidth="1" />
      )}

      {top_type === 'fasii' && (
        <>
          {/* fasie fata */}
          <rect x={sx} y={sy} width={sw} height={ft}
            fill={C.legatura_o.fill} stroke={C.legatura_o.stroke} strokeWidth="1" />
          {lbl(sx + sw / 2, sy + ft / 2, 'FF', true)}
          {/* fasie spate (dashed) */}
          <rect x={sx + dd - sw} y={sy} width={sw} height={ft}
            fill={C.legatura_o.fill} stroke={C.legatura_o.stroke} strokeWidth="1" strokeDasharray="3,2" opacity="0.7" />
          {lbl(sx + dd - sw / 2, sy + ft / 2, 'FS', true)}
        </>
      )}

      {top_type === 'fasii_v' && (
        <>
          {/* fasie verticala fata - in sectiune se vede ca o bara verticala la fata */}
          <rect x={sx} y={sy} width={ft} height={latH}
            fill={C.legatura_v.fill} stroke={C.legatura_v.stroke} strokeWidth="1" opacity="0.8" />
          {/* fasie verticala spate - bara la spate */}
          <rect x={sx + dd - ft} y={sy} width={ft} height={latH}
            fill={C.legatura_v.fill} stroke={C.legatura_v.stroke} strokeWidth="1" strokeDasharray="3,2" opacity="0.6" />
        </>
      )}

      {/* POLITA in sectiune */}
      {shelf_count > 0 && cavityH > 0 && (() => {
        const cavTopSection = top_type === 'capac' ? sy + ft : top_type === 'fasii' ? sy + ft : sy;
        const cavBotSection = bottom_placement === 'exterior' ? sy + fh - ft : sy + fh - ft;
        const cavHSection = cavBotSection - cavTopSection;
        const spacing = cavHSection / (shelf_count + 1);
        return Array.from({ length: shelf_count }).map((_, i) => {
          const shY = cavTopSection + spacing * (i + 1);
          const shT = Math.max(ft * 0.7, 3);
          return (
            <rect key={i}
              x={sx + ft + 1} y={shY - shT / 2}
              width={dd - 2 * ft - 2} height={shT}
              fill={C.polita.fill} stroke={C.polita.stroke} strokeWidth="0.8"
            />
          );
        });
      })()}

      {/* DIMENSION LINES - SECTION */}
      {dimW(sx, sx + dd, sy + fh + 2, `${D} mm`)}
      {dimH(sx + dd, sy, sy + fh, `${H} mm`, 'right')}

      {/* ── LEGENDA ─────────────────────────────────────────────────────────── */}
      <g transform={`translate(${PAD}, ${svgH - 22})`}>
        {([
          { ...C.laterala_s, label: 'Lateral' },
          { ...C.fund,        label: 'Fund/Capac' },
          { ...C.legatura_o,  label: 'Legatura' },
          { ...C.polita,      label: 'Polita' },
          { ...C.sertar_corp, label: 'Sertar' },
        ] as { fill: string; stroke: string; label: string }[]).map((item, i) => (
          <g key={i} transform={`translate(${i * 90}, 0)`}>
            <rect width={9} height={9} rx="1.5" fill={item.fill} stroke={item.stroke} strokeWidth="0.8" />
            <text x={12} y={7} fontSize="7.5" fill="#64748b">{item.label}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}
