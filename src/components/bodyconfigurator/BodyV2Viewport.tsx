import { useRef, useMemo, useEffect, Suspense } from 'react';
import { Canvas, useFrame, useThree, useLoader } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { BodyV2Config, BodyV2ViewMode, FrontZone, DrawerFrontType } from '../../lib/types';
import { calcShelfPositions, ShelfPos, calcBlumRailLength } from '../../lib/bodyV2Calculator';

interface Props {
  config: BodyV2Config;
  viewMode?: BodyV2ViewMode;
  explode: boolean;
  corpColor?: string;
  frontColor?: string;
  corpTextureUrl?: string;
  frontTextureUrl?: string;
}

export function sceneScale(cfg: BodyV2Config): number {
  return 1 / cfg.dims.height_mm;
}

interface BoardProps {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  opacity?: number;
  explodeOffset?: [number, number, number];
  explode?: boolean;
  textureUrl?: string;
}

function TexturedBoardMat({ color, opacity, textureUrl, size }: { color: string; opacity: number; textureUrl: string; size: [number, number, number] }) {
  const texture = useLoader(THREE.TextureLoader, textureUrl);
  const tex = useMemo(() => {
    const t = texture.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // Repeat based on real-world scale: texture represents ~600mm, tile over board dimensions
    t.repeat.set(size[0] / 0.6, size[1] / 0.6);
    t.needsUpdate = true;
    return t;
  }, [texture, size[0], size[1]]);

  return (
    <meshStandardMaterial
      map={tex}
      opacity={opacity}
      transparent={opacity < 1}
      roughness={0.65}
      metalness={0.02}
      depthWrite={opacity >= 1}
    />
  );
}

function Board({ position, size, color, opacity = 1, explodeOffset = [0, 0, 0], explode = false, textureUrl }: BoardProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const restPos = useMemo(() => new THREE.Vector3(...position), [position]);
  const exPos = useMemo(() => new THREE.Vector3(
    position[0] + explodeOffset[0],
    position[1] + explodeOffset[1],
    position[2] + explodeOffset[2],
  ), [position, explodeOffset]);

  useFrame(() => {
    if (!meshRef.current) return;
    const target = explode ? exPos : restPos;
    meshRef.current.position.lerp(target, 0.1);
  });

  return (
    <mesh ref={meshRef} position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      {textureUrl ? (
        <Suspense fallback={<meshStandardMaterial color={color} opacity={opacity} transparent={opacity < 1} roughness={0.55} metalness={0.04} depthWrite={opacity >= 1} />}>
          <TexturedBoardMat color={color} opacity={opacity} textureUrl={textureUrl} size={size} />
        </Suspense>
      ) : (
        <meshStandardMaterial
          color={color}
          opacity={opacity}
          transparent={opacity < 1}
          roughness={0.55}
          metalness={0.04}
          depthWrite={opacity >= 1}
        />
      )}
    </mesh>
  );
}

