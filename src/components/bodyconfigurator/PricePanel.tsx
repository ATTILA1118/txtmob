import { useEffect, useState, useMemo } from 'react';
import { X, Save, CheckCircle, DollarSign, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BodyV2Config, Material } from '../../lib/types';
import { calcBodyMetrics } from '../../lib/bodyV2Calculator';
import {
  calcPriceBreakdown,
  EdgebandPrices,
  LaborSettings,
  ManualInputs,
  CorpPriceBreakdown,
  edgebandCategory,
} from '../../lib/priceCalculator';

const DEFAULT_EDGEBAND: EdgebandPrices = { corp_uni: 0, corp_decor: 0, front_uni: 0, front_decor: 0 };
const DEFAULT_LABOR: LaborSettings = {
  corp_labor_debitare_ml: 0, corp_labor_cantuire_ml: 0,
  corp_labor_cnc_gaura: 0,  corp_labor_asamblare: 0, corp_labor_altele: 0, corp_adaos_percent: 0,
  front_labor_debitare_ml: 0, front_labor_cantuire_ml: 0,
  front_labor_cnc_gaura: 0, front_labor_altele: 0, front_adaos_percent: 0,
  vat_percent: 21,
};
const DEFAULT_MANUAL: ManualInputs = { corp_cnc_holes: 0, corp_asamblare: 0, corp_altele: 0, front_cnc_holes: 0, front_altele: 0 };

function fmt(v: number) { return v.toFixed(2) + ' RON'; }

function Row({ label, value, bold, indent, dim }: {
  label: string; value: number; bold?: boolean; indent?: boolean; dim?: boolean;
}) {
  return (
    <div className={`flex justify-between items-baseline py-0.5 ${indent ? 'pl-3' : ''}`}>
      <span className={`text-xs ${bold ? 'font-bold text-stone-900' : dim ? 'text-stone-300' : 'text-stone-500'}`}>{label}</span>
      <span className={`text-xs tabular-nums ml-2 ${bold ? 'font-bold text-stone-900' : dim ? 'text-stone-300' : 'text-stone-700'}`}>{fmt(value)}</span>
    </div>
  );
}

function ManualInput({ label, unit, hint, value, onChange }: {
  label: string; unit: string; hint?: string; value: number; onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-stone-500 mb-1">
        {label}{hint && <span className="ml-1 font-normal text-stone-400">({hint})</span>}
      </label>
      <div className="relative">
        <input
          type="number" min={0} step="1"
          value={value || ''}
          onChange={e => onChange(parseFloat(e.target.value) || 0)}
          className="w-full border border-stone-200 rounded-lg px-3 py-1.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 pr-10"
        />
        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-stone-400">{unit}</span>
      </div>
    </div>
  );
}

interface PricePanelProps {
  bodyId: string | null;
  bodyConfig: BodyV2Config;
  /** Saved values from the parent's form state (already loaded from DB). */
  savedCorpMatId: string | null;
  savedHdfMatId: string | null;
  savedManual: ManualInputs | null;
  savedBasePrice: number;
  onClose: () => void;
  onPriceSaved: (basePrice: number, corpMatId: string | null, hdfMatId: string | null, manual: ManualInputs) => void;
}

