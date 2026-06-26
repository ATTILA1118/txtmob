import { CabinetType, CabinetFront, Material } from '../../lib/types';

interface Props {
  cabinet: CabinetType;
  showFront: boolean;
  corpColor?: string;
  frontColor?: string;
  corpMaterial?: Material | null;
  frontMaterial?: Material | null;
  className?: string;
}

function shadeColor(hex: string, amount: number): string {
  let r = 180, g = 170, b = 160;
  const m = hex.match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (m) {
    r = parseInt(m[1], 16);
    g = parseInt(m[2], 16);
    b = parseInt(m[3], 16);
  } else {
    const rgb = hex.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (rgb) { r = +rgb[1]; g = +rgb[2]; b = +rgb[3]; }
  }
  r = Math.max(0, Math.min(255, r + amount));
  g = Math.max(0, Math.min(255, g + amount));
  b = Math.max(0, Math.min(255, b + amount));
  return `rgb(${r},${g},${b})`;
}

const ANNO_COLOR = '#64748b';
const STROKE = '#334155';
const INNER_STROKE = '#94a3b8';

// Detect cabinet type from fronts layout
// A front is a "drawer" if its height is less than its width (landscape = sertar),
// otherwise it's a "door" (portrait/square = usa).
type CabinetKind = 'drawers' | 'door' | 'doors' | 'mixed' | 'empty';

function isFrontDrawer(f: CabinetFront): boolean {
  return f.height_mm < f.width_mm;
}

function detectKind(fronts: CabinetFront[], H: number): CabinetKind {
  if (fronts.length === 0) return 'empty';
  const allDrawers = fronts.every(isFrontDrawer);
  if (allDrawers) return 'drawers';
  if (fronts.length === 1) return 'door';
  return 'doors';
}

