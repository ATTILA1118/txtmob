import { useEffect, useState } from 'react';
import { Save, CheckCircle, Info, ChevronDown, ChevronRight, RefreshCw, AlertTriangle, Zap } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Material, ShopCabinet } from '../../lib/types';
import { calcBodyMetrics } from '../../lib/bodyV2Calculator';
import { calcPriceBreakdown, EdgebandPrices, LaborSettings, ManualInputs } from '../../lib/priceCalculator';

// ─── Types ────────────────────────────────────────────────────────────────────

const DEFAULT_EDGEBAND: EdgebandPrices = { corp_uni: 0, corp_decor: 0, front_uni: 0, front_decor: 0 };
const DEFAULT_LABOR: LaborSettings = {
  corp_labor_debitare_ml: 0, corp_labor_cantuire_ml: 0,
  corp_labor_cnc_gaura: 0,   corp_labor_asamblare: 0,
  corp_labor_altele: 0,      corp_adaos_percent: 0,
  front_labor_debitare_ml: 0, front_labor_cantuire_ml: 0,
  front_labor_cnc_gaura: 0,  front_labor_altele: 0,
  front_adaos_percent: 0,
  vat_percent: 21,
};
const DEFAULT_MANUAL: ManualInputs = {
  corp_cnc_holes: 0, corp_asamblare: 0, corp_altele: 0, front_cnc_holes: 0, front_altele: 0,
};

// ─── Small reusable components ────────────────────────────────────────────────

function NumInput({ label, value, onChange, unit = 'RON', hint }: {
  label: string; value: number; onChange: (v: number) => void; unit?: string; hint?: string;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-stone-500 mb-1">
        {label}
        {hint && <span className="ml-1 font-normal text-stone-400 text-xs">{hint}</span>}
      </label>
      <div className="relative">
        <input
          type="number" min={0} step="0.01"
          value={value || ''}
          onChange={e => onChange(parseFloat(e.target.value) || 0)}
          className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 pr-14"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400">{unit}</span>
      </div>
    </div>
  );
}

