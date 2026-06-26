/**
 * 2D front-view technical sketch of a BodyV2Config.
 * Pure SVG — no Three.js. Accurate proportions, dimension lines, depth label.
 */
import { useMemo } from 'react';
import { BodyV2Config } from '../../lib/types';
import { calcShelfPositions, calcInnerBox } from '../../lib/bodyV2Calculator';

interface Props {
  config: BodyV2Config;
  corpColor?: string;
  className?: string;
  style?: React.CSSProperties;
}

const CORPUS_FILL    = '#e8e0d4';
const CORPUS_STROKE  = '#7c6f5a';
const SHELF_FILL     = '#dde8d6';
const SHELF_STROKE   = '#5a7c50';
const DIV_FILL       = '#d6e0eb';
const DIV_STROKE     = '#4a6e8a';
const DRAWER_BG      = '#f0f4f8';
const DRAWER_BOX     = '#cbd5e1';
const DRAWER_STROKE  = '#64748b';
const DIM_COLOR      = '#475569';
const INT_DIM_COLOR  = '#0e7490'; // cyan — interior dimensions
const BG             = '#f9f8f6';

export default function BodyV2SketchSVG({ config, corpColor, className, style }: Props) {
  const svgContent = useMemo(() => buildFrontView(config, corpColor), [config, corpColor]);

  return (
    <svg
      viewBox={svgContent.viewBox}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%', ...style }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {svgContent.defs}
      {svgContent.nodes}
    </svg>
  );
}