export default function CabinetSVG({
  cabinet, showFront, corpColor, frontColor, corpMaterial, frontMaterial, className,
}: Props) {
  const W = cabinet.width_mm;
  const H = cabinet.height_mm;
  const D = cabinet.depth_mm;

  if (!W || !H || !D) {
    return (
      <div className={`flex items-center justify-center bg-stone-100 rounded-2xl ${className ?? ''}`}>
        <p className="text-stone-400 text-sm">Dimensiuni indisponibile</p>
      </div>
    );
  }

  const SVG_W = 560;
  const SVG_H = 500;

  const MARGIN_LEFT = 70; // space for height annotation
  const MARGIN_TOP = 36;
  const MARGIN_BOTTOM = 56;
  const MARGIN_RIGHT = 20;

  // Side view width budget
  const SIDE_W_BUDGET = 110;

  // Front view area
  const frontViewMaxW = SVG_W - MARGIN_LEFT - SIDE_W_BUDGET - MARGIN_RIGHT - 32;
  const frontViewMaxH = SVG_H - MARGIN_TOP - MARGIN_BOTTOM;

  const scaleW = frontViewMaxW / W;
  const scaleH = frontViewMaxH / H;
  const scale = Math.min(scaleW, scaleH, 0.85);

  const fw = W * scale;
  const fh = H * scale;

  const frontX = MARGIN_LEFT;
  const frontY = MARGIN_TOP;

  // Side view
  const sideScale = scale * 0.65;
  const sw = D * sideScale;
  const sh = H * sideScale;
  const sideX = frontX + fw + 28;
  const sideY = frontY + (fh - sh) / 2;

  // Wall thickness in px (18mm PAL)
  const WALL = Math.max(3, 18 * scale);

  const corpFill = corpColor ?? '#d6cfc7';
  const corpDark = shadeColor(corpFill, -22);
  const corpLight = shadeColor(corpFill, 18);
  const frontFill = frontColor ?? '#f0ece6';
  const frontDark = shadeColor(frontFill, -18);
  const frontMid = shadeColor(frontFill, -8);

  const handleColor = '#7a6a5a';
  const handleHighlight = 'rgba(255,255,255,0.4)';

  const patId = `corp-${cabinet.id?.slice(0, 8) ?? 'x'}`;
  const frontPatId = `front-${cabinet.id?.slice(0, 8) ?? 'x'}`;

  // Sorted fronts
  const fronts: CabinetFront[] = [...(cabinet.cabinet_fronts ?? [])].sort(
    (a, b) => a.front_index - b.front_index
  );

  const kind = detectKind(fronts, H);

  // ── Build scaled front rectangles stacked top→bottom ──
  // Rules (real mm, scaled to px):
  //   - 1mm gap between front edge and carcass face (top, bottom, left, right)
  //   - 2mm gap between consecutive fronts
  const innerX = frontX + WALL;
  const innerY = frontY + WALL;
  const innerW = fw - 2 * WALL;
  const innerH = fh - 2 * WALL;

  const MARGIN_MM = 1; // front-to-carcass gap
  const GAP_MM = 2;    // front-to-front gap
  const MARGIN_PX = MARGIN_MM * scale;
  const GAP_PX = GAP_MM * scale;

  interface FrontRect {
    x: number; y: number; w: number; h: number;
    label: string; index: number;
  }

  const frontRects: FrontRect[] = [];

  if (fronts.length > 0) {
    if (kind === 'doors') {
      // Usi alaturate orizontal (side by side), gap 2mm intre ele, 1mm de carcasa
      let curX = frontX + MARGIN_PX;
      for (const f of fronts) {
        const fh_px = f.height_mm * scale;
        const fw_px = f.width_mm * scale;
        frontRects.push({
          x: curX, y: frontY + MARGIN_PX, w: fw_px, h: fh_px,
          label: f.label ?? '', index: f.front_index,
        });
        curX += fw_px + GAP_PX;
      }
    } else {
      // Sertare stacked vertical, gap 2mm intre ele, 1mm de carcasa
      let curY = frontY + MARGIN_PX;
      for (const f of fronts) {
        const fh_px = f.height_mm * scale;
        const fw_px = f.width_mm * scale;
        frontRects.push({
          x: frontX + MARGIN_PX, y: curY, w: fw_px, h: fh_px,
          label: f.label ?? '', index: f.front_index,
        });
        curY += fh_px + GAP_PX;
      }
    }
  } else if (cabinet.front_width_mm > 0 && cabinet.front_height_mm > 0) {
    // Legacy single front: 1mm margin from carcass face
    const fw_px = cabinet.front_width_mm * scale;
    const fh_px = cabinet.front_height_mm * scale;
    frontRects.push({
      x: frontX + MARGIN_PX,
      y: frontY + MARGIN_PX,
      w: fw_px, h: fh_px, label: 'Front', index: 0,
    });
  }

  // ── Interior drawer boxes (visible when !showFront) ──
  // Each drawer occupies the full inner width, same vertical position as its front
  const drawerBoxes = frontRects.map(fr => ({
    x: innerX,
    y: fr.y,
    w: innerW,
    h: fr.h,
    label: fr.label,
  }));

  // Shelves for door-type cabinets (non-drawer)
  const shelfPositions: number[] = [];
  if (kind !== 'drawers' && H > 600) {
    shelfPositions.push(innerY + innerH * 0.47);
  }
  if (kind !== 'drawers' && H > 1000) {
    shelfPositions.push(innerY + innerH * 0.72);
  }

  // Handle size
  const handleW = Math.min(innerW * 0.55, 72);
  const handleH = 5;

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      <defs>
        {/* Corp wood-grain texture */}
        <pattern id={patId} patternUnits="userSpaceOnUse" width="36" height="36">
          <rect width="36" height="36" fill={corpFill} />
          <line x1="0" y1="4" x2="36" y2="40" stroke={corpDark} strokeWidth="0.4" opacity="0.35" />
          <line x1="0" y1="16" x2="36" y2="52" stroke={corpDark} strokeWidth="0.3" opacity="0.2" />
          <line x1="0" y1="28" x2="36" y2="64" stroke={corpDark} strokeWidth="0.3" opacity="0.2" />
        </pattern>
        {/* Front texture */}
        <pattern id={frontPatId} patternUnits="userSpaceOnUse" width="50" height="50">
          <rect width="50" height="50" fill={frontFill} />
          <line x1="0" y1="6" x2="50" y2="56" stroke={frontDark} strokeWidth="0.45" opacity="0.28" />
          <line x1="0" y1="24" x2="50" y2="74" stroke={frontDark} strokeWidth="0.3" opacity="0.18" />
        </pattern>
        {/* Drop shadow */}
        <filter id={`shadow-${cabinet.id?.slice(0, 6)}`} x="-15%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="2" dy="5" stdDeviation="7" floodOpacity="0.14" />
        </filter>
        {/* Inner shadow for drawers */}
        <filter id={`inner-${cabinet.id?.slice(0, 6)}`} x="0" y="0" width="100%" height="100%">
          <feOffset dx="0" dy="2" />
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        {/* Dimension arrows */}
        <marker id={`arr-${cabinet.id?.slice(0, 6)}`} markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={ANNO_COLOR} />
        </marker>
        <marker id={`arrR-${cabinet.id?.slice(0, 6)}`} markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse">
          <path d="M0,0 L6,3 L0,6 Z" fill={ANNO_COLOR} />
        </marker>
      </defs>

      {/* Background */}
      <rect width={SVG_W} height={SVG_H} fill="#f8f7f5" rx="14" />
      {/* Subtle dot grid */}
      {Array.from({ length: 11 }, (_, col) =>
        Array.from({ length: 9 }, (_, row) => (
          <circle key={`${col}-${row}`} cx={26 + col * 48} cy={26 + row * 52} r="1.1" fill="#e5e0db" />
        ))
      )}

      {/* ── FRONT VIEW ── */}
      <g filter={`url(#shadow-${cabinet.id?.slice(0, 6)})`}>

        {/* Outer carcass body */}
        <rect x={frontX} y={frontY} width={fw} height={fh}
          fill={`url(#${patId})`} stroke={STROKE} strokeWidth="1.6" rx="1.5" />

        {/* Top panel */}
        <rect x={frontX} y={frontY} width={fw} height={WALL}
          fill={corpLight} stroke={STROKE} strokeWidth="1" />

        {/* Bottom panel */}
        <rect x={frontX} y={frontY + fh - WALL} width={fw} height={WALL}
          fill={corpDark} stroke={STROKE} strokeWidth="1" />

        {/* Left side edge highlight */}
        <line x1={frontX + 1} y1={frontY + WALL} x2={frontX + 1} y2={frontY + fh - WALL}
          stroke={corpLight} strokeWidth="1.5" opacity="0.5" />

        {/* ── INTERIOR (no front) ── */}
        {!showFront && (
          <g>
            {/* Interior background */}
            <rect x={innerX} y={innerY} width={innerW} height={innerH}
              fill="#e8e2dc" stroke={INNER_STROKE} strokeWidth="0.8" />

            {kind === 'drawers' && drawerBoxes.length > 0 ? (
              // Drawer boxes
              drawerBoxes.map((db, i) => (
                <g key={i}>
                  {/* Drawer carcass */}
                  <rect
                    x={db.x + 2} y={db.y + 2}
                    width={db.w - 4} height={db.h - 4}
                    fill={corpFill}
                    stroke={INNER_STROKE}
                    strokeWidth="1"
                    rx="1"
                  />
                  {/* Drawer bottom */}
                  <rect
                    x={db.x + 6} y={db.y + db.h - 10}
                    width={db.w - 12} height={8}
                    fill={corpDark}
                    opacity="0.5"
                  />
                  {/* Drawer inner shadow at top */}
                  <rect
                    x={db.x + 2} y={db.y + 2}
                    width={db.w - 4} height={Math.min(8, db.h * 0.15)}
                    fill="rgba(0,0,0,0.08)"
                    rx="1"
                  />
                  {/* Drawer slide rails (left and right) */}
                  <rect x={db.x + 2} y={db.y + 2} width={4} height={db.h - 4}
                    fill={corpDark} opacity="0.3" />
                  <rect x={db.x + db.w - 6} y={db.y + 2} width={4} height={db.h - 4}
                    fill={corpDark} opacity="0.3" />
                  {/* Label if present */}
                  {db.label && (
                    <text
                      x={db.x + db.w / 2} y={db.y + db.h / 2 + 4}
                      textAnchor="middle" fontSize="9" fill={ANNO_COLOR} fontWeight="500" opacity="0.7"
                    >
                      {db.label}
                    </text>
                  )}
                  {/* Separation line between drawers */}
                  {i < drawerBoxes.length - 1 && (
                    <line
                      x1={innerX} y1={db.y + db.h + GAP_PX / 2}
                      x2={innerX + innerW} y2={db.y + db.h + GAP_PX / 2}
                      stroke={INNER_STROKE} strokeWidth="1" strokeDasharray="3,2"
                    />
                  )}
                </g>
              ))
            ) : (
              // Door/shelf interior
              <>
                {shelfPositions.map((sy, i) => (
                  <g key={i}>
                    <rect x={innerX} y={sy} width={innerW} height={WALL * 0.9}
                      fill={corpFill} stroke={INNER_STROKE} strokeWidth="0.8" />
                    <rect x={innerX} y={sy} width={innerW} height={2}
                      fill={corpLight} opacity="0.5" />
                  </g>
                ))}
                {/* Interior top shadow */}
                <rect x={innerX} y={innerY} width={innerW} height={Math.min(14, innerH * 0.08)}
                  fill="rgba(0,0,0,0.07)" />
              </>
            )}
          </g>
        )}

        {/* ── FRONTS (with front) ── */}
        {showFront && frontRects.map((fr, i) => (
          <g key={i}>
            {/* Front panel */}
            <rect x={fr.x} y={fr.y} width={fr.w} height={fr.h}
              fill={`url(#${frontPatId})`}
              stroke={STROKE} strokeWidth="1.3"
              rx="1"
            />
            {/* Bevel - inner frame */}
            <rect
              x={fr.x + 4} y={fr.y + 4}
              width={fr.w - 8} height={fr.h - 8}
              fill="none"
              stroke={frontMid}
              strokeWidth="0.7"
              opacity="0.5"
              rx="0.5"
            />
            {/* Top highlight */}
            <rect x={fr.x + 1} y={fr.y + 1} width={fr.w - 2} height={3}
              fill="rgba(255,255,255,0.22)" rx="0.5" />
            {/* Handle - horizontal bar */}
            <rect
              x={fr.x + (fr.w - handleW) / 2}
              y={fr.y + fr.h - 14}
              width={handleW} height={handleH}
              rx="2.5"
              fill={handleColor}
              stroke={shadeColor(handleColor, -20)}
              strokeWidth="0.7"
            />
            {/* Handle highlight */}
            <rect
              x={fr.x + (fr.w - handleW) / 2 + 3}
              y={fr.y + fr.h - 13}
              width={handleW - 6} height={2}
              rx="1"
              fill={handleHighlight}
            />
          </g>
        ))}
      </g>

      {/* ── SIDE VIEW ── */}
      <g opacity="0.88">
        <rect x={sideX} y={sideY} width={sw} height={sh}
          fill={corpDark} stroke={STROKE} strokeWidth="1.2" rx="1" />
        {/* Interior dashed lines */}
        <line x1={sideX + WALL * 0.6} y1={sideY + WALL * 0.6}
          x2={sideX + sw - WALL * 0.6} y2={sideY + WALL * 0.6}
          stroke={INNER_STROKE} strokeWidth="0.7" strokeDasharray="3,2" />
        <line x1={sideX + WALL * 0.6} y1={sideY + sh - WALL * 0.6}
          x2={sideX + sw - WALL * 0.6} y2={sideY + sh - WALL * 0.6}
          stroke={INNER_STROKE} strokeWidth="0.7" strokeDasharray="3,2" />
        {/* Drawer separation lines in side view */}
        {kind === 'drawers' && frontRects.map((fr, i) => i < frontRects.length - 1 ? (
          <line key={i}
            x1={sideX + WALL * 0.6}
            y1={sideY + (fr.y - frontY) * (sh / fh) + fr.h * (sh / fh)}
            x2={sideX + sw - WALL * 0.6}
            y2={sideY + (fr.y - frontY) * (sh / fh) + fr.h * (sh / fh)}
            stroke={INNER_STROKE} strokeWidth="0.8" strokeDasharray="2,2"
          />
        ) : null)}
        <text x={sideX + sw / 2} y={sideY + sh + 14}
          textAnchor="middle" fontSize="8.5" fill={ANNO_COLOR} fontWeight="500">
          Secțiune lat.
        </text>
      </g>

      {/* ── DIMENSION ANNOTATIONS ── */}
      {/* Width (bottom) */}
      <DimLine
        x1={frontX} y1={frontY + fh + 18}
        x2={frontX + fw} y2={frontY + fh + 18}
        tick1={frontY + fh + 10} tick2={frontY + fh + 26}
        label={`${W} mm`} labelY={frontY + fh + 32}
        markerId={`arr-${cabinet.id?.slice(0, 6)}`}
        markerStartId={`arrR-${cabinet.id?.slice(0, 6)}`}
      />
      {/* Height (left) */}
      <DimLineV
        x={frontX - 18}
        y1={frontY} y2={frontY + fh}
        tick1={frontX - 10} tick2={frontX - 26}
        label={`${H} mm`}
        markerId={`arr-${cabinet.id?.slice(0, 6)}`}
        markerStartId={`arrR-${cabinet.id?.slice(0, 6)}`}
      />
      {/* Depth (below side view) */}
      <DimLine
        x1={sideX} y1={sideY + sh + 18}
        x2={sideX + sw} y2={sideY + sh + 18}
        tick1={sideY + sh + 10} tick2={sideY + sh + 26}
        label={`${D} mm`} labelY={sideY + sh + 32}
        markerId={`arr-${cabinet.id?.slice(0, 6)}`}
        markerStartId={`arrR-${cabinet.id?.slice(0, 6)}`}
      />

      {/* Height annotations for individual drawers (stacked) */}
      {kind === 'drawers' && frontRects.map((fr, i) => (
        <g key={i} opacity="0.75">
          <line
            x1={frontX + fw + 6} y1={fr.y}
            x2={frontX + fw + 6} y2={fr.y + fr.h}
            stroke={ANNO_COLOR} strokeWidth="0.8"
            markerEnd={`url(#arr-${cabinet.id?.slice(0, 6)})`}
            markerStart={`url(#arrR-${cabinet.id?.slice(0, 6)})`}
          />
          <text
            x={frontX + fw + 14} y={fr.y + fr.h / 2 + 4}
            fontSize="8.5" fill={ANNO_COLOR} fontWeight="600"
          >
            {fronts[i]?.height_mm} mm
          </text>
        </g>
      ))}
      {/* Width annotations for individual doors (side by side) */}
      {kind === 'doors' && frontRects.map((fr, i) => (
        <g key={i} opacity="0.75">
          <line
            x1={fr.x} y1={frontY + fh + 8}
            x2={fr.x + fr.w} y2={frontY + fh + 8}
            stroke={ANNO_COLOR} strokeWidth="0.8"
            markerEnd={`url(#arr-${cabinet.id?.slice(0, 6)})`}
            markerStart={`url(#arrR-${cabinet.id?.slice(0, 6)})`}
          />
          <text
            x={fr.x + fr.w / 2} y={frontY + fh + 20}
            textAnchor="middle" fontSize="8.5" fill={ANNO_COLOR} fontWeight="600"
          >
            {fronts[i]?.width_mm} mm
          </text>
        </g>
      ))}

      {/* Label */}
      <text x={frontX + fw / 2} y={frontY - 10}
        textAnchor="middle" fontSize="9.5" fill={ANNO_COLOR}
        fontWeight="600" letterSpacing="0.6">
        VEDERE FRONTALĂ
      </text>

      {/* Material legend */}
      <g>
        {corpMaterial && (
          <g>
            <rect x={MARGIN_LEFT} y={SVG_H - 34} width={11} height={11}
              fill={`url(#${patId})`} stroke={STROKE} strokeWidth="0.8" rx="2" />
            <text x={MARGIN_LEFT + 15} y={SVG_H - 25} fontSize="9" fill="#57534e" fontWeight="500">
              Corp: {corpMaterial.name}
            </text>
          </g>
        )}
        {frontMaterial && showFront && (
          <g>
            <rect x={MARGIN_LEFT} y={SVG_H - 18} width={11} height={11}
              fill={`url(#${frontPatId})`} stroke={STROKE} strokeWidth="0.8" rx="2" />
            <text x={MARGIN_LEFT + 15} y={SVG_H - 9} fontSize="9" fill="#57534e" fontWeight="500">
              Front: {frontMaterial.name}
            </text>
          </g>
        )}
      </g>

      {/* Code badge */}
      {cabinet.code && (
        <g>
          <rect x={SVG_W - 76} y={SVG_H - 34} width={68} height={20}
            fill="#1c1917" rx="5" opacity="0.72" />
          <text x={SVG_W - 42} y={SVG_H - 21}
            textAnchor="middle" fontSize="9" fill="white"
            fontWeight="700" letterSpacing="0.8">
            {cabinet.code}
          </text>
        </g>
      )}
    </svg>
  );
}

