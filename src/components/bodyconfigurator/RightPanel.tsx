import { useState, useRef, useCallback, useEffect } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronRight, List, Layers, Table2, Palette, Search } from 'lucide-react';
import {
  BodyV2Config, FrontZone, FrontOrientation, FrontType, FrontArea,
  InteriorElement, InteriorElementType, CornerJoint,
  DrawerFrontType, MaterialDecorSlot, Material,
} from '../../lib/types';
import { BodyV2Piece } from '../../lib/types';
import {
  calculateBodyV2Pieces, calcShelfPositions, defaultFrontArea,
  calcStructuralZones, StructuralZone,
  calcBlumRailLength, defaultDrawerElement, defaultFixedFaceElement,
} from '../../lib/bodyV2Calculator';
import { supabase } from '../../lib/supabase';

interface Props {
  config: BodyV2Config;
  onChange: (cfg: BodyV2Config) => void;
}

type RightTab = 'fronturi' | 'interior' | 'materiale' | 'rezultat';

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── Shared primitives ────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-xs text-stone-500 shrink-0 w-32">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function NumInput({ value, onChange, min = 0, max = 9999, unit = 'mm' }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; unit?: string;
}) {
  const [local, setLocal] = useState(String(value));
  const [focused, setFocused] = useState(false);
  return (
    <div className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        value={focused ? local : String(value)}
        onChange={e => {
          setLocal(e.target.value);
          const n = parseFloat(e.target.value);
          if (!isNaN(n) && n >= min && n <= max) onChange(n);
        }}
        onFocus={e => { setLocal(String(value)); setFocused(true); e.target.select(); }}
        onBlur={() => {
          setFocused(false);
          const n = parseFloat(local);
          const c = isNaN(n) ? min : Math.min(max, Math.max(min, n));
          onChange(c); setLocal(String(c));
        }}
        className="w-full border border-stone-200 rounded px-2 py-1 text-xs font-mono text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-amber-400"
      />
      {unit && <span className="text-xs text-stone-400 shrink-0">{unit}</span>}
    </div>
  );
}

function Sel<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  return (
    <select value={value} onChange={e => onChange(e.target.value as T)}
      className="w-full border border-stone-200 rounded px-2 py-1 text-xs text-stone-800 bg-white focus:outline-none focus:ring-1 focus:ring-amber-400">
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

// ─── StructuralDropPreview ────────────────────────────────────────────────────
// SVG that shows the cabinet cross-section with structural zones.
// Highlights zones on hover and fires onDropZone when a drag is dropped.

type DropMode = 'front' | 'interior' | null;

interface StructuralDropPreviewProps {
  config: BodyV2Config;
  dropMode: DropMode;
  hoveredZoneId: string | null;
  onHoverZone: (id: string | null) => void;
  onDropZone: (zone: StructuralZone) => void;
  // For front tab: overlay of existing front zones
  frontZoneRects?: FrontZoneRect[];
  selectedFrontZoneId?: string | null;
  onSelectFrontZone?: (id: string) => void;
}

interface FrontZoneRect {
  id: string;
  // normalized 0-1 coords relative to cabinet
  x: number; y: number; w: number; h: number;
  isLeaf: boolean;
  frontType: FrontType;
  wMm: number; // actual front width in mm (after gaps)
  hMm: number; // actual front height in mm (after gaps)
}

const FRONT_TYPE_COLOR: Record<FrontType, string> = {
  applied: '#fbbf24',
  inset:   '#34d399',
  open:    '#e2e8f0',
};

// SVG coords normalized [0,1] relative to cabinet.
// outerMmW/H = exterior zone size in mm (for applied), innerMmW/H = interior zone size in mm (for inset).
// Sub-zones split the normalized outer area; mm sizes propagate proportionally.
function computeFrontZoneRects(
  zone: FrontZone,
  id: string,
  left: number, bottom: number, right: number, top: number,
  gaps: BodyV2Config['gaps'],
  outerMmW: number, outerMmH: number,
  innerMmW: number, innerMmH: number,
  cabinetW: number, cabinetH: number,
): FrontZoneRect[] {
  const rects: FrontZoneRect[] = [];

  if (zone.sub_zones.length === 0) {
    const eL = zone.ext_left_mm   ?? 0;
    const eR = zone.ext_right_mm  ?? 0;
    const eT = zone.ext_top_mm    ?? 0;
    const eB = zone.ext_bottom_mm ?? 0;

    const availMmW = (zone.front_type === 'applied' ? outerMmW : innerMmW) + eL + eR;
    const availMmH = (zone.front_type === 'applied' ? outerMmH : innerMmH) + eT + eB;
    const wMm = availMmW - gaps.left_mm - gaps.right_mm;
    const hMm = availMmH - gaps.top_mm  - gaps.bottom_mm;
    if (wMm > 0 && hMm > 0) {
      const gL  = gaps.left_mm   / cabinetW;
      const gR  = gaps.right_mm  / cabinetW;
      const gT  = gaps.top_mm    / cabinetH;
      const gB  = gaps.bottom_mm / cabinetH;
      const extL = eL / cabinetW;
      const extR = eR / cabinetW;
      const extT = eT / cabinetH;
      const extB = eB / cabinetH;
      const w = (right - left) + extL + extR - gL - gR;
      const h = (top - bottom) + extT + extB - gT - gB;
      rects.push({ id, x: left - extL + gL, y: bottom - extB + gB, w, h, isLeaf: true, frontType: zone.front_type, wMm: Math.round(wMm), hMm: Math.round(hMm) });
    }
    return rects;
  }

  rects.push({ id, x: left, y: bottom, w: right - left, h: top - bottom, isLeaf: false, frontType: zone.front_type, wMm: 0, hMm: 0 });

  const totalWeight = zone.sub_zones.reduce((s, z) => s + z.weight, 0);
  const midGapH = gaps.middle_mm / cabinetH;
  const midGapW = gaps.middle_mm / cabinetW;

  if (zone.orientation === 'horizontal') {
    let curY = top;
    zone.sub_zones.forEach((sub, i) => {
      const frac = sub.weight / totalWeight;
      const subH = frac * (top - bottom);
      const gT2 = i === 0 ? 0 : midGapH / 2;
      const gB2 = i === zone.sub_zones.length - 1 ? 0 : midGapH / 2;
      rects.push(...computeFrontZoneRects(
        sub, `${id}.${i}`,
        left, curY - subH + gB2, right, curY - gT2,
        gaps,
        outerMmW, outerMmH * frac - gaps.middle_mm / 2,
        innerMmW, innerMmH * frac - gaps.middle_mm / 2,
        cabinetW, cabinetH,
      ));
      curY -= subH;
    });
  } else {
    let curX = left;
    zone.sub_zones.forEach((sub, i) => {
      const frac = sub.weight / totalWeight;
      const subW = frac * (right - left);
      const gL2 = i === 0 ? 0 : midGapW / 2;
      const gR2 = i === zone.sub_zones.length - 1 ? 0 : midGapW / 2;
      rects.push(...computeFrontZoneRects(
        sub, `${id}.${i}`,
        curX + gL2, bottom, curX + subW - gR2, top,
        gaps,
        outerMmW * frac - gaps.middle_mm / 2, outerMmH,
        innerMmW * frac - gaps.middle_mm / 2, innerMmH,
        cabinetW, cabinetH,
      ));
      curX += subW;
    });
  }
  return rects;
}

function StructuralDropPreview({
  config,
  dropMode,
  hoveredZoneId,
  onHoverZone,
  onDropZone,
  frontZoneRects = [],
  selectedFrontZoneId,
  onSelectFrontZone,
}: StructuralDropPreviewProps) {
  const W = config.dims.width_mm;
  const H = config.dims.height_mm;

  const SVG_W = 210;
  const SVG_H = Math.round(SVG_W * (H / W));

  const zones = calcStructuralZones(config);

  // Convert mm coords (Y from top) to SVG coords
  function sx(xMm: number) { return (xMm / W) * SVG_W; }
  function sy(yMm: number) { return (yMm / H) * SVG_H; }

  // Pre-calcul pozitii absolute drawers (cumulativ per coloana+zona, relativ la fundul corpului)
  const botT0 = config.bottom.construction !== 'none'
    ? (config.bottom.construction === 'full' ? config.bottom.thickness_mm : config.bottom.rail_front_width_mm)
    : 0;
  const drawerAbsBottomSVG = new Map<string, number>();
  {
    const drawers = config.interior_elements.filter(e => e.type === 'drawer');
    const colGroups = new Map<string, typeof drawers>();
    for (const d of drawers) {
      const colKey  = d.column_left_mm != null ? `${d.column_left_mm}:${d.column_right_mm}` : '__full__';
      const zoneKey = d.zone_bottom_mm  != null ? String(d.zone_bottom_mm) : '__default__';
      const key = `${colKey}__${zoneKey}`;
      if (!colGroups.has(key)) colGroups.set(key, []);
      colGroups.get(key)!.push(d);
    }
    for (const [, colDrawers] of colGroups) {
      const zoneBottomFromTop = colDrawers[0].zone_bottom_mm;
      const floorFromBottom = zoneBottomFromTop != null
        ? H - zoneBottomFromTop
        : botT0;
      let cursor = floorFromBottom;
      for (const d of colDrawers) {
        const dist = d.drawer_distance_from_below_mm ?? 10;
        const sideH = d.drawer_side_height_mm ?? 115;
        cursor += dist;
        drawerAbsBottomSVG.set(d.id, cursor);
        cursor += sideH;
      }
    }
  }

  const faRaw = config.front_area ?? defaultFrontArea();
  const fixedFaceFF = config.interior_elements.find(el => el.type === 'fixed_face');
  const fa = fixedFaceFF ? (() => {
    const setT = fixedFaceFF.face_setback_top_mm    ?? 0;
    const setB = fixedFaceFF.face_setback_bottom_mm ?? 0;
    const setL = fixedFaceFF.face_setback_left_mm   ?? 0;
    const setR = fixedFaceFF.face_setback_right_mm  ?? 0;
    let { offset_top_mm: oT, offset_bottom_mm: oB, offset_left_mm: oL, offset_right_mm: oR } = faRaw;
    if (setT === 0) oT = Math.max(oT, H - setB);
    if (setB === 0) oB = Math.max(oB, H - setT);
    if (setL === 0) oL = Math.max(oL, W - setR);
    if (setR === 0) oR = Math.max(oR, W - setL);
    return { offset_top_mm: oT, offset_bottom_mm: oB, offset_left_mm: oL, offset_right_mm: oR };
  })() : faRaw;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg
        width={SVG_W}
        height={SVG_H}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="border border-stone-300 rounded bg-white"
        onMouseLeave={() => onHoverZone(null)}
      >
        {/* Cabinet body */}
        <rect x={0} y={0} width={SVG_W} height={SVG_H} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1} />

        {/* Structural zones (drop targets) */}
        {zones.map(zone => {
          const x = sx(zone.leftMm);
          const y = sy(zone.topMm);
          const w = sx(zone.rightMm) - x;
          const h = sy(zone.bottomMm) - y;
          const isHovered = hoveredZoneId === zone.id;

          return (
            <rect
              key={zone.id}
              x={x} y={y} width={w} height={h}
              fill={isHovered && dropMode ? '#10b981' : 'transparent'}
              fillOpacity={isHovered && dropMode ? 0.15 : 0}
              stroke={isHovered && dropMode ? '#10b981' : '#cbd5e1'}
              strokeWidth={isHovered && dropMode ? 1.5 : 0.5}
              strokeDasharray={isHovered && dropMode ? undefined : '3,2'}
              className="cursor-crosshair transition-all"
              onMouseEnter={() => dropMode && onHoverZone(zone.id)}
              onDragOver={e => { e.preventDefault(); onHoverZone(zone.id); }}
              onDragLeave={() => onHoverZone(null)}
              onDrop={e => { e.preventDefault(); onHoverZone(null); onDropZone(zone); }}
            />
          );
        })}

        {/* Structural obstacles (panels, shelves) as filled rectangles */}
        {/* Top panel */}
        {config.top.construction !== 'none' && (() => {
          const t = config.top.construction === 'full' ? config.top.thickness_mm : config.top.rail_front_width_mm;
          return <rect x={0} y={0} width={SVG_W} height={sy(t)} fill="#fca5a5" opacity={0.85} />;
        })()}
        {/* Bottom panel */}
        {config.bottom.construction !== 'none' && (() => {
          const t = config.bottom.construction === 'full' ? config.bottom.thickness_mm : config.bottom.rail_front_width_mm;
          return <rect x={0} y={SVG_H - sy(t)} width={SVG_W} height={sy(t)} fill="#fde68a" opacity={0.85} />;
        })()}
        {/* Left lateral */}
        {config.lateral_left.present && (
          <rect x={0} y={0} width={sx(config.lateral_left.thickness_mm)} height={SVG_H} fill="#93c5fd" opacity={0.75} />
        )}
        {/* Right lateral */}
        {config.lateral_right.present && (
          <rect x={SVG_W - sx(config.lateral_right.thickness_mm)} y={0} width={sx(config.lateral_right.thickness_mm)} height={SVG_H} fill="#93c5fd" opacity={0.75} />
        )}
        {/* Shelves and dividers */}
        {config.interior_elements.map(el => {
          const topT = config.top.construction !== 'none' ? (config.top.construction === 'full' ? config.top.thickness_mm : config.top.rail_front_width_mm) : 0;
          const botT = config.bottom.construction !== 'none' ? (config.bottom.construction === 'full' ? config.bottom.thickness_mm : config.bottom.rail_front_width_mm) : 0;
          const innerH = H - topT - botT;
          const leftT = config.lateral_left.present ? config.lateral_left.thickness_mm : 0;
          const rightT = config.lateral_right.present ? config.lateral_right.thickness_mm : 0;
          const innerW = W - leftT - rightT;

          if (el.type === 'fixed_shelf' || el.type === 'shelf') {
            const shelfPos = calcShelfPositions(config, innerH);
            const sp = shelfPos.find(s => s.el.id === el.id);
            if (!sp) return null;
            const yTop = topT + sp.yFromTop;
            // Use column bounds if set, otherwise full inner width
            const svgLeft  = el.column_left_mm  != null ? sx(leftT + el.column_left_mm)  : sx(leftT);
            const svgRight = el.column_right_mm != null ? sx(leftT + el.column_right_mm) : SVG_W - sx(rightT);
            return (
              <rect key={el.id}
                x={svgLeft} y={sy(yTop)}
                width={svgRight - svgLeft} height={Math.max(1.5, sy(el.thickness_mm))}
                fill={el.type === 'shelf' ? '#bbf7d0' : '#86efac'} opacity={0.9}
              />
            );
          }
          if (el.type === 'divider') {
            const centerXMm = leftT + el.position_x;
            const leftFaceMm = centerXMm - el.thickness_mm / 2;
            const divYTop = el.zone_top_mm != null ? sy(topT + el.zone_top_mm) : 0;
            const divYBot = el.zone_bottom_mm != null ? sy(topT + el.zone_bottom_mm) : SVG_H;
            return (
              <rect key={el.id}
                x={sx(leftFaceMm)} y={divYTop}
                width={Math.max(1.5, sx(el.thickness_mm))} height={divYBot - divYTop}
                fill="#a5b4fc" opacity={0.75}
              />
            );
          }
          if (el.type === 'drawer') {
            const frontType = el.drawer_front_type ?? 'applied';
            const sideH_mm = el.drawer_side_height_mm ?? 115;
            const svgLeft = el.column_left_mm != null ? sx(leftT + el.column_left_mm) : sx(leftT);
            const svgRight = el.column_right_mm != null ? sx(leftT + el.column_right_mm) : SVG_W - sx(rightT);

            // Pozitia absoluta (mm de la fundul exterior) calculata cumulativ
            const absBottom_mm = drawerAbsBottomSVG.get(el.id) ?? (botT + (el.drawer_distance_from_below_mm ?? 10));
            const boxBottomSVG = SVG_H - sy(absBottom_mm);
            const boxTopSVG = boxBottomSVG - sy(sideH_mm);
            const elems: React.ReactNode[] = [];
            elems.push(
              <rect key={`${el.id}_box`}
                x={svgLeft} y={boxTopSVG}
                width={svgRight - svgLeft} height={Math.max(2, sy(sideH_mm))}
                fill={frontType === 'inset' ? '#6ee7b7' : '#fbbf24'}
                stroke={frontType === 'inset' ? '#059669' : '#d97706'}
                strokeWidth={0.5} opacity={0.85} rx={0.5}
              />
            );
            return <g key={el.id}>{elems}</g>;
          }
          if (el.type === 'fixed_face') {
            const setT = el.face_setback_top_mm    ?? 0;
            const setB = el.face_setback_bottom_mm ?? 0;
            const setL = el.face_setback_left_mm   ?? 0;
            const setR = el.face_setback_right_mm  ?? 0;
            const fw = SVG_W - sx(setL) - sx(setR);
            const fh = SVG_H - sy(setT) - sy(setB);
            if (fw <= 0 || fh <= 0) return null;
            return (
              <g key={el.id}>
                <rect x={sx(setL)} y={sy(setT)} width={fw} height={fh}
                  fill="#fca5a5" stroke="#ef4444" strokeWidth={1.5} opacity={0.55} />
                <line x1={sx(setL)+3} y1={sy(setT)+3} x2={sx(setL)+fw-3} y2={sy(setT)+fh-3}
                  stroke="#ef4444" strokeWidth={0.8} opacity={0.5} />
                <line x1={sx(setL)+fw-3} y1={sy(setT)+3} x2={sx(setL)+3} y2={sy(setT)+fh-3}
                  stroke="#ef4444" strokeWidth={0.8} opacity={0.5} />
              </g>
            );
          }
          return null;
        })}

        {/* Front area boundary */}
        {(fa.offset_top_mm > 0 || fa.offset_bottom_mm > 0 || fa.offset_left_mm > 0 || fa.offset_right_mm > 0) && (
          <rect
            x={sx(fa.offset_left_mm)} y={sy(fa.offset_top_mm)}
            width={SVG_W - sx(fa.offset_left_mm) - sx(fa.offset_right_mm)}
            height={SVG_H - sy(fa.offset_top_mm) - sy(fa.offset_bottom_mm)}
            fill="none" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4,2"
          />
        )}

        {/* Front zone overlays */}
        {frontZoneRects.filter(r => r.isLeaf).map(r => {
          const x = r.x * SVG_W;
          const y = (1 - r.y - r.h) * SVG_H;
          const w = r.w * SVG_W;
          const h = r.h * SVG_H;
          const isSel = selectedFrontZoneId === r.id;
          return (
            <g key={r.id}>
              <rect
                x={x} y={y} width={w} height={h}
                fill={r.frontType === 'open' ? 'none' : FRONT_TYPE_COLOR[r.frontType]}
                fillOpacity={r.frontType === 'open' ? 0 : 0.45}
                stroke={isSel ? '#f59e0b' : '#374151'}
                strokeWidth={isSel ? 2 : 0.8}
                strokeDasharray={r.frontType === 'open' ? '3,2' : undefined}
                rx={1}
                className="cursor-pointer"
                onClick={() => onSelectFrontZone?.(r.id)}
              />
              {r.frontType !== 'open' && w > 18 && h > 12 && (
                <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle"
                  fontSize={Math.min(8, w / 4)} fill="#1f2937"
                  className="pointer-events-none select-none">
                  {r.wMm}×{r.hMm}
                </text>
              )}
            </g>
          );
        })}

        {/* Hovered zone label */}
        {hoveredZoneId && dropMode && (() => {
          const z = zones.find(z => z.id === hoveredZoneId);
          if (!z) return null;
          const cx = sx((z.leftMm + z.rightMm) / 2);
          const cy = sy((z.topMm + z.bottomMm) / 2);
          const zW = Math.round(z.rightMm - z.leftMm);
          const zH = Math.round(z.bottomMm - z.topMm);
          return (
            <g className="pointer-events-none">
              <rect x={cx - 28} y={cy - 8} width={56} height={14} rx={3} fill="#065f46" fillOpacity={0.85} />
              <text x={cx} y={cy + 3} textAnchor="middle" fontSize={7} fill="white" fontWeight="600">
                {zW}×{zH} mm
              </text>
            </g>
          );
        })()}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[9px] text-stone-400">
        <span className="flex items-center gap-0.5"><span className="w-3 h-2 rounded-sm inline-block bg-red-300 opacity-85" />Capac/Fund</span>
        <span className="flex items-center gap-0.5"><span className="w-3 h-2 rounded-sm inline-block bg-blue-300 opacity-75" />Laterale</span>
        <span className="flex items-center gap-0.5"><span className="w-3 h-2 rounded-sm inline-block bg-green-300 opacity-90" />Polite</span>
        <span className="flex items-center gap-0.5"><span className="w-3 h-2 rounded-sm inline-block bg-yellow-300 opacity-85" />Sertare</span>
        {dropMode && <span className="flex items-center gap-0.5 text-emerald-600 font-semibold">Trage elementul pe o zona verde</span>}
      </div>
    </div>
  );
}