export default function PricePanel({
  bodyId,
  bodyConfig,
  savedCorpMatId,
  savedHdfMatId,
  savedManual,
  savedBasePrice,
  onClose,
  onPriceSaved,
}: PricePanelProps) {
  const [corpMaterials, setCorpMaterials] = useState<Material[]>([]);
  const [hdfMaterials,  setHdfMaterials]  = useState<Material[]>([]);
  const [selectedCorpMatId, setSelectedCorpMatId] = useState(savedCorpMatId ?? '');
  const [selectedHdfMatId,  setSelectedHdfMatId]  = useState(savedHdfMatId  ?? '');
  const [labor,    setLabor]    = useState<LaborSettings>(DEFAULT_LABOR);
  const [edgeband, setEdgeband] = useState<EdgebandPrices>(DEFAULT_EDGEBAND);
  const [manual,   setManual]   = useState<ManualInputs>(savedManual ?? DEFAULT_MANUAL);
  const [hardwareTotal, setHardwareTotal] = useState(0);
  const [saving,    setSaving]    = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Re-initialize editable fields whenever the active body changes
  useEffect(() => {
    setSelectedCorpMatId(savedCorpMatId ?? '');
    setSelectedHdfMatId(savedHdfMatId   ?? '');
    setManual(savedManual ?? DEFAULT_MANUAL);
    setJustSaved(false);
  }, [bodyId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load global settings (materials catalog + labor + edgeband) once
  useEffect(() => {
    Promise.all([
      supabase.from('materials').select('*').order('name'),
      supabase.from('price_calculator_settings').select('*'),
      supabase.from('edgeband_prices').select('*'),
    ]).then(([mats, cs, eb]) => {
      if (mats.data) {
        setCorpMaterials(mats.data.filter((m: Material) => m.type === 'corp' || m.type === 'both'));
        setHdfMaterials(mats.data.filter((m: Material) => m.type === 'hdf'));
      }
      if (cs.data) {
        const map: Record<string, number> = {};
        for (const r of cs.data) map[r.key] = Number(r.value);
        setLabor(prev => ({ ...prev, ...map } as LaborSettings));
      }
      if (eb.data) {
        const map: Partial<EdgebandPrices> = {};
        for (const r of eb.data) (map as Record<string, number>)[r.id] = Number(r.price_per_ml);
        setEdgeband({ ...DEFAULT_EDGEBAND, ...map });
      }
    });
  }, []);

  // Load hardware total from DB whenever bodyId changes
  useEffect(() => {
    if (!bodyId) { setHardwareTotal(0); return; }
    supabase
      .from('body_config_v2_hardware')
      .select('quantity, hardware_item:hardware_items(price)')
      .eq('body_config_id', bodyId)
      .then(({ data }) => {
        if (!data) return;
        const total = data.reduce((sum, r) => {
          const hw = r.hardware_item as { price: number } | null;
          return sum + (hw ? Number(hw.price) * r.quantity : 0);
        }, 0);
        setHardwareTotal(Math.round(total * 100) / 100);
      });
  }, [bodyId]);

  const corpMat = corpMaterials.find(m => m.id === selectedCorpMatId) ?? null;
  const hdfMat  = hdfMaterials.find(m => m.id === selectedHdfMatId)  ?? null;
  const metrics = useMemo(() => calcBodyMetrics(bodyConfig), [bodyConfig]);
  const breakdown = useMemo(() => {
    if (!corpMat) return null;
    return calcPriceBreakdown(metrics, corpMat, hdfMat, null, edgeband, labor, manual, hardwareTotal);
  }, [metrics, corpMat, hdfMat, edgeband, labor, manual, hardwareTotal]);

  const bd = breakdown?.corp;
  const corpEdgebandKey = edgebandCategory(corpMat, 'corp');

  async function save() {
    if (!bodyId || !bd) return;
    setSaving(true);
    await supabase.from('body_configs_v2').update({
      base_price:            bd.total,
      calc_corp_material_id: selectedCorpMatId || null,
      calc_hdf_material_id:  selectedHdfMatId  || null,
      calc_manual_inputs:    manual,
      calc_price_breakdown:  bd,
    }).eq('id', bodyId);
    onPriceSaved(bd.total, selectedCorpMatId || null, selectedHdfMatId || null, manual);
    setSaving(false);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 3000);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200 bg-stone-50 shrink-0">
        <div className="flex items-center gap-2">
          <DollarSign size={15} className="text-amber-600" />
          <span className="text-sm font-bold text-stone-800">Preț corp</span>
          {savedBasePrice > 0 && (
            <span className="text-[11px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">
              {savedBasePrice.toFixed(2)} RON net
            </span>
          )}
        </div>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-700 transition-colors">
          <X size={16} />
        </button>
      </div>

      {!bodyId ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div>
            <DollarSign size={28} className="mx-auto mb-2 text-stone-300" />
            <p className="text-sm text-stone-400">Salvează corpul mai întâi pentru a configura prețul.</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">

            {/* Material selectors */}
            <div className="space-y-3">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Materiale corp</p>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  PAL Corp <span className="text-red-400">*</span>
                </label>
                <select
                  value={selectedCorpMatId}
                  onChange={e => setSelectedCorpMatId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 bg-white"
                >
                  <option value="">— Selectează material —</option>
                  {corpMaterials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} · {m.price_per_m2} RON/m²</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">HDF Spate</label>
                <select
                  value={selectedHdfMatId}
                  onChange={e => setSelectedHdfMatId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 bg-white"
                >
                  <option value="">— Fără HDF —</option>
                  {hdfMaterials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} · {m.price_per_m2} RON/m²</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Auto metrics */}
            <div className="bg-stone-50 rounded-xl p-3">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2">Metrici auto (din configurator)</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-500">PAL corp</span>
                  <span className="font-semibold text-stone-700">{metrics.corp_area_m2.toFixed(3)} m²</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500">HDF spate</span>
                  <span className="font-semibold text-stone-700">{metrics.hdf_area_m2.toFixed(3)} m²</span>
                </div>
                <div className="flex justify-between col-span-2">
                  <span className="text-stone-500">
                    Cant corp <span className="text-stone-400">({corpEdgebandKey.includes('decor') ? 'Decor' : 'UNI'})</span>
                  </span>
                  <span className="font-semibold text-stone-700">{metrics.corp_edgeband_ml.toFixed(2)} ml</span>
                </div>
                <div className="flex justify-between col-span-2">
                  <span className="text-stone-500">Total feronerie</span>
                  <span className="font-semibold text-amber-600">{hardwareTotal.toFixed(2)} RON</span>
                </div>
              </div>
            </div>

            {/* Manual inputs */}
            <div className="space-y-3">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">Valori manuale (specifice acestui corp)</p>
              <div className="grid grid-cols-2 gap-3">
                <ManualInput label="Găuri CNC corp" unit="buc" value={manual.corp_cnc_holes}
                  onChange={v => setManual(p => ({ ...p, corp_cnc_holes: v }))} />
                <ManualInput label="Găuri CNC front" unit="buc" value={manual.front_cnc_holes}
                  onChange={v => setManual(p => ({ ...p, front_cnc_holes: v }))} />
                <ManualInput label="Asamblare" unit="RON" hint="0 = implicit" value={manual.corp_asamblare}
                  onChange={v => setManual(p => ({ ...p, corp_asamblare: v }))} />
                <ManualInput label="Alte manopere" unit="RON" hint="0 = implicit" value={manual.corp_altele}
                  onChange={v => setManual(p => ({ ...p, corp_altele: v }))} />
              </div>
            </div>

            {/* Breakdown */}
            {!corpMat ? (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 flex gap-2 text-xs text-amber-700">
                <Info size={13} className="shrink-0 mt-0.5" />
                <span>Selectează materialul PAL corp pentru a calcula prețul.</span>
              </div>
            ) : bd ? (
              <div className="bg-stone-50 rounded-xl p-4">
                <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2">Defalcare preț corp</p>
                <Row label="PAL corp" value={bd.mat_pal_corp} indent />
                <Row label="HDF spate" value={bd.mat_hdf} indent />
                <Row label={`Cant (${corpEdgebandKey.includes('decor') ? 'Decor' : 'UNI'})`} value={bd.mat_cant_corp} indent />
                <Row label="Feronerie" value={bd.hardware_total} indent />
                <Row label="Total materiale + feronerie" value={bd.total_materials} bold />
                <div className="my-1 border-t border-stone-100" />
                <Row label={`Debitare (${(metrics.corp_edgeband_ml * 1.5).toFixed(1)} ml)`} value={bd.labor_debitare} indent />
                <Row label={`Cantuire (${metrics.corp_edgeband_ml.toFixed(1)} ml)`} value={bd.labor_cantuire} indent />
                <Row label={`Găurire CNC (${manual.corp_cnc_holes} găuri)`} value={bd.labor_cnc} indent dim={manual.corp_cnc_holes === 0} />
                <Row label="Asamblare" value={bd.labor_asamblare} indent />
                <Row label="Alte manopere" value={bd.labor_altele} indent />
                <Row label={`Adaos ${labor.corp_adaos_percent}% (pe mat. + feronerie)`} value={bd.adaos} indent />
                <div className="mt-2 pt-2 border-t-2 border-stone-300">
                  <Row label="TOTAL CORP NET" value={bd.total} bold />
                </div>
                <div className="mt-1">
                  <Row
                    label={`Cu TVA ${labor.vat_percent}%`}
                    value={Math.round(bd.total * (1 + labor.vat_percent / 100) * 100) / 100}
                    bold
                  />
                </div>
              </div>
            ) : null}

            {corpMat && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 flex gap-2 text-xs text-blue-700">
                <Info size={13} className="shrink-0 mt-0.5" />
                <span>Prețul frontului se adaugă dinamic în magazin, în funcție de materialul ales de client.</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-stone-200 shrink-0 space-y-2">
            {savedBasePrice > 0 && !justSaved && (
              <p className="text-[11px] text-stone-400 text-center">
                Preț salvat: <strong className="text-stone-600">{savedBasePrice.toFixed(2)} RON</strong> net
              </p>
            )}
            <button
              onClick={save}
              disabled={saving || !corpMat || !bd}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                justSaved
                  ? 'bg-green-600 text-white'
                  : saving || !corpMat || !bd
                    ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    : 'bg-stone-800 hover:bg-stone-700 text-white'
              }`}
            >
              {justSaved
                ? <><CheckCircle size={15} /> Preț salvat ({bd ? fmt(bd.total) : ''})</>
                : saving
                  ? <><Save size={15} className="animate-pulse" /> Se salvează...</>
                  : <><Save size={15} /> Salvează prețul {bd ? `(${fmt(bd.total)} net)` : ''}</>
              }
            </button>
          </div>
        </>
      )}
    </div>
  );
}