// ── Annotation helpers ──

interface DimLineProps {
  x1: number; y1: number; x2: number; y2: number;
  tick1: number; tick2: number;
  label: string; labelY: number;
  markerId: string; markerStartId: string;
}
function DimLine({ x1, y1, x2, y2, tick1, tick2, label, labelY, markerId, markerStartId }: DimLineProps) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={ANNO_COLOR} strokeWidth="1"
        markerEnd={`url(#${markerId})`} markerStart={`url(#${markerStartId})`} />
      <line x1={x1} y1={tick1} x2={x1} y2={tick2} stroke={ANNO_COLOR} strokeWidth="0.8" />
      <line x1={x2} y1={tick1} x2={x2} y2={tick2} stroke={ANNO_COLOR} strokeWidth="0.8" />
      <text x={(x1 + x2) / 2} y={labelY}
        textAnchor="middle" fontSize="10.5" fill={ANNO_COLOR} fontWeight="700">
        {label}
      </text>
    </g>
  );
}

interface DimLineVProps {
  x: number; y1: number; y2: number;
  tick1: number; tick2: number;
  label: string;
  markerId: string; markerStartId: string;
}
function DimLineV({ x, y1, y2, tick1, tick2, label, markerId, markerStartId }: DimLineVProps) {
  const cy = (y1 + y2) / 2;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2}
        stroke={ANNO_COLOR} strokeWidth="1"
        markerEnd={`url(#${markerId})`} markerStart={`url(#${markerStartId})`} />
      <line x1={tick1} y1={y1} x2={tick2} y2={y1} stroke={ANNO_COLOR} strokeWidth="0.8" />
      <line x1={tick1} y1={y2} x2={tick2} y2={y2} stroke={ANNO_COLOR} strokeWidth="0.8" />
      <text x={x - 8} y={cy + 4}
        textAnchor="middle" fontSize="10.5" fill={ANNO_COLOR} fontWeight="700"
        transform={`rotate(-90, ${x - 8}, ${cy})`}>
        {label}
      </text>
    </g>
  );
}