// ─── FRONTURI ────────────────────────────────────────────────────────────────

// ─── Front zone mm helpers ────────────────────────────────────────────────────
//
// The calculator (bodyV2Calculator.ts) splits space proportionally via `weight`,
// then subtracts edge gaps only at leaf level:
//   front_final = outerH * weight - edgeTop - edgeBottom
// where edgeTop/Bottom = outer gap (top_mm/bottom_mm) for exterior edges,
//   and middle_mm/2 for interior (adjacent) edges.
//
// size_mm stored on a sub-zone is the FINISHED front dimension (with gaps removed).
// outerSlice (= outerH * weight) is the RAW slice before gaps.
//
// Conversion:
//   outerSlice_i = size_mm + edgeNear + edgeFar
//   weight_i = outerSlice_i / outerTotal

interface GapsConfig {
  top_mm: number;
  bottom_mm: number;
  left_mm: number;
  right_mm: number;
  middle_mm: number;
}

// For sub-zone i of n, returns [nearGap, farGap] applied at leaf level.
// These match exactly what bodyV2Calculator.ts does at processZone leaf level.
function edgeGapsForSub(
  i: number,
  n: number,
  gaps: GapsConfig,
  orientation: FrontOrientation,
): [number, number] {
  if (orientation === 'horizontal') {
    const near = i === 0     ? gaps.top_mm    : gaps.middle_mm / 2;
    const far  = i === n - 1 ? gaps.bottom_mm : gaps.middle_mm / 2;
    return [near, far];
  } else {
    const near = i === 0     ? gaps.left_mm  : gaps.middle_mm / 2;
    const far  = i === n - 1 ? gaps.right_mm : gaps.middle_mm / 2;
    return [near, far];
  }
}

// Total gap space consumed by all n sub-zones at this level (sum of all edge gaps).
// = top + (n-1)*middle + bottom  (for horizontal)
function totalGapSpace(n: number, gaps: GapsConfig, orientation: FrontOrientation): number {
  if (n === 0) return 0;
  if (orientation === 'horizontal') {
    return gaps.top_mm + gaps.middle_mm * (n - 1) + gaps.bottom_mm;
  } else {
    return gaps.left_mm + gaps.middle_mm * (n - 1) + gaps.right_mm;
  }
}

// Returns the FINISHED front mm for sub-zone i.
// For free (unpinned) zones, uses weight * outerMm then subtracts gaps.
// NOTE: use calcAllFinishedMm for integer-correct distribution across all siblings.
function finishedFrontMm(
  sub: FrontZone,
  i: number,
  n: number,
  outerMm: number,
  gaps: GapsConfig,
  orientation: FrontOrientation,
): number {
  if (sub.size_mm != null) return sub.size_mm;
  const outerSlice = outerMm * sub.weight;
  const [nearGap, farGap] = edgeGapsForSub(i, n, gaps, orientation);
  return Math.max(1, outerSlice - nearGap - farGap);
}

// Returns integer-rounded finished mm for ALL sub-zones without rounding errors.
// Distributes the total available space (outerMm minus all gaps) into integer mm,
// putting extra mm on the last free zones.
function calcAllFinishedMm(
  subs: FrontZone[],
  outerMm: number,
  gaps: GapsConfig,
  orientation: FrontOrientation,
): number[] {
  const n = subs.length;
  if (n === 0) return [];

  const totalGaps = totalGapSpace(n, gaps, orientation);
  const totalFinished = outerMm - totalGaps; // total mm for all fronts combined

  // Pinned zones have fixed size_mm
  const pinnedTotal = subs.reduce((a, s) => a + (s.size_mm ?? 0), 0);
  const freeIndices = subs.map((s, i) => s.size_mm == null ? i : -1).filter(i => i >= 0);
  const freeCount = freeIndices.length;
  const freeTotal = totalFinished - pinnedTotal;

  // Distribute freeTotal into freeCount integer pieces (no rounding errors)
  const baseSize = freeCount > 0 ? Math.floor(freeTotal / freeCount) : 0;
  const remainder = freeCount > 0 ? Math.round(freeTotal - baseSize * freeCount) : 0;

  const result = subs.map(s => s.size_mm ?? 0);
  freeIndices.forEach((idx, j) => {
    result[idx] = Math.max(1, baseSize + (j < remainder ? 1 : 0));
  });
  return result;
}

// Recomputes weights after a sub-zone has its size_mm changed.
// Pinned zones (size_mm set) keep their size; free zones share remaining outerMm equally.
function distributeSubZoneSizes(
  subs: FrontZone[],
  outerMm: number,
  gaps: GapsConfig,
  orientation: FrontOrientation,
): FrontZone[] {
  const n = subs.length;
  if (n === 0) return subs;

  const allMm = calcAllFinishedMm(subs, outerMm, gaps, orientation);

  return subs.map((s, i) => {
    const finishedMm = allMm[i];
    const [near, far] = edgeGapsForSub(i, n, gaps, orientation);
    const outerSlice = finishedMm + near + far;
    const weight = outerSlice / outerMm;
    return { ...s, weight: Math.max(0.001, weight) };
  });
}