function Section({ title, open, onToggle, children }: {
  title: string; open: boolean; onToggle: () => void; children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-stone-50 transition-colors"
        onClick={onToggle}
      >
        <span className="text-sm font-bold text-stone-700 uppercase tracking-wider">{title}</span>
        {open ? <ChevronDown size={15} className="text-stone-400" /> : <ChevronRight size={15} className="text-stone-400" />}
      </button>
      {open && <div className="px-6 pb-5 grid grid-cols-2 gap-3">{children}</div>}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function PriceCalculatorAdminPage() {
  const [edgeband,  setEdgeband]  = useState<EdgebandPrices>(DEFAULT_EDGEBAND);
  const [labor,     setLabor]     = useState<LaborSettings>(DEFAULT_LABOR);
  const [saving,    setSaving]    = useState(false);
  const [recalcCount, setRecalcCount] = useState<number | null>(null);
  const [savedDone,   setSavedDone]   = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({
    corp: true, front: true, cant: false, vat: true,
  });

  const [cabinets,      setCabinets]      = useState<ShopCabinet[]>([]);
  const [corpMaterials, setCorpMaterials] = useState<Material[]>([]);
  const [hdfMaterials,  setHdfMaterials]  = useState<Material[]>([]);

  // Bulk migration state
  const [bulkCorpMatId, setBulkCorpMatId] = useState('');
  const [bulkHdfMatId,  setBulkHdfMatId]  = useState('');
  const [bulkRunning,   setBulkRunning]   = useState(false);
  const [bulkDone,      setBulkDone]      = useState<number | null>(null);

  const toggle = (k: string) => setOpen(p => ({ ...p, [k]: !p[k] }));

  const priceable    = cabinets.filter(c => c.calc_corp_material_id);
  const unconfigured = cabinets.filter(c => !c.calc_corp_material_id);

  useEffect(() => {
    Promise.all([
      supabase.from('edgeband_prices').select('*'),
      supabase.from('price_calculator_settings').select('*'),
      supabase.from('materials').select('*').order('name'),
      supabase.from('body_configs_v2').select('*').order('name'),
    ]).then(([eb, cs, mats, cabs]) => {
      if (eb.data) {
        const map: Partial<EdgebandPrices> = {};
        for (const r of eb.data) (map as Record<string, number>)[r.id] = Number(r.price_per_ml);
        setEdgeband({ ...DEFAULT_EDGEBAND, ...map });
      }
      if (cs.data) {
        const map: Record<string, number> = {};
        for (const r of cs.data) map[r.key] = Number(r.value);
        setLabor(prev => ({ ...prev, ...map } as LaborSettings));
      }
      if (mats.data) {
        setCorpMaterials(mats.data.filter((m: Material) => m.type === 'corp' || m.type === 'both'));
        setHdfMaterials(mats.data.filter((m: Material) => m.type === 'hdf'));
      }
      if (cabs.data) setCabinets(cabs.data as ShopCabinet[]);
    });
  }, []);

  async function saveSettings() {
    setSaving(true);
    setSavedDone(false);
    setRecalcCount(null);
    const now = new Date().toISOString();

    // 1. Persist global settings
    await Promise.all([
      ...Object.entries(edgeband).map(([id, price_per_ml]) =>
        supabase.from('edgeband_prices').update({ price_per_ml, updated_at: now }).eq('id', id)
      ),
      ...Object.entries(labor).map(([key, value]) =>
        supabase.from('price_calculator_settings').update({ value, updated_at: now }).eq('key', key)
      ),
    ]);

    // 2. Batch-recalculate cabinets that have corp material set
    if (priceable.length > 0) {
      const { data: allHw } = await supabase
        .from('body_config_v2_hardware')
        .select('body_config_id, quantity, hardware_item:hardware_items(price)')
        .in('body_config_id', priceable.map(c => c.id));

      const hwTotals: Record<string, number> = {};
      for (const row of (allHw ?? [])) {
        const hw = row.hardware_item as { price: number } | null;
        if (hw) {
          hwTotals[row.body_config_id] = (hwTotals[row.body_config_id] ?? 0) +
            Math.round(Number(hw.price) * row.quantity * 100) / 100;
        }
      }

      const updates = priceable.map(cab => {
        const corpMat  = corpMaterials.find(m => m.id === (cab.calc_corp_material_id ?? '')) ?? null;
        const hdfMat   = hdfMaterials.find(m => m.id === (cab.calc_hdf_material_id ?? ''))  ?? null;
        const manualIn: ManualInputs = (cab.calc_manual_inputs as ManualInputs | null) ?? DEFAULT_MANUAL;
        const hwTotal  = hwTotals[cab.id] ?? 0;
        const metrics  = calcBodyMetrics(cab);
        const bd       = calcPriceBreakdown(metrics, corpMat, hdfMat, null, edgeband, labor, manualIn, hwTotal);
        return { id: cab.id, base_price: bd.corp.total, breakdown: bd.corp };
      });

      await Promise.all(
        updates.map(u =>
          supabase.from('body_configs_v2').update({
            base_price: u.base_price,
            calc_price_breakdown: u.breakdown,
          }).eq('id', u.id)
        )
      );

      setCabinets(prev => prev.map(c => {
        const u = updates.find(x => x.id === c.id);
        return u ? { ...c, base_price: u.base_price } : c;
      }));

      setRecalcCount(updates.length);
    }

    setSaving(false);
    setSavedDone(true);
    setTimeout(() => { setSavedDone(false); setRecalcCount(null); }, 5000);
  }

  async function bulkMigrate() {
    if (!bulkCorpMatId || unconfigured.length === 0) return;
    setBulkRunning(true);
    setBulkDone(null);

    const corpMat = corpMaterials.find(m => m.id === bulkCorpMatId) ?? null;
    const hdfMat  = hdfMaterials.find(m => m.id === bulkHdfMatId)  ?? null;

    // Load hardware totals for unconfigured cabinets
    const { data: allHw } = await supabase
      .from('body_config_v2_hardware')
      .select('body_config_id, quantity, hardware_item:hardware_items(price)')
      .in('body_config_id', unconfigured.map(c => c.id));

    const hwTotals: Record<string, number> = {};
    for (const row of (allHw ?? [])) {
      const hw = row.hardware_item as { price: number } | null;
      if (hw) {
        hwTotals[row.body_config_id] = (hwTotals[row.body_config_id] ?? 0) +
          Math.round(Number(hw.price) * row.quantity * 100) / 100;
      }
    }

    const updates = unconfigured.map(cab => {
      const manualIn: ManualInputs = (cab.calc_manual_inputs as ManualInputs | null) ?? DEFAULT_MANUAL;
      const hwTotal = hwTotals[cab.id] ?? 0;
      const metrics = calcBodyMetrics(cab);
      const bd      = calcPriceBreakdown(metrics, corpMat, hdfMat, null, edgeband, labor, manualIn, hwTotal);
      return {
        id: cab.id,
        base_price:            bd.corp.total,
        calc_corp_material_id: bulkCorpMatId,
        calc_hdf_material_id:  bulkHdfMatId || null,
        calc_price_breakdown:  bd.corp,
      };
    });

    await Promise.all(
      updates.map(u =>
        supabase.from('body_configs_v2').update({
          base_price:            u.base_price,
          calc_corp_material_id: u.calc_corp_material_id,
          calc_hdf_material_id:  u.calc_hdf_material_id,
          calc_price_breakdown:  u.calc_price_breakdown,
        }).eq('id', u.id)
      )
    );

    setCabinets(prev => prev.map(c => {
      const u = updates.find(x => x.id === c.id);
      return u ? { ...c, ...u } : c;
    }));

    setBulkRunning(false);
    setBulkDone(updates.length);
    setTimeout(() => setBulkDone(null), 6000);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Manopere & Setări Preț</h2>
          <p className="text-stone-500 text-sm mt-1">
            Setări globale valabile pentru toate corpurile. La salvare, prețurile corpurilor configurate se recalculează automat.
          </p>
        </div>
        <button
          onClick={saveSettings}
          disabled={saving}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shrink-0 ${
            savedDone ? 'bg-green-600 text-white' : 'bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-60'
          }`}
        >
          {savedDone
            ? <><CheckCircle size={15} /> {recalcCount !== null ? `${recalcCount} corp${recalcCount !== 1 ? 'uri' : ''} actualizat${recalcCount !== 1 ? 'e' : ''}` : 'Salvat!'}</>
            : saving
              ? <><RefreshCw size={15} className="animate-spin" /> Se recalculează...</>
              : <><Save size={15} /> Salvează{priceable.length > 0 ? ` și recalculează (${priceable.length})` : ''}</>
          }
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl px-5 py-3 flex gap-3 text-sm text-blue-700">
        <Info size={16} className="shrink-0 mt-0.5 text-blue-400" />
        <div className="space-y-0.5">
          <p>Aceste setări se aplică global. La salvare, corpurile care au materialul PAL corp configurat (din panoul Preț al Configuratorului) vor fi recalculate automat.</p>
          {priceable.length === 0 && (
            <p className="font-semibold text-amber-700">Niciun corp nu are încă materialul configurat. Deschide un corp în Configurator → butonul Preț → selectează materialul PAL corp.</p>
          )}
          {priceable.length > 0 && (
            <p className="font-medium">{priceable.length} corp{priceable.length !== 1 ? 'uri' : ''} cu material configurat — vor fi recalculate la salvare.</p>
          )}
        </div>
      </div>

      {/* Bulk migration banner — shown only when unconfigured cabinets exist */}
      {unconfigured.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-500" />
            <div>
              <p className="text-sm font-bold text-amber-800">
                {unconfigured.length} corp{unconfigured.length !== 1 ? 'uri' : ''} fără material configurat
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Aceste corpuri au prețuri calculate anterior, dar materialul PAL corp nu a fost salvat. Selectează materialul folosit și transferă configurația în noul sistem dintr-o singură acțiune.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                PAL Corp <span className="text-red-500">*</span>
              </label>
              <select
                value={bulkCorpMatId}
                onChange={e => setBulkCorpMatId(e.target.value)}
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
                value={bulkHdfMatId}
                onChange={e => setBulkHdfMatId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 bg-white"
              >
                <option value="">— Fără HDF —</option>
                {hdfMaterials.map(m => (
                  <option key={m.id} value={m.id}>{m.name} · {m.price_per_m2} RON/m²</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={bulkMigrate}
            disabled={!bulkCorpMatId || bulkRunning}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              bulkDone !== null
                ? 'bg-green-600 text-white'
                : bulkRunning
                  ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  : !bulkCorpMatId
                    ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-500 text-white'
            }`}
          >
            {bulkDone !== null
              ? <><CheckCircle size={15} /> {bulkDone} corp{bulkDone !== 1 ? 'uri' : ''} migrat{bulkDone !== 1 ? 'e' : ''} cu succes</>
              : bulkRunning
                ? <><RefreshCw size={15} className="animate-spin" /> Se procesează...</>
                : <><Zap size={15} /> Atribuie și recalculează {unconfigured.length} corpuri</>
            }
          </button>
        </div>
      )}

      {/* Corp labor */}
      <Section title="Manopere Corp" open={open.corp} onToggle={() => toggle('corp')}>
        <NumInput label="A. Debitare" unit="RON/ml" hint="(×1.5 per ml cant)"
          value={labor.corp_labor_debitare_ml}
          onChange={v => setLabor(p => ({ ...p, corp_labor_debitare_ml: v }))} />
        <NumInput label="B. Cantuire" unit="RON/ml" hint="(×1 per ml cant)"
          value={labor.corp_labor_cantuire_ml}
          onChange={v => setLabor(p => ({ ...p, corp_labor_cantuire_ml: v }))} />
        <NumInput label="C. Găurire CNC" unit="RON/gaură"
          value={labor.corp_labor_cnc_gaura}
          onChange={v => setLabor(p => ({ ...p, corp_labor_cnc_gaura: v }))} />
        <NumInput label="D. Asamblare (implicit)" unit="RON fix" hint="suprascris per corp"
          value={labor.corp_labor_asamblare}
          onChange={v => setLabor(p => ({ ...p, corp_labor_asamblare: v }))} />
        <NumInput label="E. Alte manopere (implicit)" unit="RON fix" hint="suprascris per corp"
          value={labor.corp_labor_altele}
          onChange={v => setLabor(p => ({ ...p, corp_labor_altele: v }))} />
        <NumInput label="Adaos %" unit="%" hint="pe materiale + feronerie"
          value={labor.corp_adaos_percent}
          onChange={v => setLabor(p => ({ ...p, corp_adaos_percent: v }))} />
      </Section>

      {/* Front labor */}
      <Section title="Manopere Front" open={open.front} onToggle={() => toggle('front')}>
        <NumInput label="A. Debitare" unit="RON/ml" hint="(×1.5 per ml cant)"
          value={labor.front_labor_debitare_ml}
          onChange={v => setLabor(p => ({ ...p, front_labor_debitare_ml: v }))} />
        <NumInput label="B. Cantuire" unit="RON/ml" hint="(×1 per ml cant)"
          value={labor.front_labor_cantuire_ml}
          onChange={v => setLabor(p => ({ ...p, front_labor_cantuire_ml: v }))} />
        <NumInput label="C. Găurire CNC" unit="RON/gaură"
          value={labor.front_labor_cnc_gaura}
          onChange={v => setLabor(p => ({ ...p, front_labor_cnc_gaura: v }))} />
        <NumInput label="D. Alte manopere (implicit)" unit="RON fix" hint="suprascris per corp"
          value={labor.front_labor_altele}
          onChange={v => setLabor(p => ({ ...p, front_labor_altele: v }))} />
        <NumInput label="Adaos %" unit="%" hint="pe total materiale"
          value={labor.front_adaos_percent}
          onChange={v => setLabor(p => ({ ...p, front_adaos_percent: v }))} />
      </Section>

      {/* Edgebands */}
      <Section title="Prețuri Canturi" open={open.cant} onToggle={() => toggle('cant')}>
        <NumInput label="Cant corp UNI" unit="RON/ml"
          value={edgeband.corp_uni}
          onChange={v => setEdgeband(p => ({ ...p, corp_uni: v }))} />
        <NumInput label="Cant corp Decor" unit="RON/ml"
          value={edgeband.corp_decor}
          onChange={v => setEdgeband(p => ({ ...p, corp_decor: v }))} />
        <NumInput label="Cant front UNI" unit="RON/ml"
          value={edgeband.front_uni}
          onChange={v => setEdgeband(p => ({ ...p, front_uni: v }))} />
        <NumInput label="Cant front Decor" unit="RON/ml"
          value={edgeband.front_decor}
          onChange={v => setEdgeband(p => ({ ...p, front_decor: v }))} />
      </Section>

      {/* TVA */}
      <Section title="TVA" open={open.vat} onToggle={() => toggle('vat')}>
        <NumInput label="Cotă TVA" unit="%" hint="(aplicat în magazin)"
          value={labor.vat_percent}
          onChange={v => setLabor(p => ({ ...p, vat_percent: v }))} />
      </Section>
    </div>
  );
}
