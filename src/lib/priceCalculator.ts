import { Material } from './types';
import { BodyMetrics } from './bodyV2Calculator';

export interface EdgebandPrices {
  corp_uni: number;    // RON/ml
  corp_decor: number;
  front_uni: number;
  front_decor: number;
}

export interface LaborSettings {
  corp_labor_debitare_ml: number;   // RON per ml cant corp
  corp_labor_cantuire_ml: number;   // RON per ml cant corp
  corp_labor_cnc_gaura: number;     // RON per hole
  corp_labor_asamblare: number;     // RON fixed (manual)
  corp_labor_altele: number;        // RON fixed (manual)
  corp_adaos_percent: number;       // % markup on corp materials

  front_labor_debitare_ml: number;  // RON per ml cant front
  front_labor_cantuire_ml: number;  // RON per ml cant front
  front_labor_cnc_gaura: number;    // RON per hole
  front_labor_altele: number;       // RON fixed (manual)
  front_adaos_percent: number;      // % markup on front materials

  vat_percent: number;              // TVA %
}

export interface ManualInputs {
  corp_cnc_holes: number;
  corp_asamblare: number;
  corp_altele: number;
  front_cnc_holes: number;
  front_altele: number;
}

export interface CorpPriceBreakdown {
  mat_pal_corp: number;
  mat_hdf: number;
  mat_cant_corp: number;
  labor_debitare: number;
  labor_cantuire: number;
  labor_cnc: number;
  labor_asamblare: number;
  labor_altele: number;
  total_materials: number;
  adaos: number;
  hardware_total: number;
  total: number;
}

export interface FrontPriceBreakdown {
  mat_pal_front: number;
  mat_cant_front: number;
  labor_debitare: number;
  labor_cantuire: number;
  labor_cnc: number;
  labor_altele: number;
  total_materials: number;
  adaos: number;
  total: number;
}

export interface PriceBreakdown {
  corp: CorpPriceBreakdown;
  front: FrontPriceBreakdown;
  grand_total: number;         // net (fara TVA)
  vat_percent: number;
  vat_amount: number;
  grand_total_with_vat: number;
}

// Determines edgeband category for a material
export function edgebandCategory(
  material: Material | null,
  zone: 'corp' | 'front',
): 'corp_uni' | 'corp_decor' | 'front_uni' | 'front_decor' {
  const isDecor = material?.has_grain ?? false;
  if (zone === 'corp') return isDecor ? 'corp_decor' : 'corp_uni';
  return isDecor ? 'front_decor' : 'front_uni';
}

export function calcPriceBreakdown(
  metrics: BodyMetrics,
  corpMaterial: Material | null,
  hdfMaterial: Material | null,
  frontMaterial: Material | null,
  edgebandPrices: EdgebandPrices,
  labor: LaborSettings,
  manual: ManualInputs,
  hardwareTotal: number,
): PriceBreakdown {
  const r = (v: number) => Math.round(v * 100) / 100;

  // ── Corp ────────────────────────────────────────────────────────────────────
  const corpEdgebandKey = edgebandCategory(corpMaterial, 'corp');
  const corpEdgePrice = edgebandPrices[corpEdgebandKey];

  const mat_pal_corp  = r((corpMaterial?.price_per_m2 ?? 0) * metrics.corp_area_m2);
  const mat_hdf       = r((hdfMaterial?.price_per_m2  ?? 0) * metrics.hdf_area_m2);
  const mat_cant_corp = r(corpEdgePrice * metrics.corp_edgeband_ml);

  // Hardware is part of materials so adaos applies to it too
  const total_materials_corp = r(mat_pal_corp + mat_hdf + mat_cant_corp + hardwareTotal);

  // Debitare = cant ml × 1.5, cantuire = cant ml
  const labor_debitare_corp = r(labor.corp_labor_debitare_ml * metrics.corp_edgeband_ml * 1.5);
  const labor_cantuire_corp = r(labor.corp_labor_cantuire_ml * metrics.corp_edgeband_ml);
  const labor_cnc_corp      = r(labor.corp_labor_cnc_gaura   * manual.corp_cnc_holes);
  const labor_asamblare     = r(manual.corp_asamblare > 0
    ? manual.corp_asamblare
    : labor.corp_labor_asamblare);
  const labor_altele_corp   = r(manual.corp_altele   > 0
    ? manual.corp_altele
    : labor.corp_labor_altele);

  const adaos_corp    = r(total_materials_corp * labor.corp_adaos_percent / 100);
  const corp_total    = r(total_materials_corp + labor_debitare_corp + labor_cantuire_corp +
                          labor_cnc_corp + labor_asamblare + labor_altele_corp +
                          adaos_corp);

  // ── Front ───────────────────────────────────────────────────────────────────
  const frontEdgebandKey = edgebandCategory(frontMaterial, 'front');
  const frontEdgePrice   = edgebandPrices[frontEdgebandKey];

  const mat_pal_front  = r((frontMaterial?.price_per_m2 ?? 0) * metrics.front_area_m2);
  const mat_cant_front = r(frontEdgePrice * metrics.front_edgeband_ml);
  const total_materials_front = r(mat_pal_front + mat_cant_front);

  const labor_debitare_front = r(labor.front_labor_debitare_ml * metrics.front_edgeband_ml * 1.5);
  const labor_cantuire_front = r(labor.front_labor_cantuire_ml * metrics.front_edgeband_ml);
  const labor_cnc_front      = r(labor.front_labor_cnc_gaura   * manual.front_cnc_holes);
  const labor_altele_front   = r(manual.front_altele   > 0
    ? manual.front_altele
    : labor.front_labor_altele);

  const adaos_front = r(total_materials_front * labor.front_adaos_percent / 100);
  const front_total = r(total_materials_front + labor_debitare_front + labor_cantuire_front +
                        labor_cnc_front + labor_altele_front + adaos_front);

  const grandTotal = r(corp_total + front_total);
  const vatPercent = labor.vat_percent ?? 21;
  const vatAmount  = r(grandTotal * vatPercent / 100);

  return {
    corp: {
      mat_pal_corp,
      mat_hdf,
      mat_cant_corp,
      labor_debitare: labor_debitare_corp,
      labor_cantuire: labor_cantuire_corp,
      labor_cnc:      labor_cnc_corp,
      labor_asamblare,
      labor_altele:   labor_altele_corp,
      total_materials: total_materials_corp,
      adaos:          adaos_corp,
      hardware_total: r(hardwareTotal),
      total:          corp_total,
    },
    front: {
      mat_pal_front,
      mat_cant_front,
      labor_debitare: labor_debitare_front,
      labor_cantuire: labor_cantuire_front,
      labor_cnc:      labor_cnc_front,
      labor_altele:   labor_altele_front,
      total_materials: total_materials_front,
      adaos:           adaos_front,
      total:           front_total,
    },
    grand_total:          grandTotal,
    vat_percent:          vatPercent,
    vat_amount:           vatAmount,
    grand_total_with_vat: r(grandTotal + vatAmount),
  };
}
