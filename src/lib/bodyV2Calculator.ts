import {
  BodyV2Config,
  BodyV2Piece,
  PanelConfig,
  LateralConfig,
  InteriorElement,
  DrawerFrontType,
  FrontZone,
  FrontArea,
  CornerJoint,
  BLUM_TANDEM_RAIL_LENGTHS,
  BlumRailLength,
} from './types';

let _idCounter = 0;
function uid() { return `p${++_idCounter}`; }

interface InnerBox {
  width: number;   // interior width
  height: number;  // interior height
  depth: number;   // interior depth
}

function panelContributes(p: PanelConfig): boolean {
  return p.construction !== 'none';
}

// How much a panel "consumes" in height (for laterals calculation)
function panelHeightConsumption(p: PanelConfig, t: number): number {
  if (p.construction === 'none') return 0;
  return t; // A full panel or traverse still consumes one thickness
}

export function calcInnerBox(cfg: BodyV2Config): InnerBox {
  const { dims, top, bottom, lateral_left, lateral_right } = cfg;
  const T = dims.thickness_mm;

  const topH = panelContributes(top) ? (top.construction === 'full' ? top.thickness_mm : top.rail_front_width_mm) : 0;
  const botH = panelContributes(bottom) ? (bottom.construction === 'full' ? bottom.thickness_mm : bottom.rail_front_width_mm) : 0;

  const leftW = lateral_left.present ? lateral_left.thickness_mm : 0;
  const rightW = lateral_right.present ? lateral_right.thickness_mm : 0;

  return {
    width: dims.width_mm - leftW - rightW,
    height: dims.height_mm - topH - botH,
    depth: dims.depth_mm - (lateral_left.setback_front_mm + lateral_left.setback_back_mm),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  Lateral dimensions
// ─────────────────────────────────────────────────────────────────────────────
function calcLateral(
  cfg: BodyV2Config,
  side: 'left' | 'right',
): BodyV2Piece | null {
  const lat: LateralConfig = side === 'left' ? cfg.lateral_left : cfg.lateral_right;
  if (!lat.present) return null;

  const { dims, top, bottom } = cfg;
  let h = dims.height_mm;

  const checkTop = side === 'left'
    ? top.joint_left === 'overlay'
    : top.joint_right === 'overlay';
  const checkBot = side === 'left'
    ? bottom.joint_left === 'overlay'
    : bottom.joint_right === 'overlay';

  if (top.construction === 'full') {
    if (checkTop) h -= top.thickness_mm;
  }
  if (bottom.construction === 'full') {
    if (checkBot) h -= bottom.thickness_mm;
  }

  // Coupling (inset only): if include_lateral is set, the lateral is shortened by coupling_distance_mm
  if (top.construction === 'full' && !checkTop && top.include_lateral_left && side === 'left') h -= (top.coupling_distance_mm ?? 0);
  if (top.construction === 'full' && !checkTop && top.include_lateral_right && side === 'right') h -= (top.coupling_distance_mm ?? 0);
  if (bottom.construction === 'full' && !checkBot && bottom.include_lateral_left && side === 'left') h -= (bottom.coupling_distance_mm ?? 0);
  if (bottom.construction === 'full' && !checkBot && bottom.include_lateral_right && side === 'right') h -= (bottom.coupling_distance_mm ?? 0);

  const d = dims.depth_mm - (lat.setback_front_mm ?? 0) - (lat.setback_back_mm ?? 0);

  return {
    id: uid(),
    label: side === 'left' ? 'Laterala stanga' : 'Laterala dreapta',
    description: `H=${h} L=${d} G=${lat.thickness_mm}`,
    width_mm: d,
    height_mm: h,
    qty: 1,
    material: 'PAL',
    grain_direction: 'vertical',
    edgeband_top: !checkTop,
    edgeband_bottom: !checkBot,
    edgeband_left: lat.setback_front_mm === 0,
    edgeband_right: lat.setback_back_mm === 0 && !cfg.has_back,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  Panel (capac / fund) dimensions
// ─────────────────────────────────────────────────────────────────────────────
function calcPanel(cfg: BodyV2Config, which: 'top' | 'bottom'): BodyV2Piece[] {
  const panel: PanelConfig = which === 'top' ? cfg.top : cfg.bottom;
  const { dims, lateral_left, lateral_right } = cfg;
  const T = dims.thickness_mm;

  if (panel.construction === 'none') return [];

  // Width: depends on joint type
  const leftT = lateral_left.present ? lateral_left.thickness_mm : 0;
  const rightT = lateral_right.present ? lateral_right.thickness_mm : 0;

  const pieces: BodyV2Piece[] = [];

  if (panel.construction === 'full') {
    const w = dims.width_mm - (lateral_left.present && panel.joint_left === 'inset' ? leftT : 0)
                             - (lateral_right.present && panel.joint_right === 'inset' ? rightT : 0);
    const d = dims.depth_mm - (panel.setback_front_mm ?? 0) - (panel.setback_back_mm ?? 0);

    pieces.push({
      id: uid(),
      label: which === 'top' ? 'Capac' : 'Fund',
      description: `H=${panel.thickness_mm} L=${w} Adanc=${d}`,
      width_mm: d,
      height_mm: w,
      qty: 1,
      material: 'PAL',
      grain_direction: 'horizontal',
      edgeband_top: panel.joint_left === 'overlay',
      edgeband_bottom: panel.joint_right === 'overlay',
      edgeband_left: (panel.setback_front_mm ?? 0) === 0,
      edgeband_right: (panel.setback_back_mm ?? 0) === 0 && !cfg.has_back,
    });
    return pieces;
  }

  // Traverse construction
  const innerW = dims.width_mm - leftT - rightT;

  if (panel.construction === 'rail_front' || panel.construction === 'two_rails') {
    // Cutting dimensions (L × H on the PAL sheet):
    // horizontal traversa: L = innerW, H = rail_front_width_mm (the plank runs across the width)
    // vertical traversa:   L = innerW, H = rail_front_width_mm (same — it runs across the width too,
    //                      positioned in depth; depth dimension is not a cutting dimension)
    const cutL = innerW;
    const cutH = panel.rail_front_width_mm;

    pieces.push({
      id: uid(),
      label: which === 'top' ? 'Traversa fata sus' : 'Traversa fata jos',
      description: `L=${cutL} H=${cutH}`,
      width_mm: cutL,
      height_mm: cutH,
      qty: 1,
      material: 'PAL',
      grain_direction: 'horizontal',
      edgeband_top: false,
      edgeband_bottom: false,
      edgeband_left: true,
      edgeband_right: true,
    });
  }

  if (panel.construction === 'rail_back' || panel.construction === 'two_rails') {
    const cutL = innerW;
    const cutH = panel.rail_back_width_mm;

    pieces.push({
      id: uid(),
      label: which === 'top' ? 'Traversa spate sus' : 'Traversa spate jos',
      description: `L=${cutL} H=${cutH}`,
      width_mm: cutL,
      height_mm: cutH,
      qty: 1,
      material: 'PAL',
      grain_direction: 'horizontal',
      edgeband_top: false,
      edgeband_bottom: false,
      edgeband_left: true,
      edgeband_right: !cfg.has_back,
    });
  }

  return pieces;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Back panel
// ─────────────────────────────────────────────────────────────────────────────
function calcBack(cfg: BodyV2Config): BodyV2Piece | null {
  if (!cfg.has_back) return null;
  const { dims } = cfg;
  const gap = cfg.back_gap_mm ?? 1;

  const insetTop    = cfg.back_inset_top_mm    ?? 0;
  const insetBottom = cfg.back_inset_bottom_mm ?? 0;
  const insetLeft   = cfg.back_inset_left_mm   ?? 0;
  const insetRight  = cfg.back_inset_right_mm  ?? 0;

  const w = dims.width_mm  - gap * 2 - insetLeft - insetRight;
  const h = dims.height_mm - gap * 2 - insetTop  - insetBottom;

  return {
    id: uid(),
    label: 'Spate HDF',
    description: `W=${w} H=${h} G=${cfg.back_thickness_mm}`,
    width_mm: Math.max(1, w),
    height_mm: Math.max(1, h),
    qty: 1,
    material: 'HDF',
    grain_direction: 'vertical',
    edgeband_top: false,
    edgeband_bottom: false,
    edgeband_left: false,
    edgeband_right: false,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  Interior elements
// ─────────────────────────────────────────────────────────────────────────────

export type ShelfPos = { el: InteriorElement; yFromTop: number; effectiveH: number };

// Returns cumulative Y positions (from top of inner box) for each non-divider element.
// back_panel with height_mm=0 stretches to the next obstacle (next element or bottom).
// Used by both calculator and viewport.
export function calcShelfPositions(cfg: BodyV2Config, innerHeight: number): ShelfPos[] {
  const nonDiv = cfg.interior_elements.filter(e => e.type !== 'divider');
  const result: ShelfPos[] = [];

  // Group by column key so that shelves in different columns don't interfere with each other.
  // Full-width shelves (no column_left_mm) are in the '__full__' group.
  const groups = new Map<string, typeof nonDiv>();
  for (const el of nonDiv) {
    const key = (el.column_left_mm != null && el.column_right_mm != null)
      ? `${el.column_left_mm}:${el.column_right_mm}`
      : '__full__';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(el);
  }

  for (const [, els] of groups) {
    let cursor = 0;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];

      // Use absolute Y if available, otherwise accumulate from distance_from_prev_mm
      if (el.y_from_inner_top_mm != null) {
        cursor = el.y_from_inner_top_mm;
      } else {
        cursor += el.distance_from_prev_mm;
      }

      let effectiveH: number;
      const panelH = el.height_mm ?? 0;
      if (el.type === 'back_panel' && panelH === 0) {
        effectiveH = i + 1 < els.length
          ? els[i + 1].distance_from_prev_mm
          : innerHeight - cursor;
      } else {
        effectiveH = el.type === 'back_panel' ? panelH : el.thickness_mm;
      }

      result.push({ el, yFromTop: cursor, effectiveH });
      if (el.y_from_inner_top_mm == null) {
        cursor += el.type === 'back_panel' ? effectiveH : el.thickness_mm;
      }
    }
  }

  // Sort by yFromTop for consistent downstream processing
  result.sort((a, b) => a.yFromTop - b.yFromTop);
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Drawer helpers
// ─────────────────────────────────────────────────────────────────────────────

// Choose the longest Blum Tandem rail that fits in the available depth.
// For applied front: usable = depth - 10mm clearance back
// For inset front:   usable = depth - 18mm (front thickness) - 10mm clearance back
export function calcBlumRailLength(availableDepth_mm: number, frontType: DrawerFrontType = 'applied'): BlumRailLength {
  const insetOffset = frontType === 'inset' ? 18 : 0;
  const usable = availableDepth_mm - insetOffset - 10;
  const fits = [...BLUM_TANDEM_RAIL_LENGTHS].reverse().find(l => l <= usable);
  return fits ?? BLUM_TANDEM_RAIL_LENGTHS[0];
}

// Create a default DrawerBox element
export function defaultDrawerElement(): Omit<InteriorElement, 'id'> {
  return {
    type: 'drawer',
    thickness_mm: 0,
    distance_from_prev_mm: 0,
    height_mm: 0,
    position_x: 0,
    setback_front_mm: 0,
    setback_back_mm: 0,
    joint_left: 'inset',
    joint_right: 'inset',
    drawer_front_type: 'applied',
    drawer_side_height_mm: 115,
    drawer_distance_from_below_mm: 10,
  };
}

export function defaultFixedFaceElement(): Omit<InteriorElement, 'id'> {
  return {
    type: 'fixed_face',
    thickness_mm: 18,
    distance_from_prev_mm: 0,
    height_mm: 0,
    position_x: 0,
    setback_front_mm: 0,
    setback_back_mm: 0,
    joint_left: 'inset',
    joint_right: 'inset',
    face_setback_top_mm: 0,
    face_setback_bottom_mm: 0,
    face_setback_left_mm: 0,
    face_setback_right_mm: 0,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
//  Structural zones — horizontal bands between obstacles (top panel, shelves, bottom panel)
//  and vertical bands between dividers (left lateral, dividers, right lateral).
//  Used for smart drag-and-drop placement detection.
// ─────────────────────────────────────────────────────────────────────────────

export interface StructuralObstacle {
  id: string;           // unique identifier (panel name or element id)
  label: string;        // human-readable name
  type: 'top' | 'bottom' | 'shelf' | 'divider' | 'left' | 'right';
  // for horizontal obstacles (top/bottom/shelf): Y position from TOP of cabinet (mm)
  yFromTopCabinetMm: number;
  thicknessMm: number;
  // for column-scoped shelves: absolute X range (cabinet coords) this obstacle covers
  columnLeftMm?: number;
  columnRightMm?: number;
  // for row-scoped dividers: absolute Y range (cabinet coords) this obstacle covers
  rowTopMm?: number;
  rowBottomMm?: number;
}

export interface StructuralZone {
  id: string;
  // bounding box in cabinet mm coords (Y=0 at top of cabinet)
  topMm: number;    // Y of top edge of zone (from top of cabinet)
  bottomMm: number; // Y of bottom edge of zone (from top of cabinet)
  leftMm: number;
  rightMm: number;
  topObstacle: StructuralObstacle;
  bottomObstacle: StructuralObstacle;
  leftObstacle: StructuralObstacle;
  rightObstacle: StructuralObstacle;
}

export function calcStructuralZones(cfg: BodyV2Config): StructuralZone[] {
  const { dims, top, bottom, lateral_left, lateral_right } = cfg;
  const H = dims.height_mm;
  const W = dims.width_mm;

  // ── Horizontal obstacles (sorted top-to-bottom by yFromTopCabinetMm) ──────
  const topT = top.construction !== 'none' ? (top.construction === 'full' ? top.thickness_mm : top.rail_front_width_mm) : 0;
  const botT = bottom.construction !== 'none' ? (bottom.construction === 'full' ? bottom.thickness_mm : bottom.rail_front_width_mm) : 0;
  const innerH = H - topT - botT;

  const hObstacles: StructuralObstacle[] = [];

  hObstacles.push({
    id: '__top__',
    label: top.construction !== 'none' ? (top.construction === 'full' ? 'Capac' : 'Traversa sus') : 'Margine sus',
    type: 'top',
    yFromTopCabinetMm: 0,
    thicknessMm: topT,
  });

  // shelf positions relative to top of inner box → convert to top of cabinet
  const shelfPositions = calcShelfPositions(cfg, innerH);
  for (const sp of shelfPositions) {
    if (sp.el.type === 'fixed_shelf' || sp.el.type === 'shelf') {
      const leftT2 = lateral_left.present ? lateral_left.thickness_mm : 0;
      const label = sp.el.type === 'fixed_shelf' ? 'Polita fixa' : 'Polita mobila';
      const obs: StructuralObstacle = {
        id: sp.el.id,
        label,
        type: 'shelf',
        yFromTopCabinetMm: topT + sp.yFromTop,
        thicknessMm: sp.el.thickness_mm,
      };
      if (sp.el.column_left_mm != null && sp.el.column_right_mm != null) {
        obs.columnLeftMm  = leftT2 + sp.el.column_left_mm;
        obs.columnRightMm = leftT2 + sp.el.column_right_mm;
      }
      hObstacles.push(obs);
    }
  }

  hObstacles.push({
    id: '__bottom__',
    label: bottom.construction !== 'none' ? (bottom.construction === 'full' ? 'Fund' : 'Traversa jos') : 'Margine jos',
    type: 'bottom',
    yFromTopCabinetMm: H - botT,
    thicknessMm: botT,
  });

  // ── Vertical obstacles (sorted left-to-right) ────────────────────────────
  const leftT = lateral_left.present ? lateral_left.thickness_mm : 0;
  const rightT = lateral_right.present ? lateral_right.thickness_mm : 0;

  const vObstacles: StructuralObstacle[] = [];

  vObstacles.push({
    id: '__left__',
    label: lateral_left.present ? 'Laterala stanga' : 'Margine stanga',
    type: 'left',
    yFromTopCabinetMm: 0,
    thicknessMm: leftT,
  });

  const dividers = cfg.interior_elements.filter(e => e.type === 'divider');
  for (const div of dividers) {
    // position_x is the center of the divider in mm from the inner-left face.
    const centerXMm = leftT + div.position_x;
    const xMm = centerXMm - div.thickness_mm / 2;
    // zone_top_mm / zone_bottom_mm are offsets from inner top face; convert to cabinet coords
    const rowTopMm = div.zone_top_mm != null ? topT + div.zone_top_mm : 0;
    const rowBottomMm = div.zone_bottom_mm != null ? topT + div.zone_bottom_mm : H;
    vObstacles.push({
      id: div.id,
      label: 'Perete intermediar',
      type: 'divider',
      yFromTopCabinetMm: xMm, // repurposed as X position (left face) for vertical obstacles
      thicknessMm: div.thickness_mm,
      rowTopMm,
      rowBottomMm,
    });
  }
  vObstacles.sort((a, b) => a.yFromTopCabinetMm - b.yFromTopCabinetMm);

  vObstacles.push({
    id: '__right__',
    label: lateral_right.present ? 'Laterala dreapta' : 'Margine dreapta',
    type: 'right',
    yFromTopCabinetMm: W - rightT,
    thicknessMm: rightT,
  });

  // ── Build zones grid (each horizontal band × each vertical band) ──────────
  // A column-scoped shelf is only an obstacle for vertical bands it overlaps;
  // in other bands it is transparent and the zone uses the next relevant obstacle.

  // Helper: does a horizontal obstacle act as a boundary for a given vertical band [bandLeft, bandRight)?
  function hObsCoversVBand(obs: StructuralObstacle, bandLeft: number, bandRight: number): boolean {
    if (obs.columnLeftMm == null || obs.columnRightMm == null) return true; // full-width obstacle
    // shelf covers band if it overlaps more than half the band width
    return obs.columnLeftMm <= bandLeft + 0.5 && obs.columnRightMm >= bandRight - 0.5;
  }

  // Helper: does a vertical obstacle (divider) act as a boundary for a given horizontal band [bandTop, bandBottom)?
  function vObsCoversHBand(obs: StructuralObstacle, bandTop: number, bandBottom: number): boolean {
    if (obs.rowTopMm == null || obs.rowBottomMm == null) return true; // full-height obstacle (lateral)
    // divider covers band only if it fully spans it
    return obs.rowTopMm <= bandTop + 0.5 && obs.rowBottomMm >= bandBottom - 0.5;
  }

  const zones: StructuralZone[] = [];

  // Collect all unique horizontal band boundaries from hObstacles
  const hBoundaries = Array.from(new Set(
    hObstacles.flatMap(o => [o.yFromTopCabinetMm, o.yFromTopCabinetMm + o.thicknessMm])
  )).sort((a, b) => a - b);

  // For each horizontal open band (between consecutive boundaries), determine which
  // vertical obstacles are active in that band, then build zones.
  for (let hi = 0; hi < hBoundaries.length - 1; hi++) {
    const bandTop = hBoundaries[hi];
    const bandBot = hBoundaries[hi + 1];

    // Check if this band is inside a horizontal obstacle (not open space)
    const insideHObs = hObstacles.some(
      o => o.yFromTopCabinetMm <= bandTop && o.yFromTopCabinetMm + o.thicknessMm >= bandBot
    );
    if (insideHObs) continue;

    // Find which horizontal obstacles bound this band from top and bottom
    const topObs = hObstacles.slice().reverse().find(
      o => o.yFromTopCabinetMm + o.thicknessMm <= bandTop + 0.5 &&
           hObsCoversVBand(o, 0, W) // use a dummy full-width check for top/bottom obstacles
    ) ?? hObstacles[0];
    const botObs = hObstacles.find(
      o => o.yFromTopCabinetMm >= bandBot - 0.5 &&
           hObsCoversVBand(o, 0, W)
    ) ?? hObstacles[hObstacles.length - 1];

    // Vertical obstacles active in this horizontal band
    const activeV = vObstacles.filter(obs => vObsCoversHBand(obs, bandTop, bandBot));

    for (let vi = 0; vi < activeV.length - 1; vi++) {
      const leftObs = activeV[vi];
      const rightObs = activeV[vi + 1];
      const zoneLeftMm = leftObs.yFromTopCabinetMm + leftObs.thicknessMm;
      const zoneRightMm = rightObs.yFromTopCabinetMm;
      if (zoneRightMm <= zoneLeftMm) continue;

      // Find correct top/bottom obstacles for this specific vertical band
      const relevantH = hObstacles.filter(obs => hObsCoversVBand(obs, zoneLeftMm, zoneRightMm));
      const colTopObs = relevantH.slice().reverse().find(
        o => o.yFromTopCabinetMm + o.thicknessMm <= bandTop + 0.5
      ) ?? relevantH[0];
      const colBotObs = relevantH.find(
        o => o.yFromTopCabinetMm >= bandBot - 0.5
      ) ?? relevantH[relevantH.length - 1];

      const zoneTopMm = colTopObs.yFromTopCabinetMm + colTopObs.thicknessMm;
      const zoneBotMm = colBotObs.yFromTopCabinetMm;
      if (zoneBotMm <= zoneTopMm) continue;

      const zoneId = `${colTopObs.id}__${colBotObs.id}__${leftObs.id}__${rightObs.id}`;
      // Avoid duplicate zones (same bounds already added)
      if (zones.some(z => z.id === zoneId)) continue;

      zones.push({
        id: zoneId,
        topMm: zoneTopMm,
        bottomMm: zoneBotMm,
        leftMm: zoneLeftMm,
        rightMm: zoneRightMm,
        topObstacle: colTopObs,
        bottomObstacle: colBotObs,
        leftObstacle: leftObs,
        rightObstacle: rightObs,
      });
    }
  }

  return zones;
}

function calcInteriorElements(cfg: BodyV2Config, inner: InnerBox): BodyV2Piece[] {
  const pieces: BodyV2Piece[] = [];
  const shelfPositions = calcShelfPositions(cfg, inner.height);

  const topStructH = cfg.top.construction !== 'none' ? cfg.top.thickness_mm : 0;
  const botStructH = cfg.bottom.construction !== 'none' ? cfg.bottom.thickness_mm : 0;
  const fullDividerHeight = cfg.dims.height_mm - topStructH - botStructH;

  for (const el of cfg.interior_elements) {
    const setF = el.setback_front_mm ?? 0;
    const setB = el.setback_back_mm ?? 0;
    const depth = inner.depth - setF - setB;

    if (el.type === 'fixed_shelf' || el.type === 'shelf') {
      // If column bounds are set, the shelf spans only that column; otherwise full inner width
      const shelfWidth = (el.column_left_mm != null && el.column_right_mm != null)
        ? el.column_right_mm - el.column_left_mm
        : inner.width;
      pieces.push({
        id: uid(),
        label: el.type === 'shelf' ? 'Polita mobila' : 'Polita fixa',
        description: `L=${Math.round(shelfWidth)} Ad=${depth}`,
        width_mm: depth,
        height_mm: Math.round(shelfWidth),
        qty: 1,
        material: 'PAL',
        grain_direction: 'horizontal',
        edgeband_top: false,
        edgeband_bottom: false,
        edgeband_left: true,
        edgeband_right: setB === 0 && !cfg.has_back,
      });
    }

    if (el.type === 'divider') {
      const dividerHeight = (el.zone_top_mm != null && el.zone_bottom_mm != null)
        ? Math.round(el.zone_bottom_mm - el.zone_top_mm)
        : fullDividerHeight;
      // Muchia de sus: descoperita doar daca nu exista capac full (traversa nu acopera toata muchia)
      const topCovered = cfg.top.construction === 'full';
      // Muchia de jos: descoperita doar daca nu exista fund full
      const botCovered = cfg.bottom.construction === 'full';
      // Muchia din spate: acoperita de HDF daca has_back
      const backCovered = cfg.has_back;
      pieces.push({
        id: uid(),
        label: 'Perete intermediar',
        description: `H=${dividerHeight} Ad=${depth}`,
        width_mm: depth,
        height_mm: dividerHeight,
        qty: 1,
        material: 'PAL',
        grain_direction: 'vertical',
        edgeband_top: !topCovered,
        edgeband_bottom: !botCovered,
        edgeband_left: (el.setback_front_mm ?? 0) === 0,
        edgeband_right: (el.setback_back_mm ?? 0) === 0 && !backCovered,
      });
    }

    if (el.type === 'back_panel') {
      const sp = shelfPositions.find(s => s.el.id === el.id);
      const panelH = sp ? Math.round(sp.effectiveH) : inner.height;
      const panelW = (el.column_left_mm != null && el.column_right_mm != null)
        ? el.column_right_mm - el.column_left_mm
        : inner.width;
      pieces.push({
        id: uid(),
        label: 'Spate plin',
        description: `L=${panelW} H=${panelH}`,
        width_mm: panelW,
        height_mm: panelH,
        qty: 1,
        material: 'PAL',
        grain_direction: 'vertical',
        edgeband_top: false,
        edgeband_bottom: false,
        edgeband_left: false,
        edgeband_right: false,
      });
    }

    if (el.type === 'drawer') {
      const frontType = el.drawer_front_type ?? 'applied';
      const sideH = Math.round(el.drawer_side_height_mm ?? 115);
      // Latime interioara coloana
      const colW = (el.column_left_mm != null && el.column_right_mm != null)
        ? el.column_right_mm - el.column_left_mm
        : inner.width;

      // Adancimea efectiva = inner.depth minus separatorul spate din aceeasi coloana SI zona.
      // Un back_panel din zona de sub polita NU trebuie sa afecteze sertarele din zona de deasupra.
      const colLeft = el.column_left_mm ?? 0;
      const colRight = el.column_right_mm ?? inner.width;
      const colCenter = (colLeft + colRight) / 2;
      // Fundul zonei sertarului in coordonate inner (zone_bottom_mm e in cabinet coords)
      const drawerZoneBottomInner = el.zone_bottom_mm != null
        ? el.zone_bottom_mm - topStructH
        : Infinity;
      const backPanel = cfg.interior_elements.find(bp => {
        if (bp.type !== 'back_panel') return false;
        const bpLeft = bp.column_left_mm ?? 0;
        const bpRight = bp.column_right_mm ?? inner.width;
        if (!(bpLeft <= colCenter + 0.5 && bpRight >= colCenter - 0.5)) return false;
        // back_panel trebuie sa fie in aceeasi zona: topul lui (inner) < fundul zonei sertarului (inner)
        const bpTopInner = bp.y_from_inner_top_mm ?? 0;
        return bpTopInner < drawerZoneBottomInner - 0.5;
      });
      const effectiveDepth = backPanel
        ? inner.depth - backPanel.thickness_mm - (backPanel.setback_back_mm ?? 0)
        : inner.depth;

      const railLen = calcBlumRailLength(effectiveDepth, frontType);
      const PAL = 18;
      // Lungimea lateralei (directia adancimii) = lungime glisiera - 10mm
      const sideLen = Math.round(railLen - 10);
      // Latimea exterioara a cutiei = interior coloana - 13mm (spatiu glisiere Blum, ~6.5mm/parte)
      const boxOuterW = Math.round(colW - 13);
      // Latimea interioara fata/spate = boxOuterW - 2 × PAL (incadrate intre laterale)
      const frontBackW = Math.round(boxOuterW - 2 * PAL);
      // Inaltimea fata/spate = sideH - 18mm (grosime fund) - 13mm (gap Blum de jos)
      const frontBackH = sideH - PAL - 13;

      // Laterale ×2: sideLen × sideH
      pieces.push({
        id: uid(),
        label: 'Laterala cutie sertar',
        description: `L=${sideLen} H=${sideH}`,
        width_mm: sideLen,
        height_mm: sideH,
        qty: 2,
        material: 'PAL',
        grain_direction: 'vertical',
        edgeband_top: true,
        edgeband_bottom: false,
        edgeband_left: false,
        edgeband_right: false,
      });
      // Fata cutie: frontBackW × frontBackH (incadrata intre laterale, deasupra fundului)
      pieces.push({
        id: uid(),
        label: 'Fata cutie sertar',
        description: `L=${frontBackW} H=${frontBackH}`,
        width_mm: frontBackW,
        height_mm: frontBackH,
        qty: 1,
        material: 'PAL',
        grain_direction: 'vertical',
        edgeband_top: true,
        edgeband_bottom: false,
        edgeband_left: false,
        edgeband_right: false,
      });
      // Spate cutie: frontBackW × frontBackH (identic cu fata)
      pieces.push({
        id: uid(),
        label: 'Spate cutie sertar',
        description: `L=${frontBackW} H=${frontBackH}`,
        width_mm: frontBackW,
        height_mm: frontBackH,
        qty: 1,
        material: 'PAL',
        grain_direction: 'vertical',
        edgeband_top: true,
        edgeband_bottom: false,
        edgeband_left: false,
        edgeband_right: false,
      });
      // Fund: sideLen × frontBackW (pe latime: de la laterala la laterala; adancime: toata lungimea)
      pieces.push({
        id: uid(),
        label: 'Fund cutie sertar',
        description: `L=${sideLen} Ad=${frontBackW}`,
        width_mm: sideLen,
        height_mm: frontBackW,
        qty: 1,
        material: 'PAL',
        grain_direction: 'horizontal',
        edgeband_top: false,
        edgeband_bottom: false,
        edgeband_left: false,
        edgeband_right: false,
      });
    }

    if (el.type === 'fixed_face') {
      const T = el.thickness_mm ?? 18;
      const setL = el.face_setback_left_mm   ?? 0;
      const setR = el.face_setback_right_mm  ?? 0;
      const setT = el.face_setback_top_mm    ?? 0;
      const setB = el.face_setback_bottom_mm ?? 0;
      const panelW = cfg.dims.width_mm  - setL - setR;
      const panelH = cfg.dims.height_mm - setT - setB;
      if (panelW > 0 && panelH > 0) {
        pieces.push({
          id: uid(),
          label: 'Fata fixa',
          description: `L=${panelW} H=${panelH} G=${T}`,
          width_mm: panelW,
          height_mm: panelH,
          qty: 1,
          material: 'PAL',
          grain_direction: 'vertical',
          edgeband_top:    true,
          edgeband_bottom: true,
          edgeband_left:   true,
          edgeband_right:  true,
        });
      }
    }
  }

  return pieces;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Fronturi
// ─────────────────────────────────────────────────────────────────────────────

function calcFronts(cfg: BodyV2Config, inner: InnerBox): BodyV2Piece[] {
  const pieces: BodyV2Piece[] = [];
  const { gaps, dims, front_area } = cfg;

  const fa = (() => {
    const base = front_area ?? { offset_top_mm: 0, offset_bottom_mm: 0, offset_left_mm: 0, offset_right_mm: 0 };
    const fixedFace = cfg.interior_elements?.find(el => el.type === 'fixed_face');
    if (!fixedFace) return base;
    // Adjust available front area to exclude the fixed_face panel.
    // Panel covers: vertical [setT … outerH-setB], horizontal [setL … outerW-setR].
    // Remaining front area is the strip(s) outside the panel.
    // For each axis, if the panel is flush at one end and has a setback at the other,
    // push the front_area offset to the edge of the panel on the flush side.
    const setT = fixedFace.face_setback_top_mm    ?? 0;
    const setB = fixedFace.face_setback_bottom_mm ?? 0;
    const setL = fixedFace.face_setback_left_mm   ?? 0;
    const setR = fixedFace.face_setback_right_mm  ?? 0;
    const oH   = dims.height_mm;
    const oW   = dims.width_mm;
    let { offset_top_mm: oT, offset_bottom_mm: oB, offset_left_mm: oL, offset_right_mm: oR } = base;
    // Vertical: panel flush at top → fronts start after panel bottom
    if (setT === 0) oT = Math.max(oT, oH - setB);
    // Vertical: panel flush at bottom → fronts end before panel top
    if (setB === 0) oB = Math.max(oB, oH - setT);
    // Horizontal: panel flush at left → fronts start after panel right
    if (setL === 0) oL = Math.max(oL, oW - setR);
    // Horizontal: panel flush at right → fronts end before panel left
    if (setR === 0) oR = Math.max(oR, oW - setL);
    return { offset_top_mm: oT, offset_bottom_mm: oB, offset_left_mm: oL, offset_right_mm: oR };
  })();

  // Panel thicknesses — used for legacy zones without bounds
  const topT   = cfg.top.construction    !== 'none' ? (cfg.top.construction    === 'full' ? cfg.top.thickness_mm    : cfg.top.rail_front_width_mm)   : 0;
  const botT   = cfg.bottom.construction !== 'none' ? (cfg.bottom.construction === 'full' ? cfg.bottom.thickness_mm : cfg.bottom.rail_front_width_mm) : 0;
  const leftT  = cfg.lateral_left.present  ? cfg.lateral_left.thickness_mm  : 0;
  const rightT = cfg.lateral_right.present ? cfg.lateral_right.thickness_mm : 0;

  // For a root zone WITH bounds:
  //   applied → use outer bounds (front physically covers panel faces)
  //   inset   → use inner bounds (front fits inside the opening)
  // For a root zone WITHOUT bounds (legacy / added via "click"):
  //   applied → full dims minus gaps
  //   inset   → inner dims minus gaps
  // Sub-zones always split the parent's available space proportionally.

  // outerW/H = exterior zone size (for applied fronts)
  // innerW/H = interior zone size (for inset fronts)
  // Sub-zones split outerW/H proportionally; at leaf level the correct size is chosen.
  // edgeGaps: the gap to apply on each side of the leaf front.
  // Outer edges use left/right/top/bottom_mm; inner edges (adjacent to another front) use middle_mm/2.
  interface EdgeGaps { left: number; right: number; top: number; bottom: number; }

  function processZone(
    zone: FrontZone,
    outerW: number, outerH: number,
    innerW: number, innerH: number,
    edgeGaps: EdgeGaps,
  ): void {
    if (zone.sub_zones.length === 0) {
      if (zone.front_type === 'open') return;

      const eL = zone.ext_left_mm   ?? 0;
      const eR = zone.ext_right_mm  ?? 0;
      const eT = zone.ext_top_mm    ?? 0;
      const eB = zone.ext_bottom_mm ?? 0;

      const availW = (zone.front_type === 'applied' ? outerW : innerW) + eL + eR;
      const availH = (zone.front_type === 'applied' ? outerH : innerH) + eT + eB;
      const frontW = availW - edgeGaps.left - edgeGaps.right;
      const frontH = availH - edgeGaps.top  - edgeGaps.bottom;
      if (frontW <= 0 || frontH <= 0) return;

      pieces.push({
        id: uid(),
        label: 'Front',
        description: `W=${Math.round(frontW)} H=${Math.round(frontH)} tip=${zone.front_type}`,
        width_mm: Math.round(frontW),
        height_mm: Math.round(frontH),
        qty: 1,
        material: 'PAL',
        grain_direction: 'vertical',
        edgeband_top: true,
        edgeband_bottom: true,
        edgeband_left: true,
        edgeband_right: true,
      });
      return;
    }

    const totalWeight = zone.sub_zones.reduce((s, z) => s + z.weight, 0);
    const n = zone.sub_zones.length;

    // Compute integer outerSlices using floor+remainder to avoid rounding errors.
    // outerSlice_i = finished_i + nearGap_i + farGap_i
    // finished dimensions are integers; extra mm distributed to last zones.
    // Determine if all leaf descendants are inset (so we should slice innerTotal, not outerTotal)
    function allLeavesInset(z: FrontZone): boolean {
      if (z.sub_zones.length === 0) return z.front_type === 'inset';
      return z.sub_zones.every(s => allLeavesInset(s));
    }
    const useInner = allLeavesInset(zone);

    function integerSlices(outerTotal: number, innerTotal: number, outerOtherDim: number, innerOtherDim: number, isH: boolean): void {
      // For inset zones, slicing is done on innerTotal (interior space); for applied, on outerTotal.
      const sliceTotal = useInner ? innerTotal : outerTotal;
      // Total gap space = outer_near + (n-1)*middle + outer_far
      const nearOuter = isH ? edgeGaps.top    : edgeGaps.left;
      const farOuter  = isH ? edgeGaps.bottom : edgeGaps.right;
      const totalGaps = nearOuter + gaps.middle_mm * (n - 1) + farOuter;
      const totalFinished = sliceTotal - totalGaps;

      // Pinned zones (size_mm set) have fixed finished sizes
      const pinnedTotal = zone.sub_zones.reduce((a, s) => a + (s.size_mm ?? 0), 0);
      const freeIndices = zone.sub_zones.map((s, i) => s.size_mm == null ? i : -1).filter(i => i >= 0);
      const freeCount = freeIndices.length;
      const freeTotal = totalFinished - pinnedTotal;
      const baseSize = freeCount > 0 ? Math.floor(freeTotal / freeCount) : 0;
      const remainder = freeCount > 0 ? Math.round(freeTotal - baseSize * freeCount) : 0;

      const finishedSizes = zone.sub_zones.map(s => s.size_mm ?? 0);
      let freeIdx = 0;
      freeIndices.forEach((idx) => {
        finishedSizes[idx] = Math.max(1, baseSize + (freeIdx < remainder ? 1 : 0));
        freeIdx++;
      });

      zone.sub_zones.forEach((sub, i) => {
        const finishedDim = finishedSizes[i];
        const nearGap = i === 0     ? nearOuter          : gaps.middle_mm / 2;
        const farGap  = i === n - 1 ? farOuter           : gaps.middle_mm / 2;
        // outerSlice/innerSlice = finishedDim + edge gaps; processZone subtracts them at leaf level.
        const outerSlice = finishedDim + nearGap + farGap;
        const subEdgeGaps: EdgeGaps = isH
          ? { left: edgeGaps.left, right: edgeGaps.right, top: nearGap, bottom: farGap }
          : { top: edgeGaps.top, bottom: edgeGaps.bottom, left: nearGap, right: farGap };

        if (isH) {
          processZone(sub, outerOtherDim, outerSlice, innerOtherDim, outerSlice, subEdgeGaps);
        } else {
          processZone(sub, outerSlice, outerOtherDim, outerSlice, innerOtherDim, subEdgeGaps);
        }
      });
    }

    if (zone.orientation === 'horizontal') {
      integerSlices(outerH, innerH, outerW, innerW, true);
    } else {
      integerSlices(outerW, innerW, outerH, innerH, false);
    }
  }

  for (const zone of cfg.front_zones) {
    let outerW: number, outerH: number;
    let innerW2: number, innerH2: number;

    if (zone.bounds) {
      outerW = dims.width_mm  - zone.bounds.outer_left_mm - zone.bounds.outer_right_mm;
      outerH = dims.height_mm - zone.bounds.outer_top_mm  - zone.bounds.outer_bottom_mm;
      innerW2 = dims.width_mm  - zone.bounds.inner_left_mm - zone.bounds.inner_right_mm;
      innerH2 = dims.height_mm - zone.bounds.inner_top_mm  - zone.bounds.inner_bottom_mm;
    } else {
      // Legacy zones without bounds: applied uses full dims, inset uses inner dims
      outerW = dims.width_mm  - fa.offset_left_mm - fa.offset_right_mm;
      outerH = dims.height_mm - fa.offset_top_mm  - fa.offset_bottom_mm;
      // For inset: laterals limit W on both sides; top panel limits H from above only.
      // The bottom panel/traverse does NOT limit an inset front — the front passes in front of it.
      // ext_bottom_mm is measured from the cabinet exterior base downward.
      const subLeft  = fa.offset_left_mm   < leftT  + 1 ? leftT  : 0;
      const subRight = fa.offset_right_mm  < rightT + 1 ? rightT : 0;
      const subTop   = fa.offset_top_mm    < topT   + 1 ? topT   : 0;
      innerW2 = outerW - subLeft - subRight;
      innerH2 = outerH - subTop;
    }

    processZone(zone, outerW, outerH, innerW2, innerH2, {
      left: gaps.left_mm, right: gaps.right_mm,
      top: gaps.top_mm,   bottom: gaps.bottom_mm,
    });
  }

  return pieces;
}

// ─────────────────────────────────────────────────────────────────────────────
//  Main export
// ─────────────────────────────────────────────────────────────────────────────
export function calculateBodyV2Pieces(cfg: BodyV2Config): BodyV2Piece[] {
  _idCounter = 0;
  const inner = calcInnerBox(cfg);

  const ll = calcLateral(cfg, 'left');
  const lr = calcLateral(cfg, 'right');
  const corpPieces: BodyV2Piece[] = [
    ...(ll ? [ll] : []),
    ...(lr ? [lr] : []),
    ...calcPanel(cfg, 'top'),
    ...calcPanel(cfg, 'bottom'),
    ...calcInteriorElements(cfg, inner),
  ];

  const back = calcBack(cfg);
  const hdfPieces: BodyV2Piece[] = back ? [back] : [];

  const frontPieces = calcFronts(cfg, inner);

  const allPieces = [
    ...corpPieces.map(p => ({ ...p, category: 'corp' as const })),
    ...hdfPieces.map(p => ({ ...p, category: 'hdf' as const })),
    ...frontPieces.map(p => ({ ...p, category: 'front' as const })),
  ];

  const ov = cfg.edgeband_overrides;
  if (!ov) return allPieces;

  return allPieces.map(p => {
    const o = ov[p.id];
    if (!o) return p;
    return {
      ...p,
      ...(o.top    !== undefined ? { edgeband_top:    o.top    } : {}),
      ...(o.bottom !== undefined ? { edgeband_bottom: o.bottom } : {}),
      ...(o.left   !== undefined ? { edgeband_left:   o.left   } : {}),
      ...(o.right  !== undefined ? { edgeband_right:  o.right  } : {}),
    };
  });
}

export function defaultPanelConfig(which: 'top' | 'bottom'): PanelConfig {
  return {
    construction: which === 'top' ? 'two_rails' : 'full',
    thickness_mm: 18,
    joint_left: 'inset',
    joint_right: 'inset',
    setback_front_mm: 0,
    setback_back_mm: 0,
    coupling_distance_mm: 0,
    include_lateral_left: false,
    include_lateral_right: false,
    rail_front_orientation: 'horizontal',
    rail_front_width_mm: 100,
    rail_front_setback_mm: 0,
    rail_back_orientation: 'horizontal',
    rail_back_width_mm: 100,
    rail_back_setback_mm: 0,
  };
}

export function defaultLateralConfig(): LateralConfig {
  return {
    present: true,
    thickness_mm: 18,
    setback_front_mm: 0,
    setback_back_mm: 0,
  };
}

export function defaultFrontArea(): FrontArea {
  return { offset_top_mm: 0, offset_bottom_mm: 0, offset_left_mm: 0, offset_right_mm: 0 };
}

// ─────────────────────────────────────────────────────────────────────────────
//  Metrics helpers (for price calculator)
// ─────────────────────────────────────────────────────────────────────────────

export interface PieceMetrics {
  area_m2: number;    // width_mm × height_mm × qty / 1_000_000
  edgeband_ml: number; // total edgeband linear meters for the piece
}

export function calcPieceMetrics(piece: import('./types').BodyV2Piece): PieceMetrics {
  const area_m2 = (piece.width_mm * piece.height_mm * piece.qty) / 1_000_000;
  const edgePerUnit =
    (piece.edgeband_top    ? piece.width_mm  / 1000 : 0) +
    (piece.edgeband_bottom ? piece.width_mm  / 1000 : 0) +
    (piece.edgeband_left   ? piece.height_mm / 1000 : 0) +
    (piece.edgeband_right  ? piece.height_mm / 1000 : 0);
  return { area_m2, edgeband_ml: edgePerUnit * piece.qty };
}

export interface BodyMetrics {
  corp_area_m2: number;
  corp_edgeband_ml: number;
  hdf_area_m2: number;
  front_area_m2: number;
  front_edgeband_ml: number;
}

export function calcBodyMetrics(cfg: BodyV2Config): BodyMetrics {
  const pieces = calculateBodyV2Pieces(cfg);
  const result: BodyMetrics = {
    corp_area_m2: 0,
    corp_edgeband_ml: 0,
    hdf_area_m2: 0,
    front_area_m2: 0,
    front_edgeband_ml: 0,
  };
  for (const p of pieces) {
    const m = calcPieceMetrics(p);
    if (p.category === 'corp') {
      result.corp_area_m2 += m.area_m2;
      result.corp_edgeband_ml += m.edgeband_ml;
    } else if (p.category === 'hdf') {
      result.hdf_area_m2 += m.area_m2;
    } else if (p.category === 'front') {
      result.front_area_m2 += m.area_m2;
      result.front_edgeband_ml += m.edgeband_ml;
    }
  }
  return result;
}

export function defaultBodyV2Config(): Omit<BodyV2Config, 'id' | 'created_at'> {
  return {
    name: 'Corp nou',
    code: '',
    dims: { width_mm: 600, height_mm: 720, depth_mm: 560, thickness_mm: 18 },
    gaps: { top_mm: 2, bottom_mm: 2, left_mm: 2, right_mm: 2, middle_mm: 3 },
    top: defaultPanelConfig('top'),
    bottom: defaultPanelConfig('bottom'),
    lateral_left: defaultLateralConfig(),
    lateral_right: defaultLateralConfig(),
    front_zones: [],
    front_area: defaultFrontArea(),
    interior_elements: [],
    has_back: true,
    back_thickness_mm: 3,
    back_gap_mm: 1,
    notes: '',
  };
}