function buildFrontView(cfg: BodyV2Config, corpColor?: string) {
  const { dims, top, bottom, lateral_left, lateral_right } = cfg;
  const W_mm = dims.width_mm;
  const H_mm = dims.height_mm;

  // Scale: fit into ~300 units tall
  const DRAW_H = 300;
  const scale  = DRAW_H / H_mm;
  const W = W_mm * scale;
  const H = H_mm * scale;

  // In front view, all panels/rails are seen from the edge → always thickness_mm on Y axis
  const llT  = lateral_left.present           ? lateral_left.thickness_mm  * scale : 0;
  const lrT  = lateral_right.present          ? lateral_right.thickness_mm * scale : 0;
  const topT = top.construction    !== 'none' ? top.thickness_mm    * scale : 0;
  const botT = bottom.construction !== 'none' ? bottom.thickness_mm * scale : 0;

  const innerTop    = topT;
  const innerBottom = H - botT;
  const innerLeft   = llT;
  const innerRight  = W - lrT;

  // Inner box dimensions in mm (actual usable interior)
  const innerBox = calcInnerBox(cfg);
  const innerW_mm = innerBox.width;
  const innerH_mm = innerBox.height;

  const CC   = corpColor  || CORPUS_FILL;
  const CCst = CORPUS_STROKE;

  // Margin for dimension lines
  const DIM_L  = 56;  // left margin for height dim
  const DIM_B  = 32;  // bottom margin for width dim
  const DIM_R  = 52;  // right margin for interior height dims
  const PAD_R  = 12;
  const PAD_T  = 10;

  const OX = DIM_L;  // origin X offset
  const OY = PAD_T;  // origin Y offset

  const nodes: React.ReactNode[] = [];
  let k = 0;
  const K = () => String(k++);

  // ── Background ──────────────────────────────────────────────────────────────
  nodes.push(<rect key={K()} x={OX} y={OY} width={W} height={H} fill={BG} />);

  // ── Interior shelves ────────────────────────────────────────────────────────
  const shelfPos = calcShelfPositions(cfg, innerH_mm);
  for (const sp of shelfPos) {
    const el = sp.el;
    if (el.type !== 'fixed_shelf' && el.type !== 'shelf') continue;
    const sy  = OY + innerTop + sp.yFromTop * scale;
    const sh  = el.thickness_mm * scale;
    const sx  = OX + (el.column_left_mm  != null ? innerLeft + el.column_left_mm  * scale : innerLeft);
    const sw2 = el.column_right_mm != null && el.column_left_mm != null
      ? (el.column_right_mm - el.column_left_mm) * scale
      : (innerRight - innerLeft);
    nodes.push(<rect key={K()} x={sx} y={sy} width={sw2} height={sh} fill={SHELF_FILL} stroke={SHELF_STROKE} strokeWidth={0.6} />);
  }

  // ── Drawers (type: "drawer") ──────────────────────────────────────────────────
  {
    const allDrawers = cfg.interior_elements.filter((el: any) => el.type === 'drawer');
    if (allDrawers.length > 0) {
      const botT_mm = bottom.construction !== 'none' ? bottom.thickness_mm : 0;
      const boardMm = (cfg.dims as any).thickness_mm ?? 18;
      const matPx   = boardMm * scale;
      const BOTTOM_GAP_mm = 12;
      const SIDE_GAP_mm   = 6.5;
      const sideGapPx     = SIDE_GAP_mm * scale;

      const groups = new Map<string, any[]>();
      for (const d of allDrawers) {
        const colKey  = d.column_left_mm != null ? `${d.column_left_mm}:${d.column_right_mm}` : '__full__';
        const zoneKey = d.zone_bottom_mm  != null ? String(d.zone_bottom_mm)  : '__default__';
        const key = `${colKey}__${zoneKey}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(d);
      }

      for (const [, colDrawers] of groups) {
        const first = colDrawers[0];
        const colLeft  = first.column_left_mm  ?? 0;
        const colRight = first.column_right_mm ?? (dims.width_mm
          - (lateral_left.present  ? lateral_left.thickness_mm  : 0)
          - (lateral_right.present ? lateral_right.thickness_mm : 0));
        const zoneLeft  = OX + innerLeft + colLeft  * scale;
        const zoneRight = OX + innerLeft + colRight * scale;
        const zoneW     = zoneRight - zoneLeft;
        const boxLeft   = zoneLeft  + sideGapPx;
        const boxRight  = zoneRight - sideGapPx;
        const boxW      = boxRight - boxLeft;

        const zoneBottomFromTop = first.zone_bottom_mm != null ? first.zone_bottom_mm : null;
        const floorFromBottom_mm = zoneBottomFromTop != null
          ? dims.height_mm - zoneBottomFromTop
          : botT_mm;

        const zoneCeilSVG = zoneBottomFromTop != null
          ? OY + (zoneBottomFromTop - (colDrawers.reduce((sum: number, d: any) =>
              sum + (d.drawer_distance_from_below_mm ?? 10) + (d.drawer_side_height_mm ?? 115), 0))) * scale
          : OY + innerTop;
        const zoneFloorSVG = zoneBottomFromTop != null
          ? OY + zoneBottomFromTop * scale
          : OY + innerBottom;

        nodes.push(<rect key={K()} x={zoneLeft} y={zoneCeilSVG} width={zoneW} height={zoneFloorSVG - zoneCeilSVG}
          fill={DRAWER_BG} stroke={DRAWER_STROKE} strokeWidth={0.4} strokeDasharray="3,2" />);

        let cursor_mm = floorFromBottom_mm;

        for (const el of colDrawers) {
          const dist  = (el as any).drawer_distance_from_below_mm ?? 10;
          const sideH = (el as any).drawer_side_height_mm ?? 115;
          cursor_mm += dist;
          const lateralBottom_mm = cursor_mm;
          cursor_mm += sideH;
          const lateralTop_mm = cursor_mm;

          const lateralBottom_svg = OY + H - lateralBottom_mm * scale;
          const lateralTop_svg    = OY + H - lateralTop_mm    * scale;
          const lateralH_svg      = lateralBottom_svg - lateralTop_svg;

          if (lateralH_svg < 1) continue;

          nodes.push(<rect key={K()}
            x={boxLeft} y={lateralTop_svg}
            width={matPx} height={lateralH_svg}
            fill={DRAWER_BOX} stroke={DRAWER_STROKE} strokeWidth={0.6}
          />);
          nodes.push(<rect key={K()}
            x={boxRight - matPx} y={lateralTop_svg}
            width={matPx} height={lateralH_svg}
            fill={DRAWER_BOX} stroke={DRAWER_STROKE} strokeWidth={0.6}
          />);
          const floorBottom_svg = lateralBottom_svg - BOTTOM_GAP_mm * scale;
          const floorTop_svg    = floorBottom_svg   - boardMm * scale;
          nodes.push(<rect key={K()}
            x={boxLeft + matPx} y={floorTop_svg}
            width={boxW - matPx * 2} height={boardMm * scale}
            fill={DRAWER_BOX} stroke={DRAWER_STROKE} strokeWidth={0.6}
          />);
          if (lateralH_svg > 12) {
            nodes.push(
              <text key={K()}
                x={boxLeft + boxW / 2} y={lateralTop_svg + lateralH_svg / 2 + 3}
                textAnchor="middle" fontSize={6.5} fill={DRAWER_STROKE} fontWeight="500"
                style={{ pointerEvents: 'none', userSelect: 'none' }}>
                {sideH}
              </text>
            );
          }
        }
      }
    }
  }

  // ── Drawer zones (new schema) ─────────────────────────────────────────────────
  for (const sp of shelfPos) {
    const el = sp.el;
    if (el.type !== 'drawer_zone' || !el.drawers || el.drawers.length === 0) continue;
    const zoneTopSVG  = OY + innerTop + sp.yFromTop * scale;
    const zoneH_mm    = sp.effectiveH;
    const zoneHSVG    = zoneH_mm * scale;
    const sxLeft  = OX + (el.column_left_mm  != null ? innerLeft + el.column_left_mm  * scale : innerLeft);
    const sxRight = OX + (el.column_right_mm != null ? innerLeft + el.column_right_mm * scale : innerRight);
    const sw2 = sxRight - sxLeft;

    nodes.push(<rect key={K()} x={sxLeft} y={zoneTopSVG} width={sw2} height={zoneHSVG}
      fill={DRAWER_BG} stroke={DRAWER_STROKE} strokeWidth={0.4} strokeDasharray="3,2" />);

    const boardMm2  = (cfg.dims as any).thickness_mm ?? 18;
    const matPx2    = boardMm2 * scale;
    const BOTTOM_GAP_mm2 = 12;
    const SIDE_GAP_px2   = 6.5 * scale;
    const dboxLeft  = sxLeft  + SIDE_GAP_px2;
    const dboxRight = sxRight - SIDE_GAP_px2;
    const dboxW     = dboxRight - dboxLeft;
    let cursorFromBottom_mm = 0;
    for (const drawer of [...el.drawers].reverse()) {
      const boxBottomFromZoneBottom_mm = cursorFromBottom_mm;
      const boxTopFromZoneBottom_mm    = boxBottomFromZoneBottom_mm + drawer.box_height_mm;
      const lateralBottom_svg = zoneTopSVG + zoneHSVG - boxBottomFromZoneBottom_mm * scale;
      const lateralTop_svg    = zoneTopSVG + zoneHSVG - boxTopFromZoneBottom_mm    * scale;
      const lateralH_svg      = lateralBottom_svg - lateralTop_svg;

      if (lateralH_svg > 1) {
        nodes.push(<rect key={K()}
          x={dboxLeft} y={lateralTop_svg}
          width={matPx2} height={lateralH_svg}
          fill={DRAWER_BOX} stroke={DRAWER_STROKE} strokeWidth={0.6}
        />);
        nodes.push(<rect key={K()}
          x={dboxRight - matPx2} y={lateralTop_svg}
          width={matPx2} height={lateralH_svg}
          fill={DRAWER_BOX} stroke={DRAWER_STROKE} strokeWidth={0.6}
        />);
        const floorTop_svg    = lateralBottom_svg - (BOTTOM_GAP_mm2 + boardMm2) * scale;
        const floorBottom_svg = lateralBottom_svg - BOTTOM_GAP_mm2 * scale;
        nodes.push(<rect key={K()}
          x={dboxLeft + matPx2} y={floorTop_svg}
          width={dboxW - matPx2 * 2} height={floorBottom_svg - floorTop_svg}
          fill={DRAWER_BOX} stroke={DRAWER_STROKE} strokeWidth={0.6}
        />);
        if (lateralH_svg > 12) {
          nodes.push(
            <text key={K()}
              x={dboxLeft + dboxW / 2} y={lateralTop_svg + lateralH_svg / 2 + 3}
              textAnchor="middle" fontSize={6.5}
              fill={DRAWER_STROKE} fontWeight="500"
              style={{ pointerEvents: 'none', userSelect: 'none' }}>
              {drawer.box_height_mm}
            </text>
          );
        }
      }
      cursorFromBottom_mm += drawer.box_height_mm + drawer.gap_mm;
    }
  }

  // ── Dividers ─────────────────────────────────────────────────────────────────
  for (const el of cfg.interior_elements) {
    if (el.type !== 'divider') continue;
    const cx   = innerLeft + el.position_x * scale;
    const dx   = OX + cx - (el.thickness_mm * scale) / 2;
    const dw   = el.thickness_mm * scale;
    const dtop = el.zone_top_mm    != null ? OY + innerTop + el.zone_top_mm    * scale : OY + innerTop;
    const dbot = el.zone_bottom_mm != null ? OY + innerTop + el.zone_bottom_mm * scale : OY + innerBottom;
    nodes.push(<rect key={K()} x={dx} y={dtop} width={dw} height={dbot - dtop} fill={DIV_FILL} stroke={DIV_STROKE} strokeWidth={0.6} />);
  }

  // ── Fata fixa ────────────────────────────────────────────────────────────────
  for (const el of cfg.interior_elements) {
    if (el.type !== 'fixed_face') continue;
    const mL = (el.face_setback_left_mm   ?? 0) * scale;
    const mR = (el.face_setback_right_mm  ?? 0) * scale;
    const mT = (el.face_setback_top_mm    ?? 0) * scale;
    const mB = (el.face_setback_bottom_mm ?? 0) * scale;
    const fx = OX + mL;
    const fy = OY + mT;
    const fw = W - mL - mR;
    const fh = H - mT - mB;
    if (fw <= 0 || fh <= 0) continue;
    nodes.push(
      <rect key={K()} x={fx} y={fy} width={fw} height={fh}
        fill={CC} stroke={CCst} strokeWidth={0.9} opacity={0.85} />,
    );
    nodes.push(
      <line key={K()} x1={fx + 4} y1={fy + 4} x2={fx + fw - 4} y2={fy + fh - 4}
        stroke={CCst} strokeWidth={0.5} opacity={0.4} />,
    );
    nodes.push(
      <line key={K()} x1={fx + fw - 4} y1={fy + 4} x2={fx + 4} y2={fy + fh - 4}
        stroke={CCst} strokeWidth={0.5} opacity={0.4} />,
    );
  }

  // ── Top panel ───────────────────────────────────────────────────────────────
  if (top.construction !== 'none' && topT > 0) {
    const inL = top.joint_left  === 'inset' && lateral_left.present  ? llT : 0;
    const inR = top.joint_right === 'inset' && lateral_right.present ? lrT : 0;
    nodes.push(
      <rect key={K()} x={OX + inL} y={OY} width={W - inL - inR} height={topT}
        fill={CC} stroke={CCst} strokeWidth={0.8} />
    );
  }

  // ── Bottom panel ────────────────────────────────────────────────────────────
  if (bottom.construction !== 'none' && botT > 0) {
    const inL = bottom.joint_left  === 'inset' && lateral_left.present  ? llT : 0;
    const inR = bottom.joint_right === 'inset' && lateral_right.present ? lrT : 0;
    nodes.push(
      <rect key={K()} x={OX + inL} y={OY + H - botT} width={W - inL - inR} height={botT}
        fill={CC} stroke={CCst} strokeWidth={0.8} />
    );
  }

  // ── Laterals ─────────────────────────────────────────────────────────────────
  if (lateral_left.present) {
    const topOvl = top.construction    === 'full' && top.joint_left    === 'overlay';
    const botOvl = bottom.construction === 'full' && bottom.joint_left === 'overlay';
    const ly = OY + (topOvl ? topT : 0);
    const lh = H  - (topOvl ? topT : 0) - (botOvl ? botT : 0);
    nodes.push(<rect key={K()} x={OX} y={ly} width={llT} height={lh} fill={CC} stroke={CCst} strokeWidth={0.8} />);
  }
  if (lateral_right.present) {
    const topOvr = top.construction    === 'full' && top.joint_right    === 'overlay';
    const botOvr = bottom.construction === 'full' && bottom.joint_right === 'overlay';
    const ly = OY + (topOvr ? topT : 0);
    const lh = H  - (topOvr ? topT : 0) - (botOvr ? botT : 0);
    nodes.push(<rect key={K()} x={OX + W - lrT} y={ly} width={lrT} height={lh} fill={CC} stroke={CCst} strokeWidth={0.8} />);
  }

  // ── Cabinet outer border ────────────────────────────────────────────────────
  nodes.push(
    <rect key={K()} x={OX} y={OY} width={W} height={H}
      fill="none" stroke={CCst} strokeWidth={1.2} />
  );

  // ── Dimension lines ──────────────────────────────────────────────────────────
  const fs   = 8.5;
  const tick = 4;
  const ext  = 5; // extension past cabinet edge

  // Width — below cabinet
  const wY     = OY + H + 16;
  const wX1    = OX;
  const wX2    = OX + W;
  const wMidX  = (wX1 + wX2) / 2;

  // Height — left of cabinet
  const hX     = OX - 26;
  const hTX    = hX - 12;
  const hY1    = OY;
  const hY2    = OY + H;
  const hMidY  = (hY1 + hY2) / 2;

  const dimNodes = (
    <g key="dims" fontFamily="system-ui, ui-sans-serif, sans-serif" fontSize={fs} fill={DIM_COLOR}>
      <defs>
        <marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill={DIM_COLOR} />
        </marker>
        <marker id="arrl" markerWidth="6" markerHeight="6" refX="1" refY="3" orient="auto">
          <path d="M6,0 L0,3 L6,6 Z" fill={DIM_COLOR} />
        </marker>
      </defs>

      {/* Width dimension */}
      <line x1={wX1} y1={OY + H + ext} x2={wX1} y2={wY + tick} stroke={DIM_COLOR} strokeWidth={0.6} />
      <line x1={wX2} y1={OY + H + ext} x2={wX2} y2={wY + tick} stroke={DIM_COLOR} strokeWidth={0.6} />
      <line x1={wX1 + 6} y1={wY} x2={wX2 - 6} y2={wY}
        stroke={DIM_COLOR} strokeWidth={0.9}
        markerStart="url(#arrl)" markerEnd="url(#arr)" />
      <line x1={wX1} y1={wY - tick} x2={wX1} y2={wY + tick} stroke={DIM_COLOR} strokeWidth={0.9} />
      <line x1={wX2} y1={wY - tick} x2={wX2} y2={wY + tick} stroke={DIM_COLOR} strokeWidth={0.9} />
      <rect x={wMidX - 22} y={wY + 5} width={44} height={13} rx={2} fill={BG} />
      <text x={wMidX} y={wY + 15} textAnchor="middle" fontWeight="600">{W_mm} mm</text>

      {/* Height dimension */}
      <line x1={OX - ext} y1={hY1} x2={hX - tick} y2={hY1} stroke={DIM_COLOR} strokeWidth={0.6} />
      <line x1={OX - ext} y1={hY2} x2={hX - tick} y2={hY2} stroke={DIM_COLOR} strokeWidth={0.6} />
      <line x1={hX} y1={hY2 - 6} x2={hX} y2={hY1 + 6}
        stroke={DIM_COLOR} strokeWidth={0.9}
        markerStart="url(#arrl)" markerEnd="url(#arr)" />
      <line x1={hX - tick} y1={hY1} x2={hX + tick} y2={hY1} stroke={DIM_COLOR} strokeWidth={0.9} />
      <line x1={hX - tick} y1={hY2} x2={hX + tick} y2={hY2} stroke={DIM_COLOR} strokeWidth={0.9} />
      <rect x={hTX - 6} y={hMidY - 22} width={13} height={44} rx={2} fill={BG}
        transform={`rotate(-90,${hTX},${hMidY})`} />
      <text x={hTX} y={hMidY + 3} textAnchor="middle" fontWeight="600"
        transform={`rotate(-90,${hTX},${hMidY})`}>{H_mm} mm</text>

      {/* Depth — bottom right text */}
      <rect x={OX + W - 58} y={OY + H + 16} width={58 + PAD_R} height={16} rx={2} fill={BG} />
      <text x={OX + W + PAD_R} y={OY + H + 27} textAnchor="end" fontSize={fs} fill={DIM_COLOR} fontStyle="italic">
        Ad. {dims.depth_mm} mm
      </text>
    </g>
  );

  // ── Interior dimension lines (right side + top) ──────────────────────────────
  // Collect vertical "obstacle" Y positions (SVG coords) to measure spaces between them
  // Each obstacle: { svgY: number, mm: number (height in mm), label: string }
  const intDimNodes = buildInteriorDims(
    cfg, innerH_mm, innerW_mm,
    OX, OY, W, H,
    innerTop, innerBottom, innerLeft, innerRight,
    scale, shelfPos, DIM_R
  );

  const totalW  = OX + W + PAD_R + DIM_R;
  const totalH  = OY + H + DIM_B;

  return {
    viewBox: `0 0 ${totalW.toFixed(1)} ${totalH.toFixed(1)}`,
    defs: null,
    nodes: [...nodes, dimNodes, intDimNodes],
  };
}

// ── Interior dimensions helper ───────────────────────────────────────────────
function buildInteriorDims(
  cfg: BodyV2Config,
  innerH_mm: number,
  innerW_mm: number,
  OX: number, OY: number,
  W: number, H: number,
  innerTop: number, innerBottom: number, innerLeft: number, innerRight: number,
  scale: number,
  shelfPos: ReturnType<typeof calcShelfPositions>,
  DIM_R: number,
): React.ReactNode {
  const fs   = 7.5;
  const tick = 3;
  const ext  = 4;

  const IC = INT_DIM_COLOR;
  const BG_LABEL = '#e0f2fe'; // light cyan bg for labels

  // Right margin: start of interior dim line
  const rdX  = OX + W + 14;      // vertical dim line X
  const rdTX = rdX + 10;         // text X (further right)

  const nodes: React.ReactNode[] = [];
  let k = 0;
  const K = () => `int_${k++}`;

  // ── Inner width (horizontal, top-inside the cabinet) ─────────────────────────
  if (innerW_mm > 0) {
    const iwY  = OY + innerTop + 8;  // a bit below the top panel
    const iwX1 = OX + innerLeft;
    const iwX2 = OX + innerRight;
    const iwMid = (iwX1 + iwX2) / 2;
    const labelW = 36;

    nodes.push(
      <g key={K()} fontFamily="system-ui, ui-sans-serif, sans-serif" fontSize={fs} fill={IC}>
        {/* extension lines */}
        <line x1={iwX1} y1={OY + innerTop + ext} x2={iwX1} y2={iwY + tick} stroke={IC} strokeWidth={0.5} />
        <line x1={iwX2} y1={OY + innerTop + ext} x2={iwX2} y2={iwY + tick} stroke={IC} strokeWidth={0.5} />
        {/* main line */}
        <line x1={iwX1 + 4} y1={iwY} x2={iwX2 - 4} y2={iwY}
          stroke={IC} strokeWidth={0.8}
          markerStart="url(#int_arrl)" markerEnd="url(#int_arr)" />
        {/* ticks */}
        <line x1={iwX1} y1={iwY - tick} x2={iwX1} y2={iwY + tick} stroke={IC} strokeWidth={0.8} />
        <line x1={iwX2} y1={iwY - tick} x2={iwX2} y2={iwY + tick} stroke={IC} strokeWidth={0.8} />
        {/* label */}
        <rect x={iwMid - labelW / 2} y={iwY + 3} width={labelW} height={11} rx={2} fill={BG_LABEL} opacity={0.9} />
        <text x={iwMid} y={iwY + 12} textAnchor="middle" fontWeight="700" fontSize={7}>{innerW_mm} mm</text>
      </g>
    );
  }

  // ── Inner height zones (right side) ──────────────────────────────────────────
  // Build a list of "obstacle edges" in mm from top of inner box.
  // Include all horizontal obstacles (shelves + drawer zones), regardless of column bounds.
  // Deduplicate by yFromTop so overlapping column-specific shelves count only once.
  type Edge = { yMm: number; thickMm: number };
  const edges: Edge[] = [{ yMm: 0, thickMm: 0 }]; // top of inner box

  const seen = new Set<number>();
  for (const sp of shelfPos) {
    const el = sp.el;
    const isHorizontalObstacle =
      el.type === 'fixed_shelf' || el.type === 'shelf' || (el.type as string) === 'drawer_zone';
    if (!isHorizontalObstacle) continue;
    const yKey = Math.round(sp.yFromTop);
    if (seen.has(yKey)) continue;
    seen.add(yKey);
    edges.push({ yMm: sp.yFromTop, thickMm: sp.el.thickness_mm });
  }

  edges.push({ yMm: innerH_mm, thickMm: 0 }); // bottom of inner box

  // Draw one zone dim per gap between consecutive obstacles
  // Zone = space between bottom of obstacle[i] and top of obstacle[i+1]
  const MIN_ZONE_H_PX = 14; // skip labels for very thin zones

  for (let i = 0; i < edges.length - 1; i++) {
    const topEdge = edges[i];
    const botEdge = edges[i + 1];

    // Gap starts below bottom face of top obstacle
    const gapTopMm  = topEdge.yMm + topEdge.thickMm;
    const gapBotMm  = botEdge.yMm;
    const gapMm     = gapBotMm - gapTopMm;

    if (gapMm <= 1) continue; // no visible gap

    const svgTop = OY + innerTop + gapTopMm * scale;
    const svgBot = OY + innerTop + gapBotMm * scale;
    const svgH   = svgBot - svgTop;
    const svgMid = (svgTop + svgBot) / 2;

    if (svgH < MIN_ZONE_H_PX) continue;

    const labelH = 11;
    const labelW = 38;

    nodes.push(
      <g key={K()} fontFamily="system-ui, ui-sans-serif, sans-serif" fontSize={fs} fill={IC}>
        {/* extension lines from cabinet right edge to dim line */}
        <line x1={OX + W - ext} y1={svgTop} x2={rdX + tick} y2={svgTop} stroke={IC} strokeWidth={0.5} />
        <line x1={OX + W - ext} y1={svgBot} x2={rdX + tick} y2={svgBot} stroke={IC} strokeWidth={0.5} />
        {/* vertical dim line with arrows */}
        <line x1={rdX} y1={svgTop + 4} x2={rdX} y2={svgBot - 4}
          stroke={IC} strokeWidth={0.8}
          markerStart="url(#int_arrl)" markerEnd="url(#int_arr)" />
        {/* ticks */}
        <line x1={rdX - tick} y1={svgTop} x2={rdX + tick} y2={svgTop} stroke={IC} strokeWidth={0.8} />
        <line x1={rdX - tick} y1={svgBot} x2={rdX + tick} y2={svgBot} stroke={IC} strokeWidth={0.8} />
        {/* label */}
        <rect x={rdTX - 2} y={svgMid - labelH / 2} width={labelW} height={labelH} rx={2} fill={BG_LABEL} opacity={0.9} />
        <text x={rdTX + labelW / 2 - 2} y={svgMid + 4} textAnchor="middle" fontWeight="700" fontSize={7}>{Math.round(gapMm)} mm</text>
      </g>
    );
  }

  // Defs for interior arrows (separate from exterior to avoid id conflicts)
  const defs = (
    <defs key="int_defs">
      <marker id="int_arr" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
        <path d="M0,0 L5,2.5 L0,5 Z" fill={IC} />
      </marker>
      <marker id="int_arrl" markerWidth="5" markerHeight="5" refX="1" refY="2.5" orient="auto">
        <path d="M5,0 L0,2.5 L5,5 Z" fill={IC} />
      </marker>
    </defs>
  );

  return <g key="int_dims">{defs}{...nodes}</g>;
}
