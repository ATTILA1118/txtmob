import { useEffect, useRef, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Loader2, Box, Star, Download, FileUp, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { CabinetType, NavigationState } from '../../lib/types';
import { exportToExcel, parseExcelFile } from '../../lib/excelUtils';

interface Props {
  onNavigate: (state: NavigationState) => void;
}

function toSlug(text: string) {
  return text.toLowerCase()
    .replace(/ă/g, 'a').replace(/â/g, 'a').replace(/î/g, 'i')
    .replace(/ș/g, 's').replace(/ț/g, 't').replace(/ş/g, 's').replace(/ţ/g, 't')
    .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
}

export default function CabinetsAdminPage({ onNavigate }: Props) {
  const [cabinets, setCabinets] = useState<CabinetType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [showExcelPanel, setShowExcelPanel] = useState(false);
  const [excelImporting, setExcelImporting] = useState(false);
  const [excelImportResult, setExcelImportResult] = useState<{ added: number; updated: number; errors: string[] } | null>(null);
  const excelFileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase
      .from('cabinet_types')
      .select('*, categories(name), subcategories(name), cabinet_fronts(*)')
      .order('created_at', { ascending: false });
    setCabinets(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: string) => {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setDeleting(id);
    await supabase.from('cabinet_types').delete().eq('id', id);
    await load();
    setDeleting('');
    setConfirmDelete('');
  };

  // Determine max number of fronts across all cabinets for column generation
  const maxFronts = cabinets.reduce((m, c) => {
    const n = (c.cabinet_fronts?.length ?? 0);
    return n > m ? n : m;
  }, 1);

  const handleExport = () => {
    const rows = cabinets.map(c => {
      const fronts = [...(c.cabinet_fronts ?? [])].sort((a, b) => a.front_index - b.front_index);
      const row: Record<string, string | number | boolean | null | undefined> = {
        cod_articol: c.code || c.slug,
        denumire: c.name,
        slug: c.slug,
        descriere: c.description,
        categorie: (c.categories as { name: string } | undefined)?.name || '',
        subcategorie: (c.subcategories as { name: string } | undefined)?.name || '',
        pret_baza: c.base_price,
        latime_mm: c.width_mm,
        inaltime_mm: c.height_mm,
        adancime_mm: c.depth_mm,
        stoc: c.stock,
        recomandat: c.featured ? 'da' : 'nu',
        url_imagine: c.image_url,
      };
      // Add front columns: front_1_latime, front_1_inaltime, front_1_label, front_2_...
      for (let i = 0; i < maxFronts; i++) {
        const f = fronts[i];
        row[`front_${i + 1}_latime`] = f?.width_mm ?? '';
        row[`front_${i + 1}_inaltime`] = f?.height_mm ?? '';
        row[`front_${i + 1}_label`] = f?.label ?? '';
      }
      return row;
    });
    exportToExcel(rows, 'corpuri.xlsx');
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelImporting(true);
    setExcelImportResult(null);
    try {
      const { rows, headers } = await parseExcelFile(file);
      const [{ data: allCabinets }, { data: allCategories }, { data: allSubcategories }] = await Promise.all([
        supabase.from('cabinet_types').select('id, code, slug'),
        supabase.from('categories').select('id, name'),
        supabase.from('subcategories').select('id, name'),
      ]);
      const codeToId = new Map((allCabinets || []).map(c => [String(c.code || '').trim().toLowerCase(), c.id]));
      const catNameToId = new Map((allCategories || []).map(c => [c.name.trim().toLowerCase(), c.id]));
      const subNameToId = new Map((allSubcategories || []).map(s => [s.name.trim().toLowerCase(), s.id]));

      // Detect how many front columns exist in the file (front_1_latime, front_2_latime, ...)
      const frontCount = headers.filter(h => /^front_\d+_latime$/i.test(h)).length;

      let added = 0;
      let updated = 0;
      const errors: string[] = [];

      for (const row of rows) {
        const code = String(row['cod_articol'] ?? '').trim();
        if (!code) { errors.push('Rând fără cod articol ignorat'); continue; }
        const name = String(row['denumire'] ?? '').trim() || code;
        const slugRaw = String(row['slug'] ?? '').trim() || toSlug(name);
        const categorieName = String(row['categorie'] ?? '').trim();
        const subcategorieName = String(row['subcategorie'] ?? '').trim();
        const categoryId = catNameToId.get(categorieName.toLowerCase()) || null;
        const subcategoryId = subNameToId.get(subcategorieName.toLowerCase()) || null;

        const payload: Record<string, unknown> = {
          code,
          name,
          slug: slugRaw,
          description: String(row['descriere'] ?? '').trim(),
          category_id: categoryId,
          subcategory_id: subcategoryId,
          base_price: parseFloat(String(row['pret_baza'] ?? '0')) || 0,
          width_mm: parseInt(String(row['latime_mm'] ?? '0')) || 0,
          height_mm: parseInt(String(row['inaltime_mm'] ?? '0')) || 0,
          depth_mm: parseInt(String(row['adancime_mm'] ?? '0')) || 0,
          stock: parseInt(String(row['stoc'] ?? '0')) || 0,
          featured: String(row['recomandat'] ?? 'nu').toLowerCase() === 'da',
          image_url: String(row['url_imagine'] ?? '').trim(),
        };

        // Parse front rows from columns front_N_latime / front_N_inaltime / front_N_label
        const frontRows: { front_index: number; width_mm: number; height_mm: number; label: string }[] = [];
        for (let i = 1; i <= frontCount; i++) {
          const w = parseInt(String(row[`front_${i}_latime`] ?? '')) || 0;
          const h = parseInt(String(row[`front_${i}_inaltime`] ?? '')) || 0;
          if (w > 0 && h > 0) {
            frontRows.push({
              front_index: i - 1,
              width_mm: w,
              height_mm: h,
              label: String(row[`front_${i}_label`] ?? '').trim(),
            });
          }
        }

        const existingId = codeToId.get(code.toLowerCase());
        let cabinetId = existingId;

        if (existingId) {
          const { error } = await supabase.from('cabinet_types').update(payload).eq('id', existingId);
          if (error) { errors.push(`Eroare actualizare cod "${code}": ${error.message}`); continue; }
          updated++;
        } else {
          const { data, error } = await supabase.from('cabinet_types').insert(payload).select('id').maybeSingle();
          if (error || !data) { errors.push(`Eroare adăugare cod "${code}": ${error?.message ?? 'fără id'}`); continue; }
          cabinetId = data.id;
          added++;
        }

        // Sync cabinet_fronts: delete existing then insert new ones
        if (frontRows.length > 0 && cabinetId) {
          await supabase.from('cabinet_fronts').delete().eq('cabinet_type_id', cabinetId);
          const { error: frontErr } = await supabase.from('cabinet_fronts').insert(
            frontRows.map(f => ({ ...f, cabinet_type_id: cabinetId }))
          );
          if (frontErr) errors.push(`Eroare fronturi cod "${code}": ${frontErr.message}`);
        }
      }
      setExcelImportResult({ added, updated, errors });
      await load();
    } catch (err) {
      setExcelImportResult({ added: 0, updated: 0, errors: [String(err)] });
    }
    setExcelImporting(false);
    if (excelFileRef.current) excelFileRef.current.value = '';
  };

  const filtered = cabinets.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  const ExcelPanel = () => (
    <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-stone-900">Import / Export Excel (.xlsx)</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Coloane: <span className="font-mono text-stone-700">cod_articol, denumire, slug, descriere, categorie, subcategorie, pret_baza, latime_mm, inaltime_mm, adancime_mm, stoc, recomandat, url_imagine</span>
          </p>
          <p className="text-xs text-stone-500 mt-0.5">
            Fronturi (repetate pentru fiecare front): <span className="font-mono text-stone-700">front_1_latime, front_1_inaltime, front_1_label, front_2_latime, front_2_inaltime, front_2_label, ...</span>
          </p>
          <p className="text-xs text-stone-400 mt-1">Câmpul <strong>cod_articol</strong> (ex: CI2U600) este cheia de identificare. Fronturile existente sunt înlocuite complet la import. Exportul generează automat coloane pentru toate fronturile.</p>
        </div>
        <button onClick={() => { setShowExcelPanel(false); setExcelImportResult(null); }} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors">
          <X size={16} />
        </button>
      </div>
      <div className="flex flex-wrap gap-3 mb-5">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 border border-stone-200 hover:border-amber-400 hover:bg-amber-50 text-stone-700 hover:text-amber-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <Download size={15} /> Exportă lista curentă
        </button>
        <button
          onClick={() => excelFileRef.current?.click()}
          disabled={excelImporting}
          className="flex items-center gap-2 border border-stone-200 hover:border-green-400 hover:bg-green-50 text-stone-700 hover:text-green-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
        >
          {excelImporting ? <Loader2 size={15} className="animate-spin" /> : <FileUp size={15} />}
          {excelImporting ? 'Se importă...' : 'Importă din Excel'}
        </button>
        <input ref={excelFileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleExcelImport} />
      </div>
      {excelImportResult && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-green-700">{excelImportResult.added}</p>
              <p className="text-xs text-green-600 font-medium">Adăugate</p>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-blue-700">{excelImportResult.updated}</p>
              <p className="text-xs text-blue-600 font-medium">Actualizate</p>
            </div>
            <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
              <p className="text-xl font-bold text-red-600">{excelImportResult.errors.length}</p>
              <p className="text-xs text-red-500 font-medium">Erori</p>
            </div>
          </div>
          {excelImportResult.errors.length > 0 && (
            <div className="bg-red-50 rounded-xl p-3 max-h-36 overflow-y-auto">
              <p className="text-xs font-semibold text-red-600 mb-1.5 uppercase tracking-wide">Detalii erori</p>
              <div className="space-y-1">
                {excelImportResult.errors.map((err, i) => (
                  <p key={i} className="text-xs text-red-600">{err}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Caută corpuri..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => { setShowExcelPanel(v => !v); if (showExcelPanel) setExcelImportResult(null); }}
            className="flex items-center gap-2 border border-stone-200 hover:border-green-400 hover:bg-green-50 text-stone-700 hover:text-green-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Download size={15} /> Export / Import
          </button>
          <button
            onClick={() => onNavigate({ page: 'admin-cabinet-edit' })}
            className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus size={16} /> Adaugă corp
          </button>
        </div>
      </div>

      {showExcelPanel && <ExcelPanel />}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-stone-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-100 flex flex-col items-center py-16">
          <Box size={36} className="text-stone-300 mb-3" />
          <p className="text-stone-500 text-sm">Niciun corp de mobilă găsit</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="hidden sm:grid grid-cols-[auto_1fr_auto_auto_auto_auto] text-xs font-semibold text-stone-500 uppercase tracking-wide px-5 py-3 border-b border-stone-100 bg-stone-50">
            <span className="w-14 mr-4" />
            <span>Corp</span>
            <span className="w-28 text-center">Categorie</span>
            <span className="w-28 text-right">Preț bază</span>
            <span className="w-16 text-center">Stoc</span>
            <span className="w-20 text-right">Acțiuni</span>
          </div>
          <div className="divide-y divide-stone-50">
            {filtered.map(c => {
              const hasFront = c.front_width_mm > 0 && c.front_height_mm > 0;
              return (
                <div key={c.id} className="flex sm:grid sm:grid-cols-[auto_1fr_auto_auto_auto_auto] items-center px-5 py-3 hover:bg-stone-50 transition-colors gap-3 sm:gap-0">
                  <div className="w-14 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0 sm:mr-4">
                    {c.image_url ? (
                      <img src={c.image_url} alt={c.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Box size={20} className="text-stone-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 sm:pr-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-stone-900 truncate">{c.name}</p>
                      {c.featured && <Star size={12} className="text-amber-500 fill-amber-500 shrink-0" />}
                      {hasFront && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">cu front</span>}
                    </div>
                    <p className="text-xs text-stone-500 truncate">
                      {(c.categories as { name: string } | undefined)?.name || '–'}
                      {(c.subcategories as { name: string } | undefined)?.name ? ` · ${(c.subcategories as { name: string }).name}` : ''}
                      {` · ${c.width_mm}×${c.depth_mm}×${c.height_mm} mm`}
                    </p>
                  </div>
                  <div className="hidden sm:block w-28 text-center">
                    <span className="text-xs text-stone-500 truncate">
                      {(c.categories as { name: string } | undefined)?.name || '–'}
                    </span>
                  </div>
                  <div className="hidden sm:block w-28 text-right">
                    <p className="text-sm font-semibold text-stone-900">{c.base_price.toLocaleString('ro-RO')} RON</p>
                    {hasFront && <p className="text-xs text-stone-400">+ front</p>}
                  </div>
                  <div className="hidden sm:block w-16 text-center">
                    <span className={`text-xs font-semibold px-2 py-1 rounded-full ${c.stock === 0 ? 'bg-red-100 text-red-700' : c.stock <= 3 ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'}`}>
                      {c.stock}
                    </span>
                  </div>
                  <div className="w-20 flex items-center justify-end gap-2 shrink-0">
                    <button
                      onClick={() => onNavigate({ page: 'admin-cabinet-edit', adminCabinetId: c.id })}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      disabled={deleting === c.id}
                      className={`p-1.5 rounded-lg transition-colors ${confirmDelete === c.id ? 'bg-red-100 text-red-600' : 'text-stone-400 hover:text-red-600 hover:bg-red-50'}`}
                    >
                      {deleting === c.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
