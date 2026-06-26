import { useEffect, useState } from 'react';
import { Save, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface EdgebandRow {
  id: string;
  label: string;
  thickness_mm: number;
  price_per_ml: number;
}

const DESCRIPTIONS: Record<string, string> = {
  corp_uni:    'Aplicat pe piesele PAL corp fără fibră (has_grain = false). Grosime 0.8mm.',
  corp_decor:  'Aplicat pe piesele PAL corp cu fibră/decor (has_grain = true). Grosime 0.8mm.',
  front_uni:   'Aplicat pe fronturile PAL fără fibră (has_grain = false). Grosime 2mm.',
  front_decor: 'Aplicat pe fronturile PAL cu fibră/decor (has_grain = true). Grosime 2mm.',
};

export default function EdgebandsAdminPage() {
  const [rows, setRows]     = useState<EdgebandRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [saved, setSaved]     = useState(false);

  useEffect(() => {
    supabase.from('edgeband_prices').select('*').order('id').then(({ data }) => {
      if (data) setRows(data.map(r => ({ ...r, price_per_ml: Number(r.price_per_ml) })));
      setLoading(false);
    });
  }, []);

  const setPrice = (id: string, value: number) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, price_per_ml: value } : r));

  async function handleSave() {
    setSaving(true);
    const now = new Date().toISOString();
    await Promise.all(
      rows.map(r =>
        supabase.from('edgeband_prices')
          .update({ price_per_ml: r.price_per_ml, updated_at: now })
          .eq('id', r.id)
      )
    );
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Prețuri Canturi</h2>
          <p className="text-stone-500 text-sm mt-1">
            Prețul per metru liniar pentru fiecare categorie de cant. Tipul de cant se determină automat
            din materialul ales (UNI = fără fibră, Decor = cu fibră).
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
            saved ? 'bg-green-600 text-white' : 'bg-amber-600 hover:bg-amber-500 text-white'
          }`}
        >
          <Save size={15} />
          {saving ? 'Se salvează...' : saved ? 'Salvat!' : 'Salvează'}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-2xl px-5 py-4 flex gap-3">
        <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <strong>Corp</strong> folosește cant de <strong>0.8mm</strong> (uneori notat 0.8 sau 1mm).{' '}
          <strong>Front</strong> folosește cant de <strong>2mm</strong>.
          Lungimea totală de cant se calculează automat din lista de debitare a configuratorului.
        </div>
      </div>

      <div className="space-y-3">
        {/* Corp section */}
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="px-6 py-3 bg-stone-50 border-b border-stone-100">
            <p className="text-xs font-bold text-stone-600 uppercase tracking-wider">Cant Corp — 0.8mm</p>
          </div>
          <div className="divide-y divide-stone-50">
            {rows.filter(r => r.id.startsWith('corp')).map(r => (
              <div key={r.id} className="px-6 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-900">{r.label}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{DESCRIPTIONS[r.id]}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="relative w-36">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={r.price_per_ml || ''}
                      onChange={e => setPrice(r.id, parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 pr-14"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400">RON/ml</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Front section */}
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="px-6 py-3 bg-amber-50 border-b border-amber-100">
            <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">Cant Front — 2mm</p>
          </div>
          <div className="divide-y divide-stone-50">
            {rows.filter(r => r.id.startsWith('front')).map(r => (
              <div key={r.id} className="px-6 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-900">{r.label}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{DESCRIPTIONS[r.id]}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="relative w-36">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={r.price_per_ml || ''}
                      onChange={e => setPrice(r.id, parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 pr-14"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400">RON/ml</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Preview calc example */}
      <div className="bg-stone-50 rounded-2xl border border-stone-100 px-6 py-4">
        <p className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">Exemplu calcul pentru 10ml cant corp UNI</p>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: 'Cant material', value: (rows.find(r => r.id === 'corp_uni')?.price_per_ml ?? 0) * 10 },
            { label: 'Debitare (×2)', value: null },
            { label: 'Cantuire (×1)', value: null },
          ].map((item, i) => (
            <div key={i} className="bg-white rounded-xl border border-stone-100 p-3">
              <p className="text-xs text-stone-500 mb-1">{item.label}</p>
              <p className="text-sm font-bold text-stone-800">
                {item.value !== null ? `${item.value.toFixed(2)} RON` : 'setat în Calculator'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