function BoardOutline({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  const geo = useMemo(() => new THREE.BoxGeometry(...size), [size[0], size[1], size[2]]);
  return (
    <lineSegments position={position}>
      <edgesGeometry args={[geo]} />
      <lineBasicMaterial color="#1e293b" />
    </lineSegments>
  );
}

// ─── Recursively compute front leaf rectangles ───────────────────────────────
interface FrontRect {
  x: number; // center x in scene coords relative to cabinet center
  y: number; // center y in scene coords relative to cabinet center
  w: number;
  h: number;
  type: string;
}

interface LeafGaps { left: number; right: number; top: number; bottom: number; }

function allLeavesInset(z: FrontZone): boolean {
  if (z.sub_zones.length === 0) return z.front_type === 'inset';
  return z.sub_zones.every(s => allLeavesInset(s));
}

// bounds = full allocated rectangle (no gaps subtracted yet)
// leafGaps = gaps to subtract at this leaf on each side
function collectFrontRects(
  zone: FrontZone,
  extLeft: number, extBottom: number, extRight: number, extTop: number,
  intLeft: number, intBottom: number, intRight: number, intTop: number,
  gaps: BodyV2Config['gaps'],
  S: number,
  leafGaps: LeafGaps,
): FrontRect[] {
  const rects: FrontRect[] = [];

  if (zone.sub_zones.length === 0) {
    if (zone.front_type === 'open') return rects;

    const eL = (zone.ext_left_mm   ?? 0) * S;
    const eR = (zone.ext_right_mm  ?? 0) * S;
    const eT = (zone.ext_top_mm    ?? 0) * S;
    const eB = (zone.ext_bottom_mm ?? 0) * S;

    const l = (zone.front_type === 'applied' ? extLeft   : intLeft)   - eL;
    const r = (zone.front_type === 'applied' ? extRight  : intRight)  + eR;
    const b = (zone.front_type === 'applied' ? extBottom : intBottom) - eB;
    const t = (zone.front_type === 'applied' ? extTop    : intTop)    + eT;

    const w = (r - l) - leafGaps.left - leafGaps.right;
    const h = (t - b) - leafGaps.top  - leafGaps.bottom;
    if (w <= 0 || h <= 0) return rects;
    rects.push({
      x: (l + leafGaps.left + r - leafGaps.right) / 2,
      y: (b + leafGaps.bottom + t - leafGaps.top) / 2,
      w, h,
      type: zone.front_type,
    });
    return rects;
  }

  const useInnerSplit = allLeavesInset(zone);
  const splitLeft   = useInnerSplit ? intLeft   : extLeft;
  const splitRight  = useInnerSplit ? intRight  : extRight;
  const splitBottom = useInnerSplit ? intBottom : extBottom;
  const splitTop    = useInnerSplit ? intTop    : extTop;

  const totalW = splitRight - splitLeft;
  const totalH = splitTop   - splitBottom;
  const totalWeight = zone.sub_zones.reduce((s, z) => s + z.weight, 0);
  const n = zone.sub_zones.length;
  const midGap = gaps.middle_mm * S;

  if (zone.orientation === 'horizontal') {
    const nearOuter = leafGaps.top;
    const farOuter  = leafGaps.bottom;
    let curY = splitTop;
    zone.sub_zones.forEach((sub, i) => {
      const frac = sub.weight / totalWeight;
      const subH = frac * totalH;
      const nearGap = i === 0     ? nearOuter : midGap / 2;
      const farGap  = i === n - 1 ? farOuter  : midGap / 2;
      const subTop    = curY;
      const subBottom = curY - subH;
      const subLeafGaps: LeafGaps = { left: leafGaps.left, right: leafGaps.right, top: nearGap, bottom: farGap };
      rects.push(...collectFrontRects(sub, extLeft, subBottom, extRight, subTop, intLeft, subBottom, intRight, subTop, gaps, S, subLeafGaps));
      curY -= subH;
    });
  } else {
    const nearOuter = leafGaps.left;
    const farOuter  = leafGaps.right;
    let curX = splitLeft;
    zone.sub_zones.forEach((sub, i) => {
      const frac = sub.weight / totalWeight;
      const subW = frac * totalW;
      const nearGap = i === 0     ? nearOuter : midGap / 2;
      const farGap  = i === n - 1 ? farOuter  : midGap / 2;
      const subLeft  = curX;
      const subRight = curX + subW;
      const subLeafGaps: LeafGaps = { left: nearGap, right: farGap, top: leafGaps.top, bottom: leafGaps.bottom };
      rects.push(...collectFrontRects(sub, subLeft, extBottom, subRight, extTop, subLeft, intBottom, subRight, intTop, gaps, S, subLeafGaps));
      curX += subW;
    });
  }

  return rects;
}

interface CabinetSceneProps {
  config: BodyV2Config;
  explode: boolean;
  corpColor?: string;
  frontColor?: string;
  corpTextureUrl?: string;
  frontTextureUrl?: string;
}

export function CabinetScene({ config, explode, corpColor, frontColor, corpTextureUrl, frontTextureUrl }: CabinetSceneProps) {
  const { dims, top, bottom, lateral_left, lateral_right, has_back, back_thickness_mm } = config;

  const S = sceneScale(config);

  const W = dims.width_mm * S;
  const H = dims.height_mm * S;
  const D = dims.depth_mm * S;
  const T = dims.thickness_mm * S;
  const BT = back_thickness_mm * S;

  const topT = top.construction !== 'none' ? top.thickness_mm * S : 0;
  const botT = bottom.construction !== 'none' ? bottom.thickness_mm * S : 0;
  const leftT = lateral_left.present ? lateral_left.thickness_mm * S : 0;
  const rightT = lateral_right.present ? lateral_right.thickness_mm * S : 0;

  const iW = W - leftT - rightT;
  const iH = H - topT - botT;

  const EX = 0.25;

  // Colors: use provided material colors or diagnostic defaults
  const CC = corpColor ?? '#93c5fd';    // corp color
  const FC = frontColor ?? '#f0c98a';   // front color

  type BoardEntry = {
    position: [number, number, number];
    size: [number, number, number];
    color: string;
    explodeOffset?: [number, number, number];
    outline?: boolean;
    opacity?: number;
    textureUrl?: string;
  };

  const boards: BoardEntry[] = [];

  // coupling: inset panel shifts inward on Y; if include_lateral is set, lateral shortens to match
  const topCoupL = (top.construction === 'full' && top.joint_left === 'inset' && top.include_lateral_left)
    ? (top.coupling_distance_mm ?? 0) * S : 0;
  const topCoupR = (top.construction === 'full' && top.joint_right === 'inset' && top.include_lateral_right)
    ? (top.coupling_distance_mm ?? 0) * S : 0;
  const botCoupL = (bottom.construction === 'full' && bottom.joint_left === 'inset' && bottom.include_lateral_left)
    ? (bottom.coupling_distance_mm ?? 0) * S : 0;
  const botCoupR = (bottom.construction === 'full' && bottom.joint_right === 'inset' && bottom.include_lateral_right)
    ? (bottom.coupling_distance_mm ?? 0) * S : 0;

  // ── Laterala stanga ──────────────────────────────────────────────────────
  if (lateral_left.present) {
    const topOverlay = top.construction === 'full' && top.joint_left === 'overlay';
    const botOverlay = bottom.construction === 'full' && bottom.joint_left === 'overlay';
    // Base height reduction from overlay joints
    let lH = H - (topOverlay ? topT : 0) - (botOverlay ? botT : 0);
    let lYBase = ((botOverlay ? botT : 0) - (topOverlay ? topT : 0)) / 2;
    // Coupling shortens lateral: top coupling moves top edge down, bottom coupling moves bottom edge up
    lH -= topCoupL + botCoupL;
    lYBase += (botCoupL - topCoupL) / 2;
    const sfF = (lateral_left.setback_front_mm ?? 0) * S;
    const sfB = (lateral_left.setback_back_mm ?? 0) * S;
    const lD = D - sfF - sfB;
    const zOffset = (sfB - sfF) / 2;

    boards.push({
      position: [-W / 2 + leftT / 2, lYBase, zOffset],
      size: [leftT, lH, lD],
      color: CC,
      explodeOffset: [-EX, 0, 0],
      outline: true,
    });
  }

  // ── Laterala dreapta ─────────────────────────────────────────────────────
  if (lateral_right.present) {
    const topOverlay = top.construction === 'full' && top.joint_right === 'overlay';
    const botOverlay = bottom.construction === 'full' && bottom.joint_right === 'overlay';
    let lH = H - (topOverlay ? topT : 0) - (botOverlay ? botT : 0);
    let lYBase = ((botOverlay ? botT : 0) - (topOverlay ? topT : 0)) / 2;
    lH -= topCoupR + botCoupR;
    lYBase += (botCoupR - topCoupR) / 2;
    const sfF = (lateral_right.setback_front_mm ?? 0) * S;
    const sfB = (lateral_right.setback_back_mm ?? 0) * S;
    const lD = D - sfF - sfB;
    const zOffset = (sfB - sfF) / 2;

    boards.push({
      position: [W / 2 - rightT / 2, lYBase, zOffset],
      size: [rightT, lH, lD],
      color: CC,
      explodeOffset: [EX, 0, 0],
      outline: true,
    });
  }

  // ── Capac ────────────────────────────────────────────────────────────────
  if (top.construction === 'full') {
    const insetL = top.joint_left === 'inset' && lateral_left.present;
    const insetR = top.joint_right === 'inset' && lateral_right.present;
    const pW = W - (insetL ? leftT : 0) - (insetR ? rightT : 0);
    const xOff = ((insetR ? rightT : 0) - (insetL ? leftT : 0)) / 2;
    // setback_front/back reduce depth and shift on Z; coupling (inset only) moves panel down on Y
    const sfF = (top.setback_front_mm ?? 0) * S;
    const sfB = (top.setback_back_mm ?? 0) * S;
    const pD = D - sfF - sfB;
    const zOff = (sfB - sfF) / 2;
    const coup = (top.joint_left === 'inset' || top.joint_right === 'inset') ? (top.coupling_distance_mm ?? 0) * S : 0;
    boards.push({
      position: [xOff, H / 2 - topT / 2 - coup, zOff],
      size: [pW, topT, pD],
      color: CC,
      explodeOffset: [0, EX, 0],
      outline: true,
    });
  }
  if (top.construction === 'rail_front' || top.construction === 'two_rails') {
    const rW = top.rail_front_width_mm * S;
    const sb = top.rail_front_setback_mm * S;
    const isHoriz = top.rail_front_orientation === 'horizontal';
    // Front face of traverse aligns with front face of laterals = D/2
    const frontFace = D / 2;
    if (isHoriz) {
      boards.push({
        position: [0, H / 2 - T / 2, frontFace - sb - rW / 2],
        size: [iW, T, rW],
        color: CC,
        explodeOffset: [0, EX * 0.6, EX * 0.4],
        outline: true,
      });
    } else {
      boards.push({
        position: [0, H / 2 - rW / 2, frontFace - sb - T / 2],
        size: [iW, rW, T],
        color: CC,
        explodeOffset: [0, EX * 0.6, EX * 0.4],
        outline: true,
      });
    }
  }
  if (top.construction === 'rail_back' || top.construction === 'two_rails') {
    const rW = top.rail_back_width_mm * S;
    const sb = top.rail_back_setback_mm * S;
    const isHoriz = top.rail_back_orientation === 'horizontal';
    // Back face of traverse aligns with back face of laterals = -D/2
    const backFace = -D / 2;
    if (isHoriz) {
      boards.push({
        position: [0, H / 2 - T / 2, backFace + sb + rW / 2],
        size: [iW, T, rW],
        color: CC,
        explodeOffset: [0, EX * 0.6, -EX * 0.4],
        outline: true,
      });
    } else {
      boards.push({
        position: [0, H / 2 - rW / 2, backFace + sb + T / 2],
        size: [iW, rW, T],
        color: CC,
        explodeOffset: [0, EX * 0.6, -EX * 0.4],
        outline: true,
      });
    }
  }

  // ── Fund ─────────────────────────────────────────────────────────────────
  if (bottom.construction === 'full') {
    const insetL = bottom.joint_left === 'inset' && lateral_left.present;
    const insetR = bottom.joint_right === 'inset' && lateral_right.present;
    const pW = W - (insetL ? leftT : 0) - (insetR ? rightT : 0);
    const xOff = ((insetR ? rightT : 0) - (insetL ? leftT : 0)) / 2;
    const sfF = (bottom.setback_front_mm ?? 0) * S;
    const sfB = (bottom.setback_back_mm ?? 0) * S;
    const pD = D - sfF - sfB;
    const zOff = (sfB - sfF) / 2;
    const coup = (bottom.joint_left === 'inset' || bottom.joint_right === 'inset') ? (bottom.coupling_distance_mm ?? 0) * S : 0;
    boards.push({
      position: [xOff, -H / 2 + botT / 2 + coup, zOff],
      size: [pW, botT, pD],
      color: CC,
      explodeOffset: [0, -EX, 0],
      outline: true,
    });
  }
  if (bottom.construction === 'rail_front' || bottom.construction === 'two_rails') {
    const rW = bottom.rail_front_width_mm * S;
    const sb = bottom.rail_front_setback_mm * S;
    const isHoriz = bottom.rail_front_orientation === 'horizontal';
    const frontFace = D / 2;
    if (isHoriz) {
      boards.push({
        position: [0, -H / 2 + T / 2, frontFace - sb - rW / 2],
        size: [iW, T, rW],
        color: CC,
        explodeOffset: [0, -EX * 0.6, EX * 0.4],
        outline: true,
      });
    } else {
      boards.push({
        position: [0, -H / 2 + rW / 2, frontFace - sb - T / 2],
        size: [iW, rW, T],
        color: CC,
        explodeOffset: [0, -EX * 0.6, EX * 0.4],
        outline: true,
      });
    }
  }
  if (bottom.construction === 'rail_back' || bottom.construction === 'two_rails') {
    const rW = bottom.rail_back_width_mm * S;
    const sb = bottom.rail_back_setback_mm * S;
    const isHoriz = bottom.rail_back_orientation === 'horizontal';
    const backFace = -D / 2;
    if (isHoriz) {
      boards.push({
        position: [0, -H / 2 + T / 2, backFace + sb + rW / 2],
        size: [iW, T, rW],
        color: CC,
        explodeOffset: [0, -EX * 0.6, -EX * 0.4],
        outline: true,
      });
    } else {
      boards.push({
        position: [0, -H / 2 + rW / 2, backFace + sb + T / 2],
        size: [iW, rW, T],
        color: CC,
        explodeOffset: [0, -EX * 0.6, -EX * 0.4],
        outline: true,
      });
    }
  }

  // ── Spate HDF ────────────────────────────────────────────────────────────
  if (has_back) {
    const insetTop    = (config.back_inset_top_mm    ?? 0) * S;
    const insetBottom = (config.back_inset_bottom_mm ?? 0) * S;
    const insetLeft   = (config.back_inset_left_mm   ?? 0) * S;
    const insetRight  = (config.back_inset_right_mm  ?? 0) * S;
    const gap = (config.back_gap_mm ?? 1) * S;
    const setback = (config.back_setback_mm ?? 0) * S;

    // HDF is mounted at the back face of the lateral panels plus any setback.
    const sfBL = (lateral_left.setback_back_mm ?? 0) * S;
    const sfBR = (lateral_right.setback_back_mm ?? 0) * S;
    const avgSfB = (sfBL + sfBR) / 2;
    const hdfZ = -D / 2 + avgSfB + setback + BT / 2;

    const hdfW = W - gap * 2 - insetLeft - insetRight;
    const hdfH = H - gap * 2 - insetTop  - insetBottom;
    const hdfX = (insetLeft - insetRight) / 2;
    const hdfY = (insetBottom - insetTop) / 2;

    if (hdfW > 0 && hdfH > 0) {
      boards.push({
        position: [hdfX, hdfY, hdfZ],
        size: [hdfW, hdfH, BT],
        color: CC,
        explodeOffset: [0, 0, -EX],
        outline: false,
        opacity: 0.45,
      });
    }
  }

  // ── Interior elements ────────────────────────────────────────────────────
  const cavityTop = H / 2 - topT;
  const innerH_mm = config.dims.height_mm
    - (config.top.construction !== 'none' ? config.top.thickness_mm : 0)
    - (config.bottom.construction !== 'none' ? config.bottom.thickness_mm : 0);

  const shelfPositions = calcShelfPositions(config, innerH_mm);
  const shelfMap = new Map<string, ShelfPos>(shelfPositions.map(sp => [sp.el.id, sp]));

  // Pre-calcul pozitii absolute (mm de la fundul corpului) pentru fiecare drawer.
  // drawer_distance_from_below_mm = distanta relativa fata de cel mai apropiat obstacol de jos
  // (fundul corpului pentru primul sertar, vârful sertarului anterior pentru urmatoarele).
  const botT_mmGlobal = bottom.construction !== 'none' ? bottom.thickness_mm : 0;
  const drawerAbsBottom = new Map<string, number>(); // id → mm de la fundul exterior al corpului
  {
    const drawers = config.interior_elements.filter(e => e.type === 'drawer');
    // Grupeaza pe coloana + zona (zone_bottom_mm defineste "podeaua" stivei de sertare)
    const colGroups = new Map<string, typeof drawers>();
    for (const d of drawers) {
      const colKey = d.column_left_mm != null ? `${d.column_left_mm}:${d.column_right_mm}` : '__full__';
      const zoneKey = d.zone_bottom_mm != null ? String(d.zone_bottom_mm) : '__default__';
      const key = `${colKey}__${zoneKey}`;
      if (!colGroups.has(key)) colGroups.set(key, []);
      colGroups.get(key)!.push(d);
    }
    for (const [, colDrawers] of colGroups) {
      // Cursorul porneste de la podeaua zonei (zone_bottom_mm de sus → H - zone_bottom_mm de la fund)
      // Daca zone_bottom_mm nu e setat, fallback la fundul corpului
      const zoneBottomFromTop = colDrawers[0].zone_bottom_mm;
      const floorFromBottom = zoneBottomFromTop != null
        ? config.dims.height_mm - zoneBottomFromTop
        : botT_mmGlobal;
      let cursor_mm = floorFromBottom;
      for (const d of colDrawers) {
        const dist = d.drawer_distance_from_below_mm ?? 10;
        const sideH = d.drawer_side_height_mm ?? 115;
        cursor_mm += dist;
        drawerAbsBottom.set(d.id, cursor_mm);
        cursor_mm += sideH;
      }
    }
  }

  for (const el of config.interior_elements) {
    const elT = el.thickness_mm * S;
    const sfF = (el.setback_front_mm ?? 0) * S;
    const sfB = (el.setback_back_mm ?? 0) * S;
    const elD = D - sfF - sfB;
    const zOff = (sfB - sfF) / 2;

    if (el.type === 'fixed_shelf' || el.type === 'shelf') {
      const sp = shelfMap.get(el.id);
      const yFromTop_mm = sp?.yFromTop ?? 0;
      const y = cavityTop - yFromTop_mm * S - elT / 2;

      // If column bounds are set, render shelf within that column only
      let shelfW = iW;
      let shelfX = 0;
      if (el.column_left_mm != null && el.column_right_mm != null) {
        const colW_mm = el.column_right_mm - el.column_left_mm;
        shelfW = colW_mm * S;
        // column coords are relative to inner-left (0 = left lateral inner face)
        // iW spans from -iW/2 to +iW/2 in 3D
        const colCenter_mm = (el.column_left_mm + el.column_right_mm) / 2;
        shelfX = (-iW / 2 + colCenter_mm * S) as number;
      }

      boards.push({
        position: [shelfX, y, zOff],
        size: [shelfW, elT, elD],
        color: CC,
        explodeOffset: [0, (yFromTop_mm < innerH_mm / 2 ? 1 : -1) * EX * 0.35, 0],
        outline: true,
      });
    }

    if (el.type === 'divider') {
      const x = -iW / 2 + el.position_x * S;

      let divH: number;
      let divY: number;
      if (el.zone_top_mm != null && el.zone_bottom_mm != null) {
        divH = (el.zone_bottom_mm - el.zone_top_mm) * S;
        divY = cavityTop - el.zone_top_mm * S - divH / 2;
      } else {
        divH = iH;
        divY = 0;
      }

      const innerW_mm = config.dims.width_mm
        - (config.lateral_left.present ? config.lateral_left.thickness_mm : 0)
        - (config.lateral_right.present ? config.lateral_right.thickness_mm : 0);
      boards.push({
        position: [x, divY, zOff],
        size: [elT, divH, elD],
        color: CC,
        explodeOffset: [(el.position_x < innerW_mm / 2 ? -1 : 1) * EX * 0.35, 0, 0],
        outline: true,
      });
    }

    if (el.type === 'back_panel') {
      const sp = shelfMap.get(el.id);
      const yFromTop_mm = sp?.yFromTop ?? 0;
      const panelH_mm = sp?.effectiveH ?? innerH_mm;
      const panelH = panelH_mm * S;
      const y = cavityTop - yFromTop_mm * S - panelH / 2;
      const panelZ = -D / 2 + sfB + elT / 2 + 0.002;

      let panelW = iW;
      let panelX = 0;
      if (el.column_left_mm != null && el.column_right_mm != null) {
        const colW_mm = el.column_right_mm - el.column_left_mm;
        panelW = colW_mm * S;
        const colCenter_mm = (el.column_left_mm + el.column_right_mm) / 2;
        panelX = -iW / 2 + colCenter_mm * S;
      }

      boards.push({
        position: [panelX, y, panelZ],
        size: [panelW, panelH, elT],
        color: CC,
        explodeOffset: [0, (yFromTop_mm < innerH_mm / 2 ? 1 : -1) * EX * 0.3, -EX * 0.5],
        outline: true,
        opacity: 0.9,
      });
    }

    if (el.type === 'fixed_face') {
      const faceT = el.thickness_mm * S;
      const mL = (el.face_setback_left_mm   ?? 0) * S;
      const mR = (el.face_setback_right_mm  ?? 0) * S;
      const mT = (el.face_setback_top_mm    ?? 0) * S;
      const mB = (el.face_setback_bottom_mm ?? 0) * S;
      const faceW = W - mL - mR;
      const faceH = H - mT - mB;
      if (faceW > 0 && faceH > 0) {
        const faceX = (mL - mR) / 2;
        const faceY = (mB - mT) / 2;
        const faceZ = D / 2 + faceT / 2 + 0.003;
        boards.push({
          position: [faceX, faceY, faceZ],
          size: [faceW, faceH, faceT],
          color: CC,
          explodeOffset: [0, 0, EX * 0.8],
          outline: true,
          opacity: 0.92,
        });
      }
    }

    if (el.type === 'drawer') {
      const frontType = el.drawer_front_type ?? 'applied';
      const sideH_mm = el.drawer_side_height_mm ?? 115;
      const distBelow_mm = el.drawer_distance_from_below_mm ?? 10;
      const sideH = sideH_mm * S;

      // Coloana (latime)
      let colW = iW;
      let colX = 0;
      if (el.column_left_mm != null && el.column_right_mm != null) {
        const colW_mm = el.column_right_mm - el.column_left_mm;
        colW = colW_mm * S;
        const colCenter_mm = (el.column_left_mm + el.column_right_mm) / 2;
        colX = -iW / 2 + colCenter_mm * S;
      }

      const innerDepthMm = dims.depth_mm
        - config.lateral_left.setback_front_mm
        - config.lateral_left.setback_back_mm;

      // Daca exista separator spate in aceeasi coloana SI aceeasi zona, adancimea efectiva se reduce.
      // Un back_panel din zona de sub o polita NU trebuie sa afecteze sertarele din zona de deasupra.
      const colLeft_mm = el.column_left_mm ?? 0;
      const colRight_mm = el.column_right_mm ?? (iW / S);
      const colCenter_mm = (colLeft_mm + colRight_mm) / 2;
      const topT_mm = top.construction !== 'none' ? top.thickness_mm : 0;
      const drawerZoneBottomInner_vp = el.zone_bottom_mm != null
        ? el.zone_bottom_mm - topT_mm
        : Infinity;
      const backPanel = config.interior_elements.find(bp => {
        if (bp.type !== 'back_panel') return false;
        const bpLeft = bp.column_left_mm ?? 0;
        const bpRight = bp.column_right_mm ?? (iW / S);
        if (!(bpLeft <= colCenter_mm + 0.5 && bpRight >= colCenter_mm - 0.5)) return false;
        const bpTopInner = bp.y_from_inner_top_mm ?? 0;
        return bpTopInner < drawerZoneBottomInner_vp - 0.5;
      });
      const effectiveDepthMm = backPanel
        ? innerDepthMm - backPanel.thickness_mm - (backPanel.setback_back_mm ?? 0)
        : innerDepthMm;

      const railLenMm = calcBlumRailLength(effectiveDepthMm, frontType);
      const PAL_mm = 18;
      const PAL = PAL_mm * S;
      const BLUM_GAP_mm = 12; // gap cerut de Blum intre muchia de jos a lateralei si fund
      const sideLenMm = railLenMm - 10;
      const sideLen = sideLenMm * S;
      const boxOuterW_mm = (colW / S) - 13;
      const boxOuterW = boxOuterW_mm * S;
      const fbW = (boxOuterW_mm - 2 * PAL_mm) * S;
      // Inaltimea fata/spate = sideH - 18mm (fund) - 12mm (gap Blum jos)
      const fbH_mm = sideH_mm - PAL_mm - BLUM_GAP_mm;
      const fbH = fbH_mm * S;

      // Z: applied = fata cutiei la fata interioara a corpului (D/2)
      //    inset   = fata cutiei recesa cu 18mm (grosime front)
      const frontFaceZ = frontType === 'inset' ? D / 2 - PAL : D / 2;
      const boxCenterZ = frontFaceZ - sideLen / 2;

      const exOff: [number, number, number] = [0, -EX * 0.25, EX * 0.4];
      const boxColor = '#c8a96e';

      // Calcul pozitie Y: baza lateralei (Y creste in sus in Three.js)
      // Pozitia absoluta vine din drawerAbsBottom (calculata cumulativ per coloana).
      const absBottom_mm = drawerAbsBottom.get(el.id) ?? distBelow_mm;
      const lateralBottomY = -H / 2 + absBottom_mm * S;
      // Laterala se intinde in sus de la lateralBottomY
      const lateralCenterY = lateralBottomY + sideH / 2;

      // Fundul: de la lateralBottomY + 12mm (gap Blum) → centru fund
      const fundCenterY = lateralBottomY + BLUM_GAP_mm * S + PAL / 2;

      // Fata/spate: de la lateralBottomY + 12 + 18 in sus → centru fata/spate
      const fbCenterY = lateralBottomY + (BLUM_GAP_mm + PAL_mm) * S + fbH / 2;

      // Laterale ×2
      boards.push({ position: [colX - boxOuterW / 2 + PAL / 2, lateralCenterY, boxCenterZ], size: [PAL, sideH, sideLen], color: boxColor, opacity: 0.85, explodeOffset: exOff, outline: true });
      boards.push({ position: [colX + boxOuterW / 2 - PAL / 2, lateralCenterY, boxCenterZ], size: [PAL, sideH, sideLen], color: boxColor, opacity: 0.85, explodeOffset: exOff, outline: true });
      // Fata cutie (la fata corpului)
      boards.push({ position: [colX, fbCenterY, frontFaceZ - PAL / 2], size: [fbW, fbH, PAL], color: boxColor, opacity: 0.85, explodeOffset: exOff, outline: true });
      // Spate cutie
      boards.push({ position: [colX, fbCenterY, frontFaceZ - sideLen + PAL / 2], size: [fbW, fbH, PAL], color: boxColor, opacity: 0.85, explodeOffset: exOff, outline: true });
      // Fund cutie (orizontal, la 12mm de baza lateralei)
      boards.push({ position: [colX, fundCenterY, boxCenterZ], size: [fbW, PAL, sideLen], color: boxColor, opacity: 0.85, explodeOffset: exOff, outline: true });
    }
  }

  // ── Fronturi ─────────────────────────────────────────────────────────────
  // applied: fata exterioara a frontului = fata exterioara a corpului (D/2)
  // inset:   fata frontului la nivelul fetei interioare a lateralelor
  const frontThick = dims.thickness_mm * S * 0.6;
  const appliedFrontZ = D / 2 + 0.003;
  // Fata interioara a lateralelor (setback_front = 0 implicit)
  const lateralFrontFace = D / 2 - Math.max((lateral_left.setback_front_mm ?? 0), (lateral_right.setback_front_mm ?? 0)) * S;
  const insetFrontZ = lateralFrontFace - frontThick / 2;

  // Default (legacy) exterior and interior bounds
  const fa2Raw = config.front_area ?? { offset_top_mm: 0, offset_bottom_mm: 0, offset_left_mm: 0, offset_right_mm: 0 };
  const fixedFaceVP = config.interior_elements?.find(el => el.type === 'fixed_face');
  const fa2 = fixedFaceVP ? (() => {
    const setT = fixedFaceVP.face_setback_top_mm    ?? 0;
    const setB = fixedFaceVP.face_setback_bottom_mm ?? 0;
    const setL = fixedFaceVP.face_setback_left_mm   ?? 0;
    const setR = fixedFaceVP.face_setback_right_mm  ?? 0;
    const oH = dims.height_mm;
    const oW = dims.width_mm;
    let { offset_top_mm: oT, offset_bottom_mm: oB, offset_left_mm: oL, offset_right_mm: oR } = fa2Raw;
    if (setT === 0) oT = Math.max(oT, oH - setB);
    if (setB === 0) oB = Math.max(oB, oH - setT);
    if (setL === 0) oL = Math.max(oL, oW - setR);
    if (setR === 0) oR = Math.max(oR, oW - setL);
    return { offset_top_mm: oT, offset_bottom_mm: oB, offset_left_mm: oL, offset_right_mm: oR };
  })() : fa2Raw;
  const defaultExtLeft   = -W / 2 + fa2.offset_left_mm   * S;
  const defaultExtRight  =  W / 2 - fa2.offset_right_mm  * S;
  const defaultExtBottom = -H / 2 + fa2.offset_bottom_mm * S;
  const defaultExtTop    =  H / 2 - fa2.offset_top_mm    * S;
  const defaultIntLeft   = -W / 2 + leftT;
  const defaultIntRight  =  W / 2 - rightT;
  const defaultIntBottom = -H / 2;
  const defaultIntTop    =  H / 2 - topT;

  for (const zone of config.front_zones) {
    let extL: number, extR: number, extB: number, extT: number;
    let intL: number, intR: number, intB: number, intT: number;

    if (zone.bounds) {
      extL = -W / 2 + zone.bounds.outer_left_mm   * S;
      extR =  W / 2 - zone.bounds.outer_right_mm  * S;
      extB = -H / 2 + zone.bounds.outer_bottom_mm * S;
      extT =  H / 2 - zone.bounds.outer_top_mm    * S;
      intL = -W / 2 + zone.bounds.inner_left_mm   * S;
      intR =  W / 2 - zone.bounds.inner_right_mm  * S;
      intB = -H / 2 + zone.bounds.inner_bottom_mm * S;
      intT =  H / 2 - zone.bounds.inner_top_mm    * S;
    } else {
      extL = defaultExtLeft;   extR = defaultExtRight;
      extB = defaultExtBottom; extT = defaultExtTop;
      intL = defaultIntLeft;   intR = defaultIntRight;
      intB = defaultIntBottom; intT = defaultIntTop;
    }

    const rootLeafGaps: LeafGaps = {
      left:   config.gaps.left_mm   * S,
      right:  config.gaps.right_mm  * S,
      top:    config.gaps.top_mm    * S,
      bottom: config.gaps.bottom_mm * S,
    };

    const rects = collectFrontRects(
      zone,
      extL, extB, extR, extT,
      intL, intB, intR, intT,
      config.gaps,
      S,
      rootLeafGaps,
    );
    for (const r of rects) {
      const isInset = r.type === 'inset';
      const posZ = isInset ? insetFrontZ : appliedFrontZ + frontThick / 2;
      boards.push({
        position: [r.x, r.y, posZ],
        size: [r.w, r.h, frontThick],
        color: FC,
        opacity: frontTextureUrl ? 1 : 0.38,
        explodeOffset: [0, 0, EX * 0.8],
        outline: true,
        textureUrl: frontTextureUrl,
      });
    }
  }

  // Assign texture URLs to boards based on color role
  const boardsWithTextures = boards.map(b => ({
    ...b,
    textureUrl: b.textureUrl ?? (b.color === CC ? corpTextureUrl : b.color === FC ? frontTextureUrl : undefined),
  }));

  return (
    <group>
      {boardsWithTextures.map((b, i) => (
        <group key={i}>
          <Board
            position={b.position}
            size={b.size}
            color={b.color}
            opacity={b.opacity}
            explodeOffset={b.explodeOffset}
            explode={explode}
            textureUrl={b.textureUrl}
          />
          {b.outline !== false && (
            <BoardOutline position={b.position} size={b.size} />
          )}
        </group>
      ))}
    </group>
  );
}

// ─── Camera snap on viewMode change ──────────────────────────────────────────

function CameraSnap({ viewMode, cfg, controlsRef }: {
  viewMode: BodyV2ViewMode;
  cfg: BodyV2Config;
  controlsRef: React.RefObject<OrbitControlsImpl>;
}) {
  const { camera } = useThree();
  const S = sceneScale(cfg);
  const W = cfg.dims.width_mm * S;
  const H = cfg.dims.height_mm * S;
  const D = cfg.dims.depth_mm * S;
  const maxDim = Math.max(W, H, D);
  const dist = maxDim * 2.8;

  const presets: Record<BodyV2ViewMode, [number, number, number]> = {
    perspective: [W * 1.2,  H * 0.6,  dist],
    front:       [0,        0,         dist],
    back:        [0,        0,        -dist],
    left:        [-dist,    0,         0],
    right:       [dist,     0,         0],
    top:         [0,        dist,      0.001],
    bottom:      [0,       -dist,      0.001],
    explode:     [W * 1.4,  H * 0.8,  dist * 1.2],
  };

  // Animate camera toward preset when viewMode changes
  const animRef = useRef<{ from: THREE.Vector3; to: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    const [x, y, z] = presets[viewMode];
    animRef.current = {
      from: camera.position.clone(),
      to: new THREE.Vector3(x, y, z),
      t: 0,
    };
  }, [viewMode]);

  useFrame((_, delta) => {
    const anim = animRef.current;
    if (!anim) return;
    anim.t = Math.min(anim.t + delta * 3, 1);
    const ease = 1 - Math.pow(1 - anim.t, 3);
    camera.position.lerpVectors(anim.from, anim.to, ease);
    camera.lookAt(0, 0, 0);
    controlsRef.current?.update();
    if (anim.t >= 1) animRef.current = null;
  });

  return null;
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function BodyV2Viewport({ config, viewMode = 'perspective', explode, corpColor, frontColor, corpTextureUrl, frontTextureUrl }: Props) {
  const S = sceneScale(config);
  const maxDim = Math.max(config.dims.width_mm, config.dims.height_mm, config.dims.depth_mm) * S;
  const controlsRef = useRef<OrbitControlsImpl>(null);

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 to-slate-200 rounded-xl overflow-hidden">
      <Canvas shadows gl={{ antialias: true }}>
        <PerspectiveCamera makeDefault fov={40} near={0.001} far={100} position={[0, 0, maxDim * 3]} />
        <CameraSnap viewMode={viewMode} cfg={config} controlsRef={controlsRef} />

        <ambientLight intensity={0.7} />
        <directionalLight position={[2, 3, 2]} intensity={0.9} castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[-1.5, 1, -1]} intensity={0.3} />

        <OrbitControls
          ref={controlsRef}
          enablePan
          minDistance={maxDim * 0.3}
          maxDistance={maxDim * 8}
        />

        <CabinetScene config={config} explode={explode || viewMode === 'explode'} corpColor={corpColor} frontColor={frontColor} corpTextureUrl={corpTextureUrl} frontTextureUrl={frontTextureUrl} />

        <gridHelper
          args={[maxDim * 6, 20, '#94a3b8', '#e2e8f0']}
          position={[0, -config.dims.height_mm * S * 0.5 - 0.01, 0]}
        />
      </Canvas>
    </div>
  );
}
