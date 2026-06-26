import { BodyConfig, CalculatedPiece } from './types';

export function calculatePieces(cfg: BodyConfig): CalculatedPiece[] {
  const {
    width_mm: W,
    height_mm: H,
    depth_mm: D,
    material_thickness_mm: T,
    strip_width_mm: SW,
    bottom_placement,
    top_type,
    has_back,
    back_material,
    back_pal_height_mm,
    shelf_count,
    drawer_count,
    front_strip_width_mm,
    back_strip_width_mm,
  } = cfg;

  const pieces: CalculatedPiece[] = [];

  // ─── LATERALE ──────────────────────────────────────────────────────────────
  // Height of lateral depends on bottom_placement
  // exterior: lateral H = total H - T (fund is below lateral)
  // interior: lateral H = total H (fund & capac are between laterals)
  const lateralH = bottom_placement === 'exterior' ? H - T : H;
  const lateralW = D; // adancime = latimea piesei (directia de taiere)

  pieces.push({
    label: 'Laterala',
    piece_type: 'laterala_s',
    width_mm: lateralW,
    height_mm: lateralH,
    qty: 2,
    material: 'PAL',
  });

  // ─── FUND ──────────────────────────────────────────────────────────────────
  // exterior: fund W = total W, fund l = D
  // interior: fund W = W - 2*T, fund l = D
  const fundW = bottom_placement === 'exterior' ? W : W - 2 * T;
  const fundD = D;

  pieces.push({
    label: 'Fund',
    piece_type: 'fund',
    width_mm: fundW,
    height_mm: fundD,
    qty: 1,
    material: 'PAL',
  });

  // ─── TOP / CAPAC / FASII ───────────────────────────────────────────────────
  // Inner width (between laterals) - used for strips and interior panels
  const innerW = W - 2 * T;

  if (top_type === 'capac') {
    // Capac plin - same size as fund (interior placement)
    pieces.push({
      label: 'Capac',
      piece_type: 'capac',
      width_mm: innerW,
      height_mm: D,
      qty: 1,
      material: 'PAL',
    });
  } else if (top_type === 'fasii') {
    // 2 fasii orizontale (standard)
    pieces.push({
      label: 'Fasie legatura orizontala',
      piece_type: 'legatura_o',
      width_mm: innerW,
      height_mm: SW,
      qty: 2,
      material: 'PAL',
      note: 'Fata + spate',
    });
  } else if (top_type === 'fasii_v') {
    // corp chiuveta: fasii verticale (se monteaza pe lateral, nu sus)
    // fasie verticala fata: H = lateralH, l = front_strip_width_mm
    // fasie verticala spate: H = lateralH, l = back_strip_width_mm
    pieces.push({
      label: 'Fasie verticala fata',
      piece_type: 'legatura_v',
      width_mm: front_strip_width_mm,
      height_mm: lateralH,
      qty: 1,
      material: 'PAL',
      note: 'Sus-fata corp chiuveta',
    });
    pieces.push({
      label: 'Fasie verticala spate',
      piece_type: 'legatura_v',
      width_mm: back_strip_width_mm,
      height_mm: lateralH,
      qty: 1,
      material: 'PAL',
      note: 'Sus-spate corp chiuveta',
    });
  }

  // ─── SPATE ─────────────────────────────────────────────────────────────────
  if (has_back && back_material === 'hdf') {
    // HDF plantat pe exterior - nu modifica adancimea lateralei
    // H spate = H corp (de la fund la capac/fasii)
    // W spate = innerW (intre laterale)
    const spateH = bottom_placement === 'exterior'
      ? H - T  // de la fund (exclus) pana sus
      : H;     // toata inaltimea (superior)

    pieces.push({
      label: 'Spate HDF',
      piece_type: 'spate',
      width_mm: innerW,
      height_mm: spateH,
      qty: 1,
      material: 'HDF',
      note: 'Plantat pe exterior cu cuie',
    });
  } else if (has_back && back_material === 'pal') {
    // Spate partial PAL (ex: corp cuptor)
    // back_pal_height_mm = inaltimea portiunii de spate PAL
    const spatePalH = back_pal_height_mm > 0 ? back_pal_height_mm : 200;
    pieces.push({
      label: 'Spate PAL (partial)',
      piece_type: 'spate',
      width_mm: innerW,
      height_mm: spatePalH,
      qty: 1,
      material: 'PAL',
      note: 'Spate partial corp cuptor',
    });
  }
  // back_material === 'none': no back piece

  // ─── POLITE ────────────────────────────────────────────────────────────────
  if (shelf_count > 0) {
    // Polita reglabila: W = innerW - 2mm joc total (1mm pe parte), D = adancime - 20mm (spatiu maner)
    pieces.push({
      label: 'Polita reglabila',
      piece_type: 'polita',
      width_mm: innerW - 2,
      height_mm: D - 20,
      qty: shelf_count,
      material: 'PAL',
      note: 'Joc 1mm/parte, retras 20mm fata',
    });
  }

  // ─── SERTARE ───────────────────────────────────────────────────────────────
  if (drawer_count > 0) {
    // Corp sertar (cutie): W = innerW - joc glisiere (aprox 25mm total), H standard 120mm
    // Adancime corp sertar = D - 50mm (spatiu fata + spate)
    pieces.push({
      label: 'Corp sertar (cutie)',
      piece_type: 'sertar_corp',
      width_mm: innerW - 25,
      height_mm: D - 50,
      qty: drawer_count * 2,
      material: 'PAL',
      note: 'Laterale sertar (2 buc/sertar)',
    });
    pieces.push({
      label: 'Fund sertar',
      piece_type: 'sertar_corp',
      width_mm: innerW - 25,
      height_mm: D - 50,
      qty: drawer_count,
      material: 'HDF',
      note: 'Fund HDF sertar',
    });
    pieces.push({
      label: 'Fata/spate sertar',
      piece_type: 'sertar_corp',
      width_mm: innerW - 25 - 2 * T,
      height_mm: 120,
      qty: drawer_count * 2,
      material: 'PAL',
      note: 'Fata + spate interior sertar',
    });
  }

  return pieces;
}

export function calcMaterialSummary(pieces: CalculatedPiece[]): { pal_m2: number; hdf_m2: number } {
  let pal_m2 = 0;
  let hdf_m2 = 0;
  for (const p of pieces) {
    const area = (p.width_mm * p.height_mm * p.qty) / 1_000_000;
    if (p.material === 'PAL') pal_m2 += area;
    else hdf_m2 += area;
  }
  return {
    pal_m2: Math.round(pal_m2 * 1000) / 1000,
    hdf_m2: Math.round(hdf_m2 * 1000) / 1000,
  };
}