function FrontZoneEditor({ zone, onChange, onDelete, depth = 0, outerMm, gaps }: {
  zone: FrontZone;
  onChange: (z: FrontZone) => void;
  onDelete: () => void;
  depth?: number;
  outerMm?: number; // spatiul brut al acestei zone (outerH sau outerW din parinte)
  gaps?: GapsConfig;
}) {
  const [open, setOpen] = useState(true);
  const [splitCount, setSplitCount] = useState(2);
  const [splitOrientation, setSplitOrientation] = useState<FrontOrientation>('horizontal');

  const isLeaf = zone.sub_zones.length === 0;
  const g = gaps ?? { top_mm: 2, bottom_mm: 2, left_mm: 2, right_mm: 2, middle_mm: 3 };
  const n = zone.sub_zones.length;

  function set<K extends keyof FrontZone>(k: K, v: FrontZone[K]) {
    onChange({ ...zone, [k]: v });
  }

  function updateSubMm(i: number, newFinishedMm: number) {
    if (outerMm == null) return;
    const updated = zone.sub_zones.map((s, idx) =>
      idx === i ? { ...s, size_mm: Math.max(1, newFinishedMm) } : s
    );
    const distributed = distributeSubZoneSizes(updated, outerMm, g, zone.orientation);
    onChange({ ...zone, sub_zones: distributed });
  }

  function resetSubMm(i: number) {
    if (outerMm == null) return;
    const updated = zone.sub_zones.map((s, idx) =>
      idx === i ? { ...s, size_mm: undefined } : s
    );
    const distributed = distributeSubZoneSizes(updated, outerMm, g, zone.orientation);
    onChange({ ...zone, sub_zones: distributed });
  }

  function updateSub(i: number, z: FrontZone) {
    const arr = [...zone.sub_zones]; arr[i] = z;
    onChange({ ...zone, sub_zones: arr });
  }

  function deleteSub(i: number) {
    const remaining = zone.sub_zones.filter((_, idx) => idx !== i);
    if (outerMm != null) {
      const distributed = distributeSubZoneSizes(remaining, outerMm, g, zone.orientation);
      onChange({ ...zone, sub_zones: distributed });
    } else {
      onChange({ ...zone, sub_zones: remaining });
    }
  }

  function splitInto(count: number, orientation: FrontOrientation) {
    const subs: FrontZone[] = Array.from({ length: count }, () => ({
      id: uid(), orientation,
      thickness_mm: zone.thickness_mm, front_type: zone.front_type,
      sub_zones: [], weight: 1 / count,
    }));
    onChange({ ...zone, orientation, sub_zones: subs });
  }

  // Dimensiunea bruta a acestei zone (outerSlice din parinte)
  const outerLabel = outerMm != null ? `${Math.round(outerMm)} mm brut` : '';

  return (
    <div className={`border rounded-lg overflow-hidden ${depth === 0 ? 'border-stone-200' : 'border-stone-100'}`}>
      <div className={`flex items-center gap-2 px-3 py-2 ${depth === 0 ? 'bg-stone-50' : 'bg-white'}`}>
        <GripVertical size={12} className="text-stone-300 cursor-grab shrink-0" />
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-1.5 flex-1 text-left min-w-0">
          {open ? <ChevronDown size={12} className="text-stone-400 shrink-0" /> : <ChevronRight size={12} className="text-stone-400 shrink-0" />}
          <span className="text-xs font-medium text-stone-700 truncate">
            {zone.orientation === 'horizontal' ? '— Rost orizontal' : '| Rost vertical'}
            {outerLabel && <span className="ml-1 font-mono text-stone-400 font-normal text-[10px]">{outerLabel}</span>}
          </span>
        </button>
        <button onClick={onDelete} className="text-stone-300 hover:text-red-400 transition-colors shrink-0">
          <Trash2 size={12} />
        </button>
      </div>

      {open && (
        <div className="px-3 py-2 space-y-1.5 bg-white">
          {isLeaf && (
            <>
              <Row label="Grosime front">
                <NumInput value={zone.thickness_mm} onChange={v => set('thickness_mm', v)} min={6} max={40} />
              </Row>
              <Row label="Tip front">
                <Sel value={zone.front_type} onChange={v => set('front_type', v)} options={[
                  { value: 'applied', label: 'Aplicat (exterior)' },
                  { value: 'inset',   label: 'Incadrat (interior)' },
                  { value: 'open',    label: 'Deschis (fara front)' },
                ]} />
              </Row>
              {zone.front_type !== 'open' && (
                <div className="pt-1.5 border-t border-stone-100">
                  <p className="text-[10px] text-stone-400 mb-1 font-medium uppercase tracking-wide">Extensie / Retragere față de corp</p>
                  <p className="text-[10px] text-stone-300 mb-1.5">+ iese în afară &nbsp;·&nbsp; − se retrage</p>
                  <Row label="Ext. Sus (mm)">
                    <NumInput value={zone.ext_top_mm ?? 0} onChange={v => set('ext_top_mm', v)} min={-500} max={500} />
                  </Row>
                  <Row label="Ext. Jos (mm)">
                    <NumInput value={zone.ext_bottom_mm ?? 0} onChange={v => set('ext_bottom_mm', v)} min={-500} max={500} />
                  </Row>
                  <Row label="Ext. Stânga (mm)">
                    <NumInput value={zone.ext_left_mm ?? 0} onChange={v => set('ext_left_mm', v)} min={-500} max={500} />
                  </Row>
                  <Row label="Ext. Dreapta (mm)">
                    <NumInput value={zone.ext_right_mm ?? 0} onChange={v => set('ext_right_mm', v)} min={-500} max={500} />
                  </Row>
                </div>
              )}
              {/* Split UI */}
              <div className="pt-2 border-t border-stone-100">
                <p className="text-[10px] text-stone-400 mb-2 font-medium uppercase tracking-wide">Imparte frontul</p>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-stone-500">Nr.</span>
                    <input
                      type="number" min={2} max={9} value={splitCount}
                      onChange={e => setSplitCount(Math.max(2, Math.min(9, Number(e.target.value))))}
                      className="w-12 text-center text-xs border border-stone-300 rounded px-1 py-1 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="flex gap-1 flex-1">
                    <button
                      onClick={() => setSplitOrientation('horizontal')}
                      className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs rounded border transition-colors ${splitOrientation === 'horizontal' ? 'bg-amber-100 border-amber-400 text-amber-700' : 'bg-white border-stone-200 text-stone-500 hover:border-amber-300'}`}
                    >
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <div className="w-4 h-0.5 bg-current rounded-sm" />
                        <div className="w-4 h-0.5 bg-current rounded-sm" />
                      </div>
                      Orizontal
                    </button>
                    <button
                      onClick={() => setSplitOrientation('vertical')}
                      className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs rounded border transition-colors ${splitOrientation === 'vertical' ? 'bg-teal-100 border-teal-400 text-teal-700' : 'bg-white border-stone-200 text-stone-500 hover:border-teal-300'}`}
                    >
                      <div className="flex gap-0.5 shrink-0">
                        <div className="w-0.5 h-4 bg-current rounded-sm" />
                        <div className="w-0.5 h-4 bg-current rounded-sm" />
                      </div>
                      Vertical
                    </button>
                  </div>
                  <button
                    onClick={() => splitInto(splitCount, splitOrientation)}
                    className="px-2.5 py-1.5 text-xs bg-stone-800 text-white rounded hover:bg-stone-700 transition-colors font-medium shrink-0"
                  >
                    Imparte
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Sub-zones with mm editing — dimensiuni FINITE (cu rosturi scazute) */}
          {n > 0 && outerMm != null && (() => {
            const allMm = calcAllFinishedMm(zone.sub_zones, outerMm, g, zone.orientation);
            const gapTotal = totalGapSpace(n, g, zone.orientation);
            const frontTotal = allMm.reduce((a, v) => a + v, 0);
            const ok = frontTotal + gapTotal === Math.round(outerMm);
            return (
              <div className="space-y-0.5 mt-1">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] text-stone-400 font-medium uppercase tracking-wide">
                    {n} fronturi · {zone.orientation === 'horizontal' ? 'inaltime' : 'latime'}
                  </p>
                  <p className="text-[10px] font-mono text-stone-400">
                    {Math.round(outerMm)} − {gapTotal} rosturi = <span className={ok ? 'text-green-600' : 'text-amber-600'}>{frontTotal} mm</span>
                  </p>
                </div>
                {zone.sub_zones.map((sub, i) => {
                  const finished = allMm[i];
                  const isPinned = sub.size_mm != null;
                  return (
                    <div key={sub.id} className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md border ${isPinned ? 'border-amber-200 bg-amber-50' : 'border-stone-100 bg-stone-50'}`}>
                      <span className="text-[10px] text-stone-400 w-4 shrink-0 font-mono">{i + 1}</span>
                      <div className="flex-1 flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          max={Math.round(outerMm)}
                          value={finished}
                          onChange={e => updateSubMm(i, Number(e.target.value))}
                          className={`w-20 text-right text-xs border rounded px-1.5 py-0.5 focus:outline-none font-mono ${isPinned ? 'border-amber-300 bg-white focus:border-amber-500' : 'border-stone-200 bg-white focus:border-stone-400'}`}
                        />
                        <span className="text-[10px] text-stone-400">mm</span>
                      </div>
                      {isPinned && (
                        <button
                          onClick={() => resetSubMm(i)}
                          title="Reseteaza la automat"
                          className="text-[10px] text-amber-500 hover:text-amber-700 font-medium shrink-0 px-1"
                        >auto</button>
                      )}
                      <button onClick={() => deleteSub(i)} className="text-stone-300 hover:text-red-400 transition-colors shrink-0">
                        <Trash2 size={10} />
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Recursive sub-zone editors */}
          {n > 0 && (
            <div className={`space-y-1.5 pl-3 border-l-2 ${depth % 2 === 0 ? 'border-amber-100' : 'border-teal-100'} mt-1`}>
              {zone.sub_zones.map((sub, i) => {
                const subOuterMm = outerMm != null
                  ? outerMm * sub.weight
                  : undefined;
                return (
                  <FrontZoneEditor key={sub.id} zone={sub}
                    onChange={z => updateSub(i, z)}
                    onDelete={() => deleteSub(i)}
                    depth={depth + 1}
                    outerMm={subOuterMm}
                    gaps={g}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function getZoneByPath(zones: FrontZone[], path: string): FrontZone | null {
  const parts = path.split('.').map(Number);
  let zone: FrontZone | null = zones[parts[0]] ?? null;
  for (let i = 1; i < parts.length; i++) {
    if (!zone) return null;
    zone = zone.sub_zones[parts[i]] ?? null;
  }
  return zone;
}

function updateZoneByPath(zones: FrontZone[], path: string, updater: (z: FrontZone) => FrontZone): FrontZone[] {
  const parts = path.split('.').map(Number);
  const newZones = [...zones];

  if (parts.length === 1) {
    newZones[parts[0]] = updater(newZones[parts[0]]);
    return newZones;
  }

  function rec(zone: FrontZone, rest: number[]): FrontZone {
    if (rest.length === 1) {
      const subs = [...zone.sub_zones];
      subs[rest[0]] = updater(subs[rest[0]]);
      return { ...zone, sub_zones: subs };
    }
    const subs = [...zone.sub_zones];
    subs[rest[0]] = rec(subs[rest[0]], rest.slice(1));
    return { ...zone, sub_zones: subs };
  }

  newZones[parts[0]] = rec(newZones[parts[0]], parts.slice(1));
  return newZones;
}

// ─── FronturiTab ──────────────────────────────────────────────────────────────

function FronturiTab({ config, onChange }: { config: BodyV2Config; onChange: (c: BodyV2Config) => void }) {
  const [draggingOrientation, setDraggingOrientation] = useState<FrontOrientation | null>(null);
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [selectedFrontZoneId, setSelectedFrontZoneId] = useState<string | null>(null);

  const fa = config.front_area ?? defaultFrontArea();
  const areaW = config.dims.width_mm - fa.offset_left_mm - fa.offset_right_mm;
  const areaH = config.dims.height_mm - fa.offset_top_mm - fa.offset_bottom_mm;

  const topT_rp = config.top.construction !== 'none'
    ? (config.top.construction === 'full' ? config.top.thickness_mm : config.top.rail_front_width_mm)
    : 0;
  const leftT_rp  = config.lateral_left.present  ? config.lateral_left.thickness_mm  : 0;
  const rightT_rp = config.lateral_right.present ? config.lateral_right.thickness_mm : 0;

  // Front zones normalized in [0,1] relative to cabinet (not front_area), for display
  const faLeft   = fa.offset_left_mm   / config.dims.width_mm;
  const faBottom = fa.offset_bottom_mm / config.dims.height_mm;
  const faRight  = 1 - fa.offset_right_mm  / config.dims.width_mm;
  const faTop    = 1 - fa.offset_top_mm    / config.dims.height_mm;

  const W = config.dims.width_mm;
  const H = config.dims.height_mm;

  const frontZoneRects: FrontZoneRect[] = [];
  config.front_zones.forEach((zone, i) => {
    let zLeft: number, zBottom: number, zRight: number, zTop: number;
    let zOuterW: number, zOuterH: number, zInnerW: number, zInnerH: number;

    if (zone.bounds) {
      const b = zone.bounds;
      zLeft   = b.outer_left_mm   / W;
      zBottom = b.outer_bottom_mm / H;
      zRight  = 1 - b.outer_right_mm  / W;
      zTop    = 1 - b.outer_top_mm    / H;
      zOuterW = W - b.outer_left_mm - b.outer_right_mm;
      zOuterH = H - b.outer_top_mm  - b.outer_bottom_mm;
      zInnerW = W - b.inner_left_mm - b.inner_right_mm;
      zInnerH = H - b.inner_top_mm  - b.inner_bottom_mm;
    } else {
      zLeft = faLeft; zBottom = faBottom; zRight = faRight; zTop = faTop;
      zOuterW = areaW; zOuterH = areaH;
      zInnerW = areaW - leftT_rp - rightT_rp;
      zInnerH = areaH - topT_rp;
    }
    frontZoneRects.push(...computeFrontZoneRects(
      zone, String(i), zLeft, zBottom, zRight, zTop,
      config.gaps, zOuterW, zOuterH, zInnerW, zInnerH, W, H,
    ));
  });

  // When a structural zone is dropped on, add a new front zone with its own bounds
  function handleDropZone(zone: StructuralZone) {
    if (!draggingOrientation) return;
    const { dims } = config;

    // outer_* = exterior face of the surrounding obstacle (for applied fronts)
    // inner_* = interior face of the surrounding obstacle (for inset fronts)
    const newFrontZone: FrontZone = {
      id: uid(),
      orientation: draggingOrientation,
      thickness_mm: 18,
      front_type: 'applied',
      sub_zones: [],
      weight: 1,
      bounds: {
        outer_top_mm:    zone.topObstacle.yFromTopCabinetMm,
        outer_bottom_mm: dims.height_mm - (zone.bottomObstacle.yFromTopCabinetMm + zone.bottomObstacle.thicknessMm),
        outer_left_mm:   zone.leftObstacle.yFromTopCabinetMm,
        outer_right_mm:  dims.width_mm - (zone.rightObstacle.yFromTopCabinetMm + zone.rightObstacle.thicknessMm),
        inner_top_mm:    zone.topMm,
        inner_bottom_mm: dims.height_mm - zone.bottomMm,
        inner_left_mm:   zone.leftMm,
        inner_right_mm:  dims.width_mm - zone.rightMm,
      },
    };

    onChange({
      ...config,
      front_zones: [...config.front_zones, newFrontZone],
    });
    setDraggingOrientation(null);
    setHoveredZoneId(null);
  }

  function addZone(orientation: FrontOrientation) {
    const fixedFace = config.interior_elements.find(el => el.type === 'fixed_face');
    let newZone: FrontZone = { id: uid(), orientation, thickness_mm: 18, front_type: 'applied', sub_zones: [], weight: 1 };

    if (fixedFace) {
      const setT = fixedFace.face_setback_top_mm    ?? 0;
      const setB = fixedFace.face_setback_bottom_mm ?? 0;
      const setL = fixedFace.face_setback_left_mm   ?? 0;
      const setR = fixedFace.face_setback_right_mm  ?? 0;
      const faRaw = config.front_area ?? defaultFrontArea();
      let oT = faRaw.offset_top_mm;
      let oB = faRaw.offset_bottom_mm;
      let oL = faRaw.offset_left_mm;
      let oR = faRaw.offset_right_mm;
      if (setT === 0 && setB > 0) oT = Math.max(oT, H - setB);
      if (setB === 0 && setT > 0) oB = Math.max(oB, H - setT);
      if (setL === 0 && setR > 0) oL = Math.max(oL, W - setR);
      if (setR === 0 && setL > 0) oR = Math.max(oR, W - setL);
      newZone = {
        ...newZone,
        bounds: {
          outer_top_mm:    oT,
          outer_bottom_mm: oB,
          outer_left_mm:   oL,
          outer_right_mm:  oR,
          inner_top_mm:    oT + topT_rp,
          inner_bottom_mm: oB,
          inner_left_mm:   oL + leftT_rp,
          inner_right_mm:  oR + rightT_rp,
        },
      };
    }

    onChange({ ...config, front_zones: [...config.front_zones, newZone] });
  }

  function addSubZoneToLeaf(leafId: string, orientation: FrontOrientation) {
    const parts = leafId.split('.').map(Number);
    const topZone = config.front_zones[parts[0]];
    if (!topZone) return;

    if (parts.length === 1) {
      const updated = { ...topZone, orientation, sub_zones: [
        { id: uid(), orientation, thickness_mm: 18, front_type: topZone.front_type, sub_zones: [], weight: 1 },
        { id: uid(), orientation, thickness_mm: 18, front_type: topZone.front_type, sub_zones: [], weight: 1 },
      ]};
      const newZones = [...config.front_zones];
      newZones[parts[0]] = updated;
      onChange({ ...config, front_zones: newZones });
      return;
    }

    const newZones = updateZoneByPath(config.front_zones, leafId, z => ({
      ...z, orientation,
      sub_zones: [
        { id: uid(), orientation, thickness_mm: z.thickness_mm, front_type: z.front_type, sub_zones: [], weight: 1 },
        { id: uid(), orientation, thickness_mm: z.thickness_mm, front_type: z.front_type, sub_zones: [], weight: 1 },
      ],
    }));
    onChange({ ...config, front_zones: newZones });
  }

  function updateZone(i: number, z: FrontZone) {
    const arr = [...config.front_zones]; arr[i] = z;
    onChange({ ...config, front_zones: arr });
  }

  function deleteZone(i: number) {
    onChange({ ...config, front_zones: config.front_zones.filter((_, idx) => idx !== i) });
  }

  function setFa(patch: Partial<FrontArea>) {
    onChange({ ...config, front_area: { ...fa, ...patch } });
  }

  const selectedZone = selectedFrontZoneId !== null
    ? getZoneByPath(config.front_zones, selectedFrontZoneId)
    : null;

  function updateSelectedZone(updated: FrontZone) {
    if (!selectedFrontZoneId) return;
    const newZones = updateZoneByPath(config.front_zones, selectedFrontZoneId, () => updated);
    onChange({ ...config, front_zones: newZones });
  }

  return (
    <div className="space-y-3">

      {/* Palette */}
      <div className="p-2 bg-stone-50 rounded-lg border border-stone-200">
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Impartire fronturi</p>
        <div className="grid grid-cols-2 gap-2">
          {([
            { type: 'horizontal' as FrontOrientation, label: 'Rost orizontal', desc: 'Front pe inaltime' },
            { type: 'vertical'   as FrontOrientation, label: 'Rost vertical',  desc: 'Front pe latime' },
          ]).map(item => (
            <div
              key={item.type}
              draggable
              onDragStart={() => setDraggingOrientation(item.type)}
              onDragEnd={() => { setDraggingOrientation(null); setHoveredZoneId(null); }}
              onClick={() => selectedFrontZoneId ? addSubZoneToLeaf(selectedFrontZoneId, item.type) : addZone(item.type)}
              className="flex flex-col items-center gap-1.5 p-2.5 bg-white border border-stone-200 rounded-lg cursor-grab hover:border-amber-400 hover:bg-amber-50 transition-colors select-none"
              title={item.desc}
            >
              {item.type === 'horizontal' ? (
                <div className="flex flex-col gap-0.5">
                  <div className="w-10 h-2.5 bg-amber-300 rounded-sm border border-amber-400" />
                  <div className="w-10 h-2.5 bg-amber-300 rounded-sm border border-amber-400" />
                </div>
              ) : (
                <div className="flex gap-0.5">
                  <div className="w-4 h-7 bg-teal-300 rounded-sm border border-teal-400" />
                  <div className="w-4 h-7 bg-teal-300 rounded-sm border border-teal-400" />
                </div>
              )}
              <span className="text-xs text-stone-600 text-center leading-tight">{item.label}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-stone-400 mt-1.5 text-center">
          {draggingOrientation
            ? 'Trage pe o zona din preview pentru pozitionare inteligenta'
            : selectedFrontZoneId
            ? 'Click imparte zona selectata | drag pe preview seteaza locatia'
            : 'Click adauga la corp intreg | drag pe o zona structurala'}
        </p>
      </div>

      {/* Structural drop preview */}
      <div className="flex justify-center">
        <StructuralDropPreview
          config={config}
          dropMode={draggingOrientation ? 'front' : null}
          hoveredZoneId={hoveredZoneId}
          onHoverZone={setHoveredZoneId}
          onDropZone={handleDropZone}
          frontZoneRects={frontZoneRects}
          selectedFrontZoneId={selectedFrontZoneId}
          onSelectFrontZone={id => setSelectedFrontZoneId(prev => prev === id ? null : id)}
        />
      </div>

      {/* Front area offsets — compact */}
      <details className="group rounded-lg border border-stone-200 bg-stone-50 overflow-hidden">
        <summary className="flex items-center justify-between px-3 py-2 cursor-pointer select-none list-none">
          <span className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Ajustare manuala zona</span>
          <span className="text-[10px] font-mono text-stone-400 flex items-center gap-2">
            {Math.round(areaW)} × {Math.round(areaH)} mm
            <ChevronRight size={12} className="text-stone-300 group-open:rotate-90 transition-transform" />
          </span>
        </summary>
        <div className="px-3 pb-2.5 pt-1 bg-white border-t border-stone-100 space-y-0.5">
          <div className="grid grid-cols-2 gap-x-3 gap-y-0">
            <Row label="Sus"><NumInput value={fa.offset_top_mm} onChange={v => setFa({ offset_top_mm: v })} min={0} max={config.dims.height_mm - 10} /></Row>
            <Row label="Jos"><NumInput value={fa.offset_bottom_mm} onChange={v => setFa({ offset_bottom_mm: v })} min={0} max={config.dims.height_mm - 10} /></Row>
            <Row label="Stanga"><NumInput value={fa.offset_left_mm} onChange={v => setFa({ offset_left_mm: v })} min={0} max={config.dims.width_mm - 10} /></Row>
            <Row label="Dreapta"><NumInput value={fa.offset_right_mm} onChange={v => setFa({ offset_right_mm: v })} min={0} max={config.dims.width_mm - 10} /></Row>
          </div>
          {(fa.offset_top_mm > 0 || fa.offset_bottom_mm > 0 || fa.offset_left_mm > 0 || fa.offset_right_mm > 0) && (
            <button onClick={() => setFa(defaultFrontArea())} className="text-[10px] text-stone-400 hover:text-stone-600 underline mt-1">
              Reseteaza la corp intreg
            </button>
          )}
        </div>
      </details>

      {/* Zone tree editor */}
      {config.front_zones.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide">Structura fronturi</p>
          {config.front_zones.map((z, i) => {
            // Determine available mm for this root zone
            let rootAvailH: number, rootAvailW: number;
            if (z.bounds) {
              const b = z.bounds;
              rootAvailH = H - b.outer_top_mm - b.outer_bottom_mm;
              rootAvailW = W - b.outer_left_mm - b.outer_right_mm;
            } else {
              rootAvailH = areaH;
              rootAvailW = areaW;
            }
            const rootOuterMm = z.orientation === 'horizontal' ? rootAvailH : rootAvailW;
            return (
              <FrontZoneEditor key={z.id} zone={z}
                onChange={nz => updateZone(i, nz)} onDelete={() => deleteZone(i)}
                outerMm={rootOuterMm} gaps={config.gaps} />
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── STRUCTURA INTERIOARA ─────────────────────────────────────────────────────

const INTERIOR_PALETTE: { type: InteriorElementType; label: string; description: string; color: string }[] = [
  { type: 'fixed_shelf', label: 'Polita fixa',       description: 'Fund intermediar insurubat de laterale', color: '#86efac' },
  { type: 'divider',     label: 'Perete intermediar', description: 'Separator vertical al interiorului',    color: '#a5b4fc' },
  { type: 'shelf',       label: 'Polita mobila',      description: 'Polita pe suporti, demontabila',        color: '#bbf7d0' },
  { type: 'back_panel',  label: 'Spate plin',          description: 'Placa PAL in interiorul corpului',      color: '#e2e8f0' },
  { type: 'drawer',      label: 'Cutie sertar',       description: 'Cutie sertar Blum Tandem (drag de jos in sus)', color: '#fde68a' },
  { type: 'fixed_face',  label: 'Fata fixa',          description: 'Panou corp fixat pe fata (front fals, nedeschizabil)', color: '#fca5a5' },
];

// ─── DrawerElementEditor ──────────────────────────────────────────────────────

function DrawerElementEditor({ el, onChange, config }: {
  el: InteriorElement;
  onChange: (e: InteriorElement) => void;
  config: BodyV2Config;
}) {
  const frontType = el.drawer_front_type ?? 'applied';
  const sideH = el.drawer_side_height_mm ?? 115;
  const distBelow = el.drawer_distance_from_below_mm ?? 10;

  const innerDepth = config.dims.depth_mm
    - config.lateral_left.setback_front_mm
    - config.lateral_left.setback_back_mm;

  // Ia in calcul back_panel din aceeasi coloana SI aceeasi zona (reduce adancimea efectiva).
  // Un back_panel adaugat sub o polita NU trebuie sa afecteze sertarele din zona de deasupra.
  const topT_mm = config.top.construction !== 'none'
    ? (config.top.construction === 'full' ? config.top.thickness_mm : config.top.rail_front_width_mm)
    : 0;
  const colCenter = el.column_left_mm != null && el.column_right_mm != null
    ? (el.column_left_mm + el.column_right_mm) / 2
    : (config.dims.width_mm
        - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
        - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0)) / 2;
  // Fundul zonei sertarului in coordonate inner (de la topul interior al corpului)
  const drawerZoneBottomInner = el.zone_bottom_mm != null
    ? el.zone_bottom_mm - topT_mm
    : Infinity;
  const backPanel = config.interior_elements.find(bp => {
    if (bp.type !== 'back_panel') return false;
    const bpLeft = bp.column_left_mm ?? 0;
    const bpRight = bp.column_right_mm ?? (config.dims.width_mm
      - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
      - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0));
    if (!(bpLeft <= colCenter + 0.5 && bpRight >= colCenter - 0.5)) return false;
    // Back_panel-ul trebuie sa fie in aceeasi zona: topul lui < fundul zonei sertarului
    const bpTopInner = bp.y_from_inner_top_mm ?? 0;
    return bpTopInner < drawerZoneBottomInner - 0.5;
  });
  const effectiveDepth = backPanel
    ? innerDepth - backPanel.thickness_mm - (backPanel.setback_back_mm ?? 0)
    : innerDepth;
  const railLen = calcBlumRailLength(effectiveDepth, frontType);

  const colW = (el.column_left_mm != null && el.column_right_mm != null)
    ? el.column_right_mm - el.column_left_mm
    : (config.dims.width_mm
        - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
        - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0));
  const boxOuterW = Math.round(colW - 13);

  return (
    <div className="space-y-1 px-3 py-2 bg-white">
      <Row label="Tip cutie">
        <Sel<DrawerFrontType>
          value={frontType}
          onChange={v => onChange({ ...el, drawer_front_type: v })}
          options={[
            { value: 'applied', label: 'Front aplicat (cutia la nivelul fetei)' },
            { value: 'inset',   label: 'Front incadrat (cutia retrasa 18mm)' },
          ]}
        />
      </Row>
      <Row label="Inaltime laterala">
        <NumInput
          value={sideH}
          onChange={v => onChange({ ...el, drawer_side_height_mm: v })}
          min={50} max={400}
        />
      </Row>
      <Row label="Distanta de jos">
        <NumInput
          value={distBelow}
          onChange={v => onChange({ ...el, drawer_distance_from_below_mm: v })}
          min={0} max={200}
        />
      </Row>
      <div className="flex items-center justify-between pt-1 border-t border-stone-100 text-[10px] text-stone-400">
        <span>Sina Blum Tandem recomandata</span>
        <span className="font-mono font-semibold text-amber-700">{railLen} mm</span>
      </div>
      <div className="flex items-center justify-between text-[10px] text-stone-400">
        <span>Latime exterioara cutie</span>
        <span className="font-mono">{boxOuterW} mm</span>
      </div>
    </div>
  );
}

// ─── FixedFaceElementEditor ───────────────────────────────────────────────────

function FixedFaceElementEditor({ el, onChange, config }: {
  el: InteriorElement;
  onChange: (e: InteriorElement) => void;
  config: BodyV2Config;
}) {
  const setT = el.face_setback_top_mm    ?? 0;
  const setB = el.face_setback_bottom_mm ?? 0;
  const setL = el.face_setback_left_mm   ?? 0;
  const setR = el.face_setback_right_mm  ?? 0;
  const T    = el.thickness_mm ?? 18;

  const panelW = Math.max(0, config.dims.width_mm  - setL - setR);
  const panelH = Math.max(0, config.dims.height_mm - setT - setB);

  return (
    <div className="space-y-1 px-3 py-2 bg-white">
      <Row label="Grosime">
        <NumInput value={T} onChange={v => onChange({ ...el, thickness_mm: v })} min={3} max={40} />
      </Row>
      <div className="text-[10px] text-stone-400 font-medium uppercase tracking-wide pt-1 pb-0.5">
        Retrageri fata corpului (mm)
      </div>
      <Row label="Sus">
        <NumInput value={setT} onChange={v => onChange({ ...el, face_setback_top_mm: v })} min={0} />
      </Row>
      <Row label="Jos">
        <NumInput value={setB} onChange={v => onChange({ ...el, face_setback_bottom_mm: v })} min={0} />
      </Row>
      <Row label="Stanga">
        <NumInput value={setL} onChange={v => onChange({ ...el, face_setback_left_mm: v })} min={0} />
      </Row>
      <Row label="Dreapta">
        <NumInput value={setR} onChange={v => onChange({ ...el, face_setback_right_mm: v })} min={0} />
      </Row>
      <div className="pt-1 border-t border-stone-100 space-y-0.5">
        <div className="flex items-center justify-between text-[10px] text-stone-400">
          <span>Dimensiuni panou</span>
          <span className="font-mono font-semibold text-rose-600">{panelW} × {panelH} mm</span>
        </div>
        {(panelW <= 0 || panelH <= 0) && (
          <p className="text-[10px] text-red-500">Retrageri prea mari — panoul ar fi 0 sau negativ!</p>
        )}
        {setT === 0 && setB === 0 && setL === 0 && setR === 0 && (
          <p className="text-[10px] text-amber-600">
            Acopera toata fata corpului. Seteaza retrageri pentru a lasa spatiu fronturilor.
          </p>
        )}
      </div>
    </div>
  );
}

// ─── InteriorElementEditor ────────────────────────────────────────────────────

function InteriorElementEditor({ el, onChange, onDelete, distanceToNext, distanceToPrev, prevBottomMm, prevLeftMm, dragHandleProps, config }: {
  el: InteriorElement;
  onChange: (e: InteriorElement) => void;
  onDelete: () => void;
  distanceToNext: number | null;
  distanceToPrev: number | null;
  prevBottomMm: number | null; // muchia de jos a obstacolului de deasupra (inner coords)
  prevLeftMm: number; // marginea dreapta a obstacolului din stanga (inner coords), 0 daca nu exista
  dragHandleProps: React.HTMLAttributes<HTMLDivElement>;
  config: BodyV2Config;
}) {
  const [open, setOpen] = useState(true);
  const innerW = config.dims.width_mm
    - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
    - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0);
  function set<K extends keyof InteriorElement>(k: K, v: InteriorElement[K]) {
    onChange({ ...el, [k]: v });
  }

  // Cand utilizatorul schimba spatiul gol de deasupra politei, actualizam distance_from_prev_mm
  // si recalculam y_from_inner_top_mm = prevBottomMm + noua_distanta
  function setDistanceToPrev(v: number) {
    const newYFromTop = prevBottomMm != null ? prevBottomMm + v : v;
    onChange({ ...el, distance_from_prev_mm: v, y_from_inner_top_mm: newYFromTop });
  }

  const info = INTERIOR_PALETTE.find(p => p.type === el.type) ?? INTERIOR_PALETTE[0];
  const isDivider = el.type === 'divider';
  const isDrawer = el.type === 'drawer';
  const isFixedFace = el.type === 'fixed_face';

  const elementLabel = isDrawer
    ? `Cutie sertar · ${el.drawer_side_height_mm ?? 115}mm · ${el.drawer_front_type === 'inset' ? 'incadrat' : 'aplicat'}`
    : isFixedFace
      ? `Fata fixa · ${Math.max(0, config.dims.width_mm - (el.face_setback_left_mm ?? 0) - (el.face_setback_right_mm ?? 0))} × ${Math.max(0, config.dims.height_mm - (el.face_setback_top_mm ?? 0) - (el.face_setback_bottom_mm ?? 0))} mm`
      : info.label;

  return (
    <div className="border border-stone-200 rounded-lg overflow-hidden">
      <div className="flex items-center gap-1.5 px-2 py-2 bg-stone-50">
        <div {...dragHandleProps} className="cursor-grab active:cursor-grabbing text-stone-300 hover:text-stone-500 px-0.5">
          <GripVertical size={13} />
        </div>
        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: info.color, border: '1px solid #94a3b8' }} />
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-1 flex-1 text-left min-w-0">
          {open ? <ChevronDown size={12} className="text-stone-400 shrink-0" /> : <ChevronRight size={12} className="text-stone-400 shrink-0" />}
          <span className="text-xs font-medium text-stone-700 truncate">{elementLabel}</span>
        </button>
        <button onClick={onDelete} className="text-stone-300 hover:text-red-400 transition-colors shrink-0">
          <Trash2 size={12} />
        </button>
      </div>

      {open && (
        <div className="bg-white">
          {isDrawer ? (
            <DrawerElementEditor el={el} onChange={onChange} config={config} />
          ) : isFixedFace ? (
            <FixedFaceElementEditor el={el} onChange={onChange} config={config} />
          ) : (
            <div className="px-3 py-2 space-y-1">
              <Row label="Grosime">
                <NumInput value={el.thickness_mm} onChange={v => set('thickness_mm', v)} min={3} max={40} />
              </Row>
              {!isDivider && (
                <Row label="Spatiu de sus (mm)">
                  <NumInput
                    value={Math.max(0, Math.round(distanceToPrev ?? el.distance_from_prev_mm))}
                    onChange={v => setDistanceToPrev(v)}
                    min={0} max={2000}
                  />
                </Row>
              )}
              {el.type === 'back_panel' && (
                <Row label="Inaltime (0=auto)">
                  <NumInput value={el.height_mm} onChange={v => set('height_mm', v)} min={0} max={2000} />
                </Row>
              )}
              {isDivider && (
                <Row label="Spatiu gol stanga (mm)">
                  <NumInput
                    value={Math.max(0, Math.round(el.position_x - el.thickness_mm / 2 - prevLeftMm))}
                    onChange={v => set('position_x', prevLeftMm + v + el.thickness_mm / 2)}
                    min={1}
                    max={innerW - prevLeftMm - el.thickness_mm - 1}
                  />
                </Row>
              )}
              <Row label="Retragere fata">
                <NumInput value={el.setback_front_mm ?? 0} onChange={v => set('setback_front_mm', v)} />
              </Row>
              <Row label="Retragere spate">
                <NumInput value={el.setback_back_mm ?? 0} onChange={v => set('setback_back_mm', v)} />
              </Row>
              {el.type === 'fixed_shelf' && (
                <>
                  <Row label="Imbinare stanga">
                    <Sel value={el.joint_left} onChange={v => set('joint_left', v)} options={[
                      { value: 'inset', label: 'Incadrat' }, { value: 'overlay', label: 'Exterior' },
                    ]} />
                  </Row>
                  <Row label="Imbinare dreapta">
                    <Sel value={el.joint_right} onChange={v => set('joint_right', v)} options={[
                      { value: 'inset', label: 'Incadrat' }, { value: 'overlay', label: 'Exterior' },
                    ]} />
                  </Row>
                </>
              )}
              {!isDivider && distanceToNext !== null && (
                <div className="flex items-center justify-between pt-1 border-t border-stone-100 mt-1">
                  <span className="text-xs text-stone-400">Distanta de jos</span>
                  <span className={`text-xs font-mono font-semibold ${distanceToNext < 0 ? 'text-red-500' : 'text-stone-500'}`}>
                    {Math.round(distanceToNext)} mm
                    {distanceToNext < 0 && <span className="ml-1 text-red-400">(suprapunere!)</span>}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── InteriorTab ──────────────────────────────────────────────────────────────

// Inaltimea implicita a lateralei recomandata per lungime sina Blum Tandem
const BLUM_DEFAULT_SIDE_HEIGHT: Record<number, number> = {
  270: 86,
  350: 115,
  400: 115,
  450: 115,
  500: 115,
  550: 115,
};

function InteriorTab({ config, onChange }: { config: BodyV2Config; onChange: (c: BodyV2Config) => void }) {
  const [draggingType, setDraggingType] = useState<InteriorElementType | null>(null);
  const [hoveredZoneId, setHoveredZoneId] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);

  // Cand adancimea corpului se schimba, recalculeaza drawer_side_height_mm pentru toate sertarele
  // astfel incat sa fie compatibil cu noua sina Blum selectata automat.
  const prevDepthRef = useRef(config.dims.depth_mm);
  useEffect(() => {
    const prevDepth = prevDepthRef.current;
    const newDepth = config.dims.depth_mm;
    if (prevDepth === newDepth) return;
    prevDepthRef.current = newDepth;

    const innerDepth = newDepth
      - config.lateral_left.setback_front_mm
      - config.lateral_left.setback_back_mm;

    const hasDrawers = config.interior_elements.some(e => e.type === 'drawer');
    if (!hasDrawers) return;

    const topT_mm2 = config.top.construction !== 'none'
      ? (config.top.construction === 'full' ? config.top.thickness_mm : config.top.rail_front_width_mm)
      : 0;

    const updated = config.interior_elements.map(e => {
      if (e.type !== 'drawer') return e;
      const colLeft = e.column_left_mm ?? 0;
      const colRight = e.column_right_mm ?? (config.dims.width_mm
        - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
        - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0));
      const colCenter = (colLeft + colRight) / 2;
      const drawerZoneBottomInner2 = e.zone_bottom_mm != null ? e.zone_bottom_mm - topT_mm2 : Infinity;
      const backPanel = config.interior_elements.find(bp => {
        if (bp.type !== 'back_panel') return false;
        const bpLeft = bp.column_left_mm ?? 0;
        const bpRight = bp.column_right_mm ?? (config.dims.width_mm
          - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
          - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0));
        if (!(bpLeft <= colCenter + 0.5 && bpRight >= colCenter - 0.5)) return false;
        const bpTopInner = bp.y_from_inner_top_mm ?? 0;
        return bpTopInner < drawerZoneBottomInner2 - 0.5;
      });
      const effectiveDepth = backPanel
        ? innerDepth - backPanel.thickness_mm - (backPanel.setback_back_mm ?? 0)
        : innerDepth;
      const railLen = calcBlumRailLength(effectiveDepth, e.drawer_front_type ?? 'applied');
      const recommendedH = BLUM_DEFAULT_SIDE_HEIGHT[railLen] ?? 115;
      return { ...e, drawer_side_height_mm: recommendedH };
    });

    onChange({ ...config, interior_elements: updated });
  }, [config.dims.depth_mm]);

  const innerHeight = config.dims.height_mm
    - (config.top.construction !== 'none' ? config.top.thickness_mm : 0)
    - (config.bottom.construction !== 'none' ? config.bottom.thickness_mm : 0);
  const innerWidth = config.dims.width_mm
    - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
    - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0);

  function getDistanceToNext(el: InteriorElement, idx: number): number | null {
    if (el.type === 'divider') return null;
    const afterIdx = config.interior_elements.slice(idx + 1).findIndex(e => e.type !== 'divider');
    if (afterIdx === -1) {
      const sp = calcShelfPositions(config, innerHeight).find(s => s.el.id === el.id);
      if (!sp) return null;
      return innerHeight - sp.yFromTop - sp.effectiveH;
    }
    return config.interior_elements[idx + 1 + afterIdx].distance_from_prev_mm;
  }

  // Gaseste marginea dreapta a obstacolului din stanga unui perete intermediar (in coordonate inner).
  // Returneaza 0 daca nu exista obstacol (laterala stanga e punctul de referinta).
  function getPrevRightMm(el: InteriorElement): number {
    if (el.type !== 'divider') return 0;
    const myLeft = el.position_x - el.thickness_mm / 2;
    const dividers = config.interior_elements.filter(d => d.type === 'divider' && d.id !== el.id);
    // Gasim divider-ul cel mai din dreapta care e totusi in stanga acestuia
    let best = 0;
    for (const d of dividers) {
      const dRight = d.position_x + d.thickness_mm / 2;
      if (dRight <= myLeft + 0.5 && dRight > best) best = dRight;
    }
    return best;
  }

  // Gaseste muchia de jos a obstacolului vizual de deasupra unui element (in coordonate inner).
  // Ia in calcul atat elementele din aceeasi coloana exacta, cat si elementele full-width sau din
  // coloane care se suprapun cu coloana acestui element (ex: polite full-width deasupra unei coloane).
  function getPrevBottomMm(el: InteriorElement): number | null {
    if (el.type === 'divider') return null;
    const allPos = calcShelfPositions(config, innerHeight);
    const sp = allPos.find(s => s.el.id === el.id);
    if (!sp) return null;

    const elLeft = el.column_left_mm ?? 0;
    const elRight = el.column_right_mm ?? innerWidth;

    // Toate elementele care se suprapun orizontal cu coloana acestui element si sunt DEASUPRA lui
    const above = allPos.filter(s => {
      if (s.el.id === el.id) return false;
      if (s.el.type === 'divider') return false;
      const sLeft = s.el.column_left_mm ?? 0;
      const sRight = s.el.column_right_mm ?? innerWidth;
      // suprapunere orizontala: centrul coloanei curente trebuie sa fie in coloana elementului de deasupra
      const elCenter = (elLeft + elRight) / 2;
      const overlaps = sLeft <= elCenter + 0.5 && sRight >= elCenter - 0.5;
      return overlaps && (s.yFromTop + s.effectiveH) <= sp.yFromTop + 0.5;
    });

    if (above.length === 0) return 0; // niciun obstacol deasupra: muchia e topul interior
    // Luam elementul cel mai de jos (muchia de jos cea mai mare) din cele de deasupra
    const closest = above.reduce((best, s) =>
      (s.yFromTop + s.effectiveH) > (best.yFromTop + best.effectiveH) ? s : best
    );
    return closest.yFromTop + closest.effectiveH;
  }

  // Calculeaza spatiul gol deasupra elementului (de la marginea de jos a obstacolului anterior pana la
  // muchia de sus a acestui element). Aceasta este valoarea pe care utilizatorul o vede si o editeaza.
  function getDistanceToPrev(el: InteriorElement): number | null {
    if (el.type === 'divider') return null;
    const allPos = calcShelfPositions(config, innerHeight);
    const sp = allPos.find(s => s.el.id === el.id);
    if (!sp) return null;
    const prevBottom = getPrevBottomMm(el);
    if (prevBottom === null) return sp.yFromTop;
    return sp.yFromTop - prevBottom;
  }

  // Sum thickness of all back_panel elements that overlap a vertical range [topMm, bottomMm]
  function calcBackPanelSetback(topMm: number, bottomMm: number): number {
    const shelfPos = calcShelfPositions(config, innerHeight);
    const topT = config.top.construction !== 'none'
      ? (config.top.construction === 'full' ? config.top.thickness_mm : config.top.rail_front_width_mm)
      : 0;
    return config.interior_elements
      .filter(e => e.type === 'back_panel')
      .reduce((sum, e) => {
        const sp = shelfPos.find(s => s.el.id === e.id);
        if (!sp) return sum;
        const elTop = topT + sp.yFromTop;
        const elBot = elTop + sp.effectiveH;
        // overlaps if ranges intersect
        if (elTop < bottomMm && elBot > topMm) return sum + e.thickness_mm;
        return sum;
      }, 0);
  }

  // Smart placement: given a structural zone, compute distance_from_prev / position_x
  function addElementInZone(type: InteriorElementType, zone: StructuralZone) {
    // fixed_face covers the entire cabinet front — zone-based placement doesn't apply
    if (type === 'fixed_face') {
      const defaults = defaultFixedFaceElement();
      onChange({ ...config, interior_elements: [...config.interior_elements, { ...defaults, id: uid() }] });
      setDraggingType(null);
      setHoveredZoneId(null);
      return;
    }

    const { dims, top } = config;
    const topT = top.construction !== 'none'
      ? (top.construction === 'full' ? top.thickness_mm : top.rail_front_width_mm)
      : 0;

    const autoSetback = type !== 'back_panel'
      ? calcBackPanelSetback(zone.topMm, zone.bottomMm)
      : 0;

    let el: InteriorElement = {
      id: uid(), type,
      thickness_mm: 18,
      distance_from_prev_mm: 100,
      height_mm: 0,
      position_x: 0,
      setback_front_mm: 0, setback_back_mm: autoSetback,
      joint_left: 'inset', joint_right: 'inset',
    };

    if (type === 'divider') {
      // position_x = center of divider in mm from inner-left face
      const leftT = config.lateral_left.present ? config.lateral_left.thickness_mm : 0;
      const rightT = config.lateral_right.present ? config.lateral_right.thickness_mm : 0;
      const innerW = dims.width_mm - leftT - rightT;
      const centerX = (zone.leftMm + zone.rightMm) / 2 - leftT;

      const zoneTopInner = zone.topMm - topT;
      const zoneBotInner = zone.bottomMm - topT;

      el = {
        ...el,
        position_x: Math.round(Math.max(1, Math.min(innerW - 1, centerX))),
        zone_top_mm: zoneTopInner,
        zone_bottom_mm: zoneBotInner,
      };
    } else {
      // distance_from_prev = zone.topMm - topT (distance from top of inner box to top of zone)
      // This is the distance from the obstacle above the zone to the top of the zone.
      // Find previous obstacle to this zone in the stacked list
      const existingNonDiv = config.interior_elements.filter(e => e.type !== 'divider');
      const shelfPosAbove = calcShelfPositions(config, innerHeight);

      // The top of the zone (in cabinet coords) is zone.topMm.
      // The obstacle above is zone.topObstacle.
      // distance_from_prev = zone.topMm - (topT + cursor_before_this_zone)
      // Find cursor position just after the topObstacle
      if (zone.topObstacle.type === 'top') {
        // First element: distance from top of inner box
        el = { ...el, distance_from_prev_mm: Math.round(zone.topMm - topT) };
      } else {
        // topObstacle is a shelf — distance = zone.topMm - bottomEdge of that shelf
        const sp = shelfPosAbove.find(s => s.el.id === zone.topObstacle.id);
        if (sp) {
          const shelfBottomMm = topT + sp.yFromTop + sp.effectiveH;
          el = { ...el, distance_from_prev_mm: Math.max(0, Math.round(zone.topMm - shelfBottomMm)) };
        }
      }

      // For back_panel: height = zone height, column bounds from zone
      if (type === 'back_panel') {
        const leftT = config.lateral_left.present ? config.lateral_left.thickness_mm : 0;
        el = {
          ...el,
          height_mm: Math.round(zone.bottomMm - zone.topMm),
          column_left_mm:  Math.round(zone.leftMm  - leftT),
          column_right_mm: Math.round(zone.rightMm - leftT),
          y_from_inner_top_mm: Math.round(zone.topMm - topT),
        };
      }

      // For shelves: record column bounds and absolute Y from inner top
      if (type === 'fixed_shelf' || type === 'shelf') {
        const leftT = config.lateral_left.present ? config.lateral_left.thickness_mm : 0;
        el = {
          ...el,
          column_left_mm:     Math.round(zone.leftMm  - leftT),
          column_right_mm:    Math.round(zone.rightMm - leftT),
          y_from_inner_top_mm: Math.round(zone.topMm  - topT),
        };
      }

      // For drawer: placed with fixed relative distance from below obstacle
      if (type === 'drawer') {
        const leftT = config.lateral_left.present ? config.lateral_left.thickness_mm : 0;
        const colLeft = Math.round(zone.leftMm - leftT);
        const colRight = Math.round(zone.rightMm - leftT);
        el = {
          ...el,
          thickness_mm: 0,
          column_left_mm: colLeft,
          column_right_mm: colRight,
          // zone_bottom_mm saves the bottom of the zone so the viewport knows
          // from which floor to start stacking drawers (fund or shelf above)
          zone_bottom_mm: Math.round(zone.bottomMm),
          drawer_front_type: 'applied',
          drawer_side_height_mm: 115,
          drawer_distance_from_below_mm: 10,
        };
      }
    }

    // Insert in correct order (sorted by distance_from_prev for non-dividers; dividers appended)
    const newElements = [...config.interior_elements, el];
    onChange({ ...config, interior_elements: newElements });
    setDraggingType(null);
    setHoveredZoneId(null);
  }

  function addElement(type: InteriorElementType) {
    const autoSetback = type !== 'back_panel' ? calcBackPanelSetback(0, Infinity) : 0;
    const base = {
      id: uid(), type,
      thickness_mm: type === 'drawer' ? 0 : 18,
      distance_from_prev_mm: 100, height_mm: 0, position_x: 0,
      setback_front_mm: 0, setback_back_mm: autoSetback,
      joint_left: 'inset' as CornerJoint, joint_right: 'inset' as CornerJoint,
    };
    let extra = {};
    if (type === 'drawer') {
      extra = {
        drawer_front_type: 'applied' as DrawerFrontType,
        drawer_side_height_mm: 115,
        drawer_distance_from_below_mm: 10,
      };
    }
    if (type === 'fixed_face') {
      const defaults = defaultFixedFaceElement();
      onChange({ ...config, interior_elements: [...config.interior_elements, { ...defaults, id: uid() }] });
      return;
    }
    onChange({ ...config, interior_elements: [...config.interior_elements, { ...base, ...extra }] });
  }

  function updateEl(i: number, el: InteriorElement) {
    const arr = [...config.interior_elements]; arr[i] = el;
    onChange({ ...config, interior_elements: arr });
  }

  function deleteEl(i: number) {
    onChange({ ...config, interior_elements: config.interior_elements.filter((_, idx) => idx !== i) });
  }

  function handleReorderDrop(toIdx: number) {
    if (dragIdx === null || dragIdx === toIdx) return;
    const arr = [...config.interior_elements];
    const [moved] = arr.splice(dragIdx, 1);
    arr.splice(toIdx > dragIdx ? toIdx - 1 : toIdx, 0, moved);
    onChange({ ...config, interior_elements: arr });
    setDragIdx(null); setDropIdx(null);
  }

  const elements = config.interior_elements;
  const stackEls = elements.filter(e => e.type !== 'divider');

  return (
    <div className="space-y-3">
      {/* Palette */}
      <div className="p-2 bg-stone-50 rounded-lg border border-stone-200">
        <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Paleta elemente</p>
        <div className="grid grid-cols-2 gap-1.5">
          {INTERIOR_PALETTE.map(item => (
            <div
              key={item.type}
              draggable
              onDragStart={() => setDraggingType(item.type)}
              onDragEnd={() => { setDraggingType(null); setHoveredZoneId(null); }}
              onClick={() => addElement(item.type)}
              title={item.description}
              className="flex items-center gap-2 p-2 bg-white border border-stone-200 rounded-lg cursor-grab hover:border-amber-400 hover:bg-amber-50 transition-colors select-none"
            >
              <span className="w-4 h-4 rounded-sm shrink-0" style={{ background: item.color, border: '1px solid #94a3b8' }} />
              <span className="text-xs text-stone-700 leading-tight">{item.label}</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-stone-400 mt-1.5 text-center">
          {draggingType
            ? 'Trage pe o zona din preview pentru plasare inteligenta'
            : 'Click adauga la sfarsit | drag pe preview seteaza pozitia'}
        </p>
      </div>

      {/* Structural drop preview */}
      <div className="flex justify-center">
        <StructuralDropPreview
          config={config}
          dropMode={draggingType ? 'interior' : null}
          hoveredZoneId={hoveredZoneId}
          onHoverZone={setHoveredZoneId}
          onDropZone={zone => draggingType && addElementInZone(draggingType, zone)}
        />
      </div>

      {/* Element list with drag-to-reorder */}
      <div className={`rounded-lg border-2 border-dashed transition-colors border-stone-200 bg-white ${elements.length === 0 ? 'min-h-[60px]' : ''}`}>
        {elements.length === 0 ? (
          <div className="flex items-center justify-center h-14">
            <span className="text-xs text-stone-400">Trage un element pe preview sau apasa pe el</span>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {elements.map((el, i) => (
              <div
                key={el.id}
                onDragOver={e => { e.preventDefault(); if (dragIdx !== null) setDropIdx(i); }}
                onDrop={e => { e.preventDefault(); if (dragIdx !== null) handleReorderDrop(i); }}
                className={`transition-all ${dropIdx === i && dragIdx !== null ? 'border-t-2 border-amber-400' : ''}`}
              >
                <InteriorElementEditor
                  el={el}
                  onChange={e => updateEl(i, e)}
                  onDelete={() => deleteEl(i)}
                  distanceToNext={getDistanceToNext(el, i)}
                  distanceToPrev={getDistanceToPrev(el)}
                  prevBottomMm={getPrevBottomMm(el)}
                  prevLeftMm={getPrevRightMm(el)}
                  config={config}
                  dragHandleProps={{
                    draggable: true,
                    onDragStart: () => setDragIdx(i),
                    onDragEnd: () => { setDragIdx(null); setDropIdx(null); },
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {stackEls.length > 0 && (
        <div className="p-2 bg-stone-50 rounded-lg border border-stone-100 text-xs text-stone-500">
          <span className="font-medium text-stone-600">Interior disponibil: </span>
          <span className="font-mono">{innerHeight} mm</span>
        </div>
      )}
    </div>
  );
}

// ─── Material picker ──────────────────────────────────────────────────────────

const DEFAULT_SLOT: Omit<MaterialDecorSlot, 'index'> = {
  material_id: '',
  material_code: 'W960 ST7',
  material_name: 'Alb Perlat',
};

function MaterialPicker({ value, onChange, materials }: {
  value: MaterialDecorSlot;
  onChange: (s: MaterialDecorSlot) => void;
  materials: Material[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function h(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const filtered = materials.filter(m =>
    m.code.toLowerCase().includes(query.toLowerCase()) ||
    m.name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div ref={ref} className="relative flex-1 min-w-0">
      <button type="button" onClick={() => { setOpen(o => !o); setQuery(''); }}
        className="w-full flex items-center gap-1.5 px-2 py-1 text-xs border border-stone-200 rounded bg-white hover:border-stone-400 transition-colors text-left truncate">
        <span className="font-mono font-semibold text-stone-700 truncate">{value.material_code || '—'}</span>
        {value.material_name && <span className="text-stone-400 truncate">{value.material_name}</span>}
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 mt-1 w-64 bg-white border border-stone-200 rounded-lg shadow-xl">
          <div className="p-2 border-b border-stone-100">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-stone-50 rounded border border-stone-200">
              <Search size={11} className="text-stone-400 shrink-0" />
              <input autoFocus type="text" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Cod / nume..." className="flex-1 bg-transparent text-xs outline-none text-stone-700 placeholder-stone-400" />
            </div>
          </div>
          <div className="max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 && <p className="text-xs text-stone-400 px-3 py-2">Niciun rezultat</p>}
            {filtered.map(m => (
              <button key={m.id} type="button"
                onClick={() => { onChange({ ...value, material_id: m.id, material_code: m.code, material_name: m.name }); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-1.5 hover:bg-amber-50 text-left transition-colors ${value.material_id === m.id ? 'bg-amber-50' : ''}`}>
                {m.image_url && <img src={m.image_url} alt={m.code} className="w-6 h-6 rounded object-cover shrink-0 border border-stone-200" />}
                <div className="min-w-0">
                  <p className="text-xs font-mono font-semibold text-stone-800 truncate">{m.code}</p>
                  <p className="text-[10px] text-stone-500 truncate">{m.name}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DecorLegendSection({ title, slots, materials, onChange }: {
  title: string;
  slots: MaterialDecorSlot[];
  materials: Material[];
  onChange: (s: MaterialDecorSlot[]) => void;
}) {
  function updateSlot(idx: number, updated: MaterialDecorSlot) {
    onChange(slots.map((s, i) => i === idx ? updated : s));
  }
  function addSlot() {
    onChange([...slots, { ...DEFAULT_SLOT, index: slots.length + 1 }]);
  }
  function removeSlot(idx: number) {
    if (slots.length <= 1) return;
    onChange(slots.filter((_, i) => i !== idx).map((s, i) => ({ ...s, index: i + 1 })));
  }
  return (
    <div className="mb-4">
      <p className="text-xs font-semibold text-stone-600 mb-2">{title}</p>
      <div className="space-y-1.5">
        {slots.map((slot, idx) => (
          <div key={slot.index} className="flex items-center gap-2">
            <span className="w-5 h-5 flex items-center justify-center rounded bg-stone-200 text-stone-700 text-[10px] font-bold shrink-0">{slot.index}</span>
            <MaterialPicker value={slot} materials={materials} onChange={updated => updateSlot(idx, updated)} />
            {slots.length > 1 && (
              <button type="button" onClick={() => removeSlot(idx)} className="text-stone-300 hover:text-red-400 transition-colors shrink-0">
                <Trash2 size={12} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button type="button" onClick={addSlot}
        className="mt-2 flex items-center gap-1 text-[11px] text-stone-400 hover:text-amber-600 transition-colors">
        <Plus size={11} /> Adauga decor
      </button>
    </div>
  );
}

function MaterialeTab({ config, onChange }: { config: BodyV2Config; onChange: (cfg: BodyV2Config) => void }) {
  const [materials, setMaterials] = useState<Material[]>([]);

  useEffect(() => {
    supabase.from('materials').select('*').order('sort_order').then(({ data }) => {
      if (data) setMaterials(data as Material[]);
    });
  }, []);

  const palCorp  = config.pal_corp_decors  ?? [{ index: 1, ...DEFAULT_SLOT }];
  const palSpate = config.pal_spate_decors ?? [{ index: 1, ...DEFAULT_SLOT }];
  const palFront = config.pal_front_decors ?? [{ index: 1, ...DEFAULT_SLOT }];
  const cantCorp  = config.cant_corp_decors  ?? [{ index: 1, ...DEFAULT_SLOT }];
  const cantFront = config.cant_front_decors ?? [{ index: 1, ...DEFAULT_SLOT }];

  return (
    <div className="space-y-3">
      <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
        <p className="text-[11px] text-amber-700 leading-relaxed">
          Defineste decorurile folosite. Fiecare decor primeste un numar (1, 2, 3...) care apare in tabelul de debitare.
        </p>
      </div>
      <div className="bg-white border border-stone-200 rounded-lg p-3">
        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-3">PAL Corp</p>
        <DecorLegendSection title="Material Corp" slots={palCorp} materials={materials}
          onChange={s => onChange({ ...config, pal_corp_decors: s })} />
        <DecorLegendSection title="Material Spate" slots={palSpate} materials={materials}
          onChange={s => onChange({ ...config, pal_spate_decors: s })} />
      </div>
      <div className="bg-white border border-stone-200 rounded-lg p-3">
        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-3">PAL Fronturi</p>
        <DecorLegendSection title="Material Fronturi" slots={palFront} materials={materials}
          onChange={s => onChange({ ...config, pal_front_decors: s })} />
      </div>
      <div className="bg-white border border-stone-200 rounded-lg p-3">
        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-3">Canturi</p>
        <DecorLegendSection title="Cant Corp" slots={cantCorp} materials={materials}
          onChange={s => onChange({ ...config, cant_corp_decors: s })} />
        <DecorLegendSection title="Cant Fronturi" slots={cantFront} materials={materials}
          onChange={s => onChange({ ...config, cant_front_decors: s })} />
      </div>
    </div>
  );
}

// ─── Edge toggle cells ────────────────────────────────────────────────────────

type EdgeKey = 'edgeband_top' | 'edgeband_bottom' | 'edgeband_left' | 'edgeband_right';
type EdgeDecorKey = 'edgeband_top_decor' | 'edgeband_bottom_decor' | 'edgeband_left_decor' | 'edgeband_right_decor';
const EDGE_SIDES: { k: EdgeKey; dk: EdgeDecorKey }[] = [
  { k: 'edgeband_left',   dk: 'edgeband_left_decor' },
  { k: 'edgeband_right',  dk: 'edgeband_right_decor' },
  { k: 'edgeband_top',    dk: 'edgeband_top_decor' },
  { k: 'edgeband_bottom', dk: 'edgeband_bottom_decor' },
];

function EdgeCell({ piece, side, maxDecors, onChange }: {
  piece: BodyV2Piece;
  side: typeof EDGE_SIDES[number];
  maxDecors: number;
  onChange: (p: BodyV2Piece) => void;
}) {
  const active = piece[side.k];
  const decor = (piece[side.dk] ?? 1);

  function cycleDecor(e: React.MouseEvent) {
    e.stopPropagation();
    if (!active) return;
    onChange({ ...piece, [side.dk]: decor >= maxDecors ? 1 : decor + 1 });
  }

  return (
    <div onClick={() => onChange({ ...piece, [side.k]: !active })}
      className={`w-7 h-6 flex items-center justify-center rounded cursor-pointer border select-none transition-colors ${
        active ? 'bg-amber-400 border-amber-500 text-white' : 'bg-stone-100 border-stone-200 text-stone-300 hover:bg-stone-200'
      }`}>
      {active
        ? <span className="text-[10px] font-bold leading-none" onClick={cycleDecor}>{decor}</span>
        : <span className="text-[9px] leading-none">—</span>
      }
    </div>
  );
}

// ─── REZULTAT ─────────────────────────────────────────────────────────────────

function RezultatTab({ config, onChange }: { config: BodyV2Config; onChange: (c: BodyV2Config) => void }) {
  const basePieces = calculateBodyV2Pieces(config);
  const [overrides, setOverrides] = useState<Record<string, Partial<BodyV2Piece>>>({});
  const pieces: BodyV2Piece[] = basePieces.map(p => ({ ...p, ...overrides[p.id] }));

  const [materials, setMaterials] = useState<Material[]>([]);
  useEffect(() => {
    supabase.from('materials').select('id, has_grain').then(({ data }) => {
      if (data) setMaterials(data as Material[]);
    });
  }, []);

  const corpMaterialId  = (config.pal_corp_decors  ?? [])[0]?.material_id ?? '';
  const frontMaterialId = (config.pal_front_decors ?? [])[0]?.material_id ?? '';
  const hasGrainCorp  = materials.find(m => m.id === corpMaterialId)?.has_grain ?? false;
  const hasGrainFront = materials.find(m => m.id === frontMaterialId)?.has_grain ?? false;

  // grainInvert: user can flip grain direction globally for a config
  const grainInvertCorp  = config.grain_invert_corp  ?? false;
  const grainInvertFront = config.grain_invert_front ?? false;

  function displayDims(p: BodyV2Piece): { d1: number; d2: number } {
    const hasGrain = p.category === 'front' ? hasGrainFront : hasGrainCorp;
    // Default (fara fibra): H primul, L al doilea
    if (!hasGrain) return { d1: p.height_mm, d2: p.width_mm };
    const gdir = grainInvertCorp && p.category !== 'front'
      ? (p.grain_direction === 'vertical' ? 'horizontal' : 'vertical')
      : grainInvertFront && p.category === 'front'
        ? (p.grain_direction === 'vertical' ? 'horizontal' : 'vertical')
        : p.grain_direction;
    // Cu fibra: 'vertical' => prima dim = height_mm (pe fibra); 'horizontal' => prima dim = width_mm
    return gdir === 'vertical'
      ? { d1: p.height_mm, d2: p.width_mm }
      : { d1: p.width_mm,  d2: p.height_mm };
  }

  function updatePiece(updated: BodyV2Piece) {
    setOverrides(prev => ({ ...prev, [updated.id]: { ...prev[updated.id], ...updated } }));

    // Propagate edgeband changes to config so they get saved
    onChange({
      ...config,
      edgeband_overrides: {
        ...(config.edgeband_overrides ?? {}),
        [updated.id]: {
          top:    updated.edgeband_top,
          bottom: updated.edgeband_bottom,
          left:   updated.edgeband_left,
          right:  updated.edgeband_right,
        },
      },
    });
  }

  const corpPieces  = pieces.filter(p => p.category === 'corp');
  const frontPieces = pieces.filter(p => p.category === 'front');
  const hdfPieces   = pieces.filter(p => p.category === 'hdf');

  const totalCorp  = corpPieces.reduce((s, p)  => s + (p.width_mm * p.height_mm * p.qty) / 1_000_000, 0);
  const totalFront = frontPieces.reduce((s, p) => s + (p.width_mm * p.height_mm * p.qty) / 1_000_000, 0);
  const totalHDF   = hdfPieces.reduce((s, p)   => s + (p.width_mm * p.height_mm * p.qty) / 1_000_000, 0);

  function edgeLengthByDecor(rows: BodyV2Piece[], decorKey: 'cant_corp_decors' | 'cant_front_decors') {
    const slots = config[decorKey] ?? [];
    const byDecor: Record<number, number> = {};
    for (const p of rows) {
      const add = (active: boolean, decor: number, len: number) => {
        if (!active) return;
        byDecor[decor] = (byDecor[decor] ?? 0) + len * p.qty;
      };
      add(p.edgeband_top,    p.edgeband_top_decor    ?? 1, p.width_mm);
      add(p.edgeband_bottom, p.edgeband_bottom_decor ?? 1, p.width_mm);
      add(p.edgeband_left,   p.edgeband_left_decor   ?? 1, p.height_mm);
      add(p.edgeband_right,  p.edgeband_right_decor  ?? 1, p.height_mm);
    }
    return slots.map(s => ({ slot: s, meters: (byDecor[s.index] ?? 0) / 1000 })).filter(x => x.meters > 0);
  }

  const edgeCorpByDecor  = edgeLengthByDecor(corpPieces,  'cant_corp_decors');
  const edgeFrontByDecor = edgeLengthByDecor(frontPieces, 'cant_front_decors');
  const cantCorpDecors   = config.cant_corp_decors  ?? [];
  const cantFrontDecors  = config.cant_front_decors ?? [];

  function PieceTable({ rows, label, color, decorSlots }: {
    rows: BodyV2Piece[]; label: string; color: string; decorSlots: MaterialDecorSlot[];
  }) {
    if (rows.length === 0) return null;
    const maxDecors = Math.max(1, decorSlots.length);
    const hasGrain = rows[0]?.category === 'front' ? hasGrainFront : hasGrainCorp;
    return (
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-1.5">
          <span className={`text-xs font-bold px-2 py-0.5 rounded ${color}`}>{label}</span>
          <span className="text-xs text-stone-400">{rows.reduce((s, p) => s + p.qty, 0)} piese</span>
          {hasGrain && (
            <span className="text-[10px] font-medium text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
              fibra activa
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200">
                <th className="text-left px-2 py-1.5 text-stone-500 font-medium">Denumire</th>
                <th className="text-right px-2 py-1.5 text-stone-500 font-medium w-12">
                  {hasGrain ? <span title="Prima dimensiune = directia fibrei" className="text-amber-600">D1↕</span> : 'H'}
                </th>
                <th className="text-right px-2 py-1.5 text-stone-500 font-medium w-12">
                  {hasGrain ? 'D2' : 'L'}
                </th>
                <th className="text-right px-2 py-1.5 text-stone-500 font-medium w-8">Buc</th>
                <th className="px-1 py-1.5 text-center text-stone-500 font-medium w-8 text-[10px]">St</th>
                <th className="px-1 py-1.5 text-center text-stone-500 font-medium w-8 text-[10px]">D</th>
                <th className="px-1 py-1.5 text-center text-stone-500 font-medium w-8 text-[10px]">S</th>
                <th className="px-1 py-1.5 text-center text-stone-500 font-medium w-8 text-[10px]">J</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => {
                const { d1, d2 } = displayDims(p);
                return (
                  <tr key={p.id} className={`border-b border-stone-100 ${i % 2 === 0 ? 'bg-white' : 'bg-stone-50'}`}>
                    <td className="px-2 py-1 text-stone-700 font-medium">{p.label}</td>
                    <td className="px-2 py-1 text-right font-mono text-stone-600">{d1}</td>
                    <td className="px-2 py-1 text-right font-mono text-stone-600">{d2}</td>
                    <td className="px-2 py-1 text-right font-mono text-stone-800 font-bold">{p.qty}</td>
                    {EDGE_SIDES.map(side => (
                      <td key={side.k} className="px-0.5 py-1 text-center">
                        <EdgeCell piece={p} side={side} maxDecors={maxDecors} onChange={updatePiece} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {maxDecors > 1 && (
          <div className="mt-1.5 flex flex-wrap gap-2 px-1">
            {decorSlots.map(s => (
              <span key={s.index} className="flex items-center gap-1 text-[10px] text-stone-500">
                <span className="w-4 h-4 flex items-center justify-center rounded bg-amber-400 text-white font-bold text-[9px]">{s.index}</span>
                {s.material_code}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {pieces.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10 text-stone-400">
          <Table2 size={28} className="mb-2 opacity-40" />
          <p className="text-sm">Configureaza corpul pentru a vedea lista de debitare</p>
        </div>
      )}
      {pieces.length > 0 && (
        <>
          <div className="text-[10px] text-stone-400 mb-3 bg-stone-50 rounded px-2 py-1.5 border border-stone-100">
            <span className="font-semibold text-stone-500">S</span> Sus &nbsp;
            <span className="font-semibold text-stone-500">J</span> Jos &nbsp;
            <span className="font-semibold text-stone-500">St</span> Stanga &nbsp;
            <span className="font-semibold text-stone-500">D</span> Dreapta — cifra = decor cant
          </div>
          {(hasGrainCorp || hasGrainFront) && (
            <div className="mb-3 p-2 bg-amber-50 border border-amber-100 rounded-lg space-y-1.5">
              <p className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide">Directie fibra</p>
              <p className="text-[10px] text-amber-600">D1 = dimensiunea pe lungimea fibrei (prima cifra)</p>
              {hasGrainCorp && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={grainInvertCorp}
                    onChange={e => onChange({ ...config, grain_invert_corp: e.target.checked })}
                    className="w-3.5 h-3.5 accent-amber-600" />
                  <span className="text-[11px] text-stone-600">Inverseaza fibra corp</span>
                </label>
              )}
              {hasGrainFront && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={grainInvertFront}
                    onChange={e => onChange({ ...config, grain_invert_front: e.target.checked })}
                    className="w-3.5 h-3.5 accent-amber-600" />
                  <span className="text-[11px] text-stone-600">Inverseaza fibra fronturi</span>
                </label>
              )}
            </div>
          )}
          <PieceTable rows={corpPieces}  label="PAL Corp"     color="bg-amber-100 text-amber-700"   decorSlots={cantCorpDecors} />
          <PieceTable rows={frontPieces} label="PAL Fronturi" color="bg-orange-100 text-orange-700"  decorSlots={cantFrontDecors} />
          <PieceTable rows={hdfPieces}   label="HDF Spate"    color="bg-slate-100 text-slate-600"    decorSlots={[]} />

          <div className="border-t border-stone-200 pt-3 mt-2">
            <p className="text-xs font-semibold text-stone-600 uppercase tracking-wide mb-2">Sumar materiale</p>
            <div className="space-y-1">
              {totalCorp > 0 && (config.pal_corp_decors?.length ? config.pal_corp_decors : [{ index: 1, material_id: '', material_code: '—', material_name: '' }]).map(slot => (
                <div key={slot.index} className="flex justify-between text-xs">
                  <span className="text-stone-500">Corp {slot.index} <span className="font-mono text-stone-400">{slot.material_code}</span></span>
                  <span className="font-mono font-semibold text-stone-700">{totalCorp.toFixed(4)} m²</span>
                </div>
              ))}
              {totalHDF > 0 && config.back_material !== 'pal' && (
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500">HDF Spate</span>
                  <span className="font-mono font-semibold text-stone-700">{totalHDF.toFixed(4)} m²</span>
                </div>
              )}
              {totalHDF > 0 && config.back_material === 'pal' && (config.pal_spate_decors?.length ? config.pal_spate_decors : [{ index: 1, material_id: '', material_code: '—', material_name: '' }]).map(slot => (
                <div key={slot.index} className="flex justify-between text-xs">
                  <span className="text-stone-500">Spate PAL {slot.index} <span className="font-mono text-stone-400">{slot.material_code}</span></span>
                  <span className="font-mono font-semibold text-stone-700">{totalHDF.toFixed(4)} m²</span>
                </div>
              ))}
              {totalFront > 0 && (config.pal_front_decors?.length ? config.pal_front_decors : [{ index: 1, material_id: '', material_code: '—', material_name: '' }]).map(slot => (
                <div key={slot.index} className="flex justify-between text-xs">
                  <span className="text-stone-500">Front {slot.index} <span className="font-mono text-stone-400">{slot.material_code}</span></span>
                  <span className="font-mono font-semibold text-stone-700">{totalFront.toFixed(4)} m²</span>
                </div>
              ))}
              {edgeCorpByDecor.length > 0 && (
                <div className="border-t border-stone-100 pt-1.5 mt-1 space-y-1">
                  {edgeCorpByDecor.map(({ slot, meters }) => (
                    <div key={slot.index} className="flex justify-between text-xs">
                      <span className="text-stone-500">Cant Corp {slot.index} <span className="font-mono text-stone-400">{slot.material_code}</span></span>
                      <span className="font-mono font-semibold text-stone-700">{meters.toFixed(2)} m</span>
                    </div>
                  ))}
                </div>
              )}
              {edgeFrontByDecor.length > 0 && (
                <div className="border-t border-stone-100 pt-1.5 mt-1 space-y-1">
                  {edgeFrontByDecor.map(({ slot, meters }) => (
                    <div key={slot.index} className="flex justify-between text-xs">
                      <span className="text-stone-500">Cant Front {slot.index} <span className="font-mono text-stone-400">{slot.material_code}</span></span>
                      <span className="font-mono font-semibold text-stone-700">{meters.toFixed(2)} m</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between text-xs border-t border-stone-100 pt-1.5 mt-1">
                <span className="text-stone-500 font-medium">Total piese</span>
                <span className="font-mono font-bold text-stone-800">{pieces.reduce((s, p) => s + p.qty, 0)}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

function RightPanel({ config, onChange }: Props) {
  const [tab, setTab] = useState<RightTab>('materiale');

  const tabs: { id: RightTab; label: string; icon: React.ReactNode }[] = [
    { id: 'materiale', label: 'Materiale', icon: <Palette size={13} /> },
    { id: 'interior',  label: 'Structura', icon: <List    size={13} /> },
    { id: 'fronturi',  label: 'Fronturi',  icon: <Layers  size={13} /> },
    { id: 'rezultat',  label: 'Rezultat',  icon: <Table2  size={13} /> },
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="flex border-b border-stone-200 bg-stone-50 shrink-0">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} title={t.label}
            className={`flex-1 flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] font-medium transition-colors border-b-2 -mb-px ${
              tab === t.id ? 'border-amber-500 text-amber-700 bg-white' : 'border-transparent text-stone-500 hover:text-stone-700'
            }`}>
            {t.icon}
            <span className="leading-none">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {tab === 'fronturi'  && <FronturiTab  config={config} onChange={onChange} />}
        {tab === 'interior'  && <InteriorTab  config={config} onChange={onChange} />}
        {tab === 'materiale' && <MaterialeTab config={config} onChange={onChange} />}
        {tab === 'rezultat'  && <RezultatTab  config={config} onChange={onChange} />}
      </div>
    </div>
  );
}

export default RightPanel;
