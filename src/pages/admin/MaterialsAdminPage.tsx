import { useEffect, useRef, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Loader2, Tag, Check, X, Upload, ImagePlus, AlertCircle, CheckCircle2, Download, FileUp, Image } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Material } from '../../lib/types';
import { exportToExcel, parseExcelFile, SheetRow } from '../../lib/excelUtils';
import { getSwatchUrl } from '../../lib/imageUtils';

const TYPE_LABELS: Record<string, string> = {
  corp: 'Corp',
  front: 'Front',
  both: 'Ambele',
  hdf: 'HDF',
};

const TYPE_COLORS: Record<string, string> = {
  corp: 'bg-blue-100 text-blue-700',
  front: 'bg-emerald-100 text-emerald-700',
  both: 'bg-amber-100 text-amber-700',
  hdf: 'bg-stone-100 text-stone-600',
};

const DEFAULT_FORM = {
  code: '',
  name: '',
  color_name: '',
  type: 'both' as Material['type'],
  price_per_m2: '',
  image_url: '',
  in_stock: true,
  has_grain: false,
  sort_order: '0',
};

type ImportStatus = 'idle' | 'uploading' | 'done';

interface ImportResult {
  filename: string;
  code: string;
  status: 'matched' | 'not_found' | 'error';
  message?: string;
}

const EXCEL_FIELDS = [
  { key: 'cod_articol', label: 'Cod articol *', required: true },
  { key: 'denumire', label: 'Denumire' },
  { key: 'culoare', label: 'Culoare / Decor' },
  { key: 'tip', label: 'Tip (corp/front/both)' },
  { key: 'pret_m2', label: 'Preț / m²' },
  { key: 'url_imagine', label: 'URL imagine' },
  { key: 'in_stoc', label: 'În stoc (da/nu)' },
  { key: 'ordine_afisare', label: 'Ordine afișare' },
] as const;

type ExcelFieldKey = typeof EXCEL_FIELDS[number]['key'];

export default function MaterialsAdminPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deleting, setDeleting] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [showImport, setShowImport] = useState(false);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importStatus, setImportStatus] = useState<ImportStatus>('idle');
  const [importResults, setImportResults] = useState<ImportResult[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [showExcelImport, setShowExcelImport] = useState(false);
  const [excelImporting, setExcelImporting] = useState(false);
  const [excelImportResult, setExcelImportResult] = useState<{ added: number; updated: number; errors: string[] } | null>(null);
  const [excelAllRows, setExcelAllRows] = useState<SheetRow[] | null>(null);
  const [excelPreviewRows, setExcelPreviewRows] = useState<SheetRow[] | null>(null);
  const [excelColumns, setExcelColumns] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<ExcelFieldKey, string>>({} as Record<ExcelFieldKey, string>);
  const [page, setPage] = useState(1);
  const [formImageUploading, setFormImageUploading] = useState(false);
  const PAGE_SIZE = 50;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const excelFileRef = useRef<HTMLInputElement>(null);
  const formImageRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase.from('materials').select('*').order('sort_order').order('name');
    setMaterials(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setForm({ ...DEFAULT_FORM });
    setCreating(true);
    setEditingId(null);
  };

  const openEdit = (m: Material) => {
    setForm({
      code: m.code,
      name: m.name,
      color_name: m.color_name,
      type: m.type,
      price_per_m2: m.price_per_m2.toString(),
      image_url: m.image_url,
      in_stock: m.in_stock,
      has_grain: m.has_grain,
      sort_order: m.sort_order.toString(),
    });
    setEditingId(m.id);
    setCreating(false);
  };

  const cancel = () => { setCreating(false); setEditingId(null); setSaveError(''); };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) return;
    setSaving(true);
    setSaveError('');
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      color_name: form.color_name.trim(),
      type: form.type,
      price_per_m2: parseFloat(form.price_per_m2) || 0,
      image_url: form.image_url.trim(),
      in_stock: form.in_stock,
      has_grain: form.has_grain,
      sort_order: parseInt(form.sort_order) || 0,
    };
    if (editingId) {
      const { error } = await supabase.from('materials').update(payload).eq('id', editingId);
      if (error) { setSaveError(error.message); setSaving(false); return; }
    } else {
      const { error } = await supabase.from('materials').insert(payload);
      if (error) { setSaveError(error.message); setSaving(false); return; }
    }
    await load();
    setSaving(false);
    cancel();
  };

  const handleDelete = async (id: string) => {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setDeleting(id);
    await supabase.from('materials').delete().eq('id', id);
    await load();
    setDeleting('');
    setConfirmDelete('');
  };

  const filtered = materials.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = !search || m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q) || m.color_name.toLowerCase().includes(q);
    const matchType = !typeFilter || m.type === typeFilter;
    return matchSearch && matchType;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    setImportFiles(files);
    setImportResults([]);
    setImportStatus('idle');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImportFiles(files);
    setImportResults([]);
    setImportStatus('idle');
  };

  const codeFromFilename = (filename: string) => filename.replace(/\.[^/.]+$/, '').trim();

  const normalizeCode = (code: string) =>
    code.trim().toUpperCase().replace(/[\s_\-\.]+/g, '');

  const handleImport = async () => {
    if (!importFiles.length) return;
    setImportStatus('uploading');
    setImportProgress(0);

    const results: ImportResult[] = [];
    const { data: allMaterials } = await supabase.from('materials').select('id, code');
    const materialMap = new Map((allMaterials || []).map(m => [normalizeCode(m.code), m.id]));

    for (let i = 0; i < importFiles.length; i++) {
      const file = importFiles[i];
      const code = codeFromFilename(file.name);
      const materialId = materialMap.get(normalizeCode(code));

      if (!materialId) {
        results.push({ filename: file.name, code, status: 'not_found' });
        setImportProgress(Math.round(((i + 1) / importFiles.length) * 100));
        continue;
      }

      try {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
        const dbCode = (allMaterials || []).find(m => normalizeCode(m.code) === normalizeCode(code))?.code || code;
        const path = `swatches/${dbCode}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('material-images')
          .upload(path, file, { upsert: true, contentType: file.type });

        if (uploadError) throw new Error(`Upload storage: ${uploadError.message}`);

        const { data: urlData } = supabase.storage.from('material-images').getPublicUrl(path);
        const publicUrl = urlData.publicUrl;

        const { error: updateError } = await supabase
          .from('materials')
          .update({ image_url: publicUrl })
          .eq('id', materialId);

        if (updateError) throw new Error(`Update DB: ${updateError.message}`);

        results.push({ filename: file.name, code, status: 'matched' });
      } catch (err) {
        results.push({ filename: file.name, code, status: 'error', message: String(err) });
      }

      setImportProgress(Math.round(((i + 1) / importFiles.length) * 100));
    }

    setImportResults(results);
    setImportStatus('done');
    await load();
  };

  const resetImport = () => {
    setImportFiles([]);
    setImportResults([]);
    setImportStatus('idle');
    setImportProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExport = () => {
    const rows = materials.map(m => ({
      cod_articol: m.code,
      denumire: m.name,
      culoare: m.color_name,
      tip: m.type,
      pret_m2: m.price_per_m2,
      url_imagine: m.image_url,
      in_stoc: m.in_stock ? 'da' : 'nu',
      ordine_afisare: m.sort_order,
    }));
    exportToExcel(rows, 'materiale.xlsx');
  };

  const guessMapping = (cols: string[]): Record<ExcelFieldKey, string> => {
    const norm = (s: string) => s.toLowerCase().replace(/[\s_\-\.\/\(\)]+/g, '');
    const exactPatterns: Record<ExcelFieldKey, string[]> = {
      cod_articol: ['codarticol', 'cod', 'codart', 'sku', 'code', 'articol'],
      denumire: ['denumire', 'denumirematerial', 'name', 'numematerial'],
      culoare: ['culoare', 'culoaredecor', 'decor', 'colour', 'color'],
      tip: ['tip', 'tipmaterial', 'type', 'utilizare'],
      pret_m2: ['pretm2', 'pret_m2', 'pretperm2', 'pretm2ron', 'pret', 'price'],
      url_imagine: ['urlimagine', 'url', 'imagine', 'image', 'foto', 'poza'],
      in_stoc: ['instoc', 'stoc', 'stock', 'disponibil', 'instock'],
      ordine_afisare: ['ordineafisare', 'ordine', 'ordin', 'sort', 'pozitie', 'afisare'],
    };
    const mapping = {} as Record<ExcelFieldKey, string>;
    const used = new Set<string>();
    for (const field of EXCEL_FIELDS) {
      const patterns = exactPatterns[field.key];
      let found = '';
      for (const p of patterns) {
        const match = cols.find(col => !used.has(col) && norm(col) === p);
        if (match) { found = match; break; }
      }
      if (!found) {
        for (const p of patterns) {
          const match = cols.find(col => !used.has(col) && norm(col).startsWith(p));
          if (match) { found = match; break; }
        }
      }
      if (!found) {
        for (const p of patterns) {
          if (p.length < 4) continue;
          const match = cols.find(col => !used.has(col) && norm(col).includes(p));
          if (match) { found = match; break; }
        }
      }
      mapping[field.key] = found;
      if (found) used.add(found);
    }
    return mapping;
  };

  const handleExcelFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelImportResult(null);
    try {
      const { headers, rows } = await parseExcelFile(file);
      if (!headers.length) return;
      const cols = headers.filter(h => h !== '');
      setExcelColumns(cols);
      setExcelAllRows(rows);
      setExcelPreviewRows(rows.slice(0, 5));
      setColumnMapping(guessMapping(cols));
    } catch (err) {
      setExcelImportResult({ added: 0, updated: 0, errors: [String(err)] });
    }
    if (excelFileRef.current) excelFileRef.current.value = '';
  };

  const handleExcelImport = async () => {
    if (!excelAllRows) return;
    const codCol = columnMapping['cod_articol'];
    if (!codCol) return;
    setExcelImporting(true);
    setExcelImportResult(null);
    try {
      const rows = excelAllRows;

      const get = (row: Record<string, unknown>, fieldKey: ExcelFieldKey) => {
        const col = columnMapping[fieldKey];
        return col ? String(row[col] ?? '') : '';
      };

      const { data: existing } = await supabase.from('materials').select('id, code');
      const codeToId = new Map((existing || []).map(m => [m.code.trim().toLowerCase(), m.id]));
      let added = 0;
      let updated = 0;
      const errors: string[] = [];

      for (const row of rows) {
        const code = get(row, 'cod_articol').trim();
        if (!code) { errors.push('Rând fără cod articol ignorat'); continue; }
        const payload: Record<string, unknown> = {
          code,
          name: get(row, 'denumire').trim() || code,
          color_name: get(row, 'culoare').trim(),
          type: (['corp', 'front', 'both'].includes(get(row, 'tip')) ? get(row, 'tip') : 'both') as Material['type'],
          price_per_m2: parseFloat(get(row, 'pret_m2').replace(',', '.')) || 0,
          image_url: get(row, 'url_imagine').trim(),
          in_stock: get(row, 'in_stoc').toLowerCase() !== 'nu',
          sort_order: parseInt(get(row, 'ordine_afisare')) || 0,
        };
        const existingId = codeToId.get(code.toLowerCase());
        if (existingId) {
          const { error } = await supabase.from('materials').update(payload).eq('id', existingId);
          if (error) errors.push(`Eroare actualizare cod "${code}": ${error.message}`);
          else updated++;
        } else {
          const { error } = await supabase.from('materials').insert(payload);
          if (error) errors.push(`Eroare adăugare cod "${code}": ${error.message}`);
          else added++;
        }
      }
      setExcelImportResult({ added, updated, errors });
      setExcelPreviewRows(null);
      setExcelAllRows(null);
      await load();
    } catch (err) {
      setExcelImportResult({ added: 0, updated: 0, errors: [String(err)] });
    }
    setExcelImporting(false);
  };

  const handleFormImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormImageUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const code = form.code.trim() || `mat_${Date.now()}`;
      const path = `swatches/${normalizeCode(code) || Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('material-images')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('material-images').getPublicUrl(path);
      setForm(f => ({ ...f, image_url: urlData.publicUrl }));
    } catch (err) {
      console.error(err);
    }
    setFormImageUploading(false);
    if (formImageRef.current) formImageRef.current.value = '';
  };

  const matched = importResults.filter(r => r.status === 'matched').length;
  const notFound = importResults.filter(r => r.status === 'not_found').length;
  const errors = importResults.filter(r => r.status === 'error').length;

  const inputCls = 'w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white';

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input type="text" placeholder="Caută materiale..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(1); }} className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/40">
            <option value="">Toate tipurile</option>
            <option value="corp">Corp (PAL)</option>
            <option value="front">Front (PAL)</option>
            <option value="both">Ambele</option>
            <option value="hdf">HDF Spate</option>
          </select>
          <button
            onClick={() => { setShowExcelImport(v => !v); if (showExcelImport) setExcelImportResult(null); }}
            className="flex items-center gap-2 border border-stone-200 hover:border-green-400 hover:bg-green-50 text-stone-700 hover:text-green-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Download size={15} /> Export / Import
          </button>
          <button
            onClick={() => { setShowImport(v => !v); if (showImport) resetImport(); }}
            className="flex items-center gap-2 border border-stone-200 hover:border-amber-400 hover:bg-amber-50 text-stone-700 hover:text-amber-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Upload size={15} /> Import imagini
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap">
            <Plus size={16} /> Adaugă material
          </button>
        </div>
      </div>

      {showExcelImport && (
        <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-stone-900">Import / Export Excel (.xlsx)</h3>
              <p className="text-xs text-stone-500 mt-0.5">Selectează fișierul, verifică maparea coloanelor și confirmă importul</p>
            </div>
            <button onClick={() => { setShowExcelImport(false); setExcelImportResult(null); setExcelPreviewRows(null); setExcelAllRows(null); }} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors">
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
              <FileUp size={15} /> Selectează fișier Excel
            </button>
            <input ref={excelFileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleExcelFileSelect} />
          </div>

          {excelPreviewRows && excelColumns.length > 0 && !excelImportResult && (
            <div className="space-y-5">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-amber-700 mb-2 uppercase tracking-wide">Date raw din Excel (primele 2 randuri)</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr>
                        {excelColumns.map(col => (
                          <th key={col} className="border border-amber-200 px-2 py-1 bg-amber-100 text-amber-800 whitespace-nowrap font-mono">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(excelPreviewRows ?? []).slice(0, 2).map((row, i) => (
                        <tr key={i}>
                          {excelColumns.map(col => (
                            <td key={col} className="border border-amber-100 px-2 py-1 text-amber-900 font-mono whitespace-nowrap">{String(row[col] ?? '')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-600 uppercase tracking-wide mb-3">
                  Mapare coloane — {excelAllRows?.length ?? 0} rânduri detectate
                </p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {EXCEL_FIELDS.map(field => (
                    <div key={field.key}>
                      <label className="block text-xs font-medium text-stone-500 mb-1">{field.label}</label>
                      <select
                        value={columnMapping[field.key] ?? ''}
                        onChange={e => setColumnMapping(m => ({ ...m, [field.key]: e.target.value }))}
                        className="w-full border border-stone-200 rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white"
                      >
                        <option value="">— nu importa —</option>
                        {excelColumns.map(col => (
                          <option key={col} value={col}>{col}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-stone-600 uppercase tracking-wide mb-2">Previzualizare (primele {excelPreviewRows.length} rânduri)</p>
                <div className="overflow-x-auto rounded-xl border border-stone-100">
                  <table className="w-full text-xs">
                    <thead className="bg-stone-50 border-b border-stone-100">
                      <tr>
                        {EXCEL_FIELDS.filter(f => columnMapping[f.key]).map(f => (
                          <th key={f.key} className="px-3 py-2 text-left font-semibold text-stone-500 whitespace-nowrap">{f.label.replace(' *','')}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {excelPreviewRows.map((row, i) => (
                        <tr key={i} className="hover:bg-stone-50">
                          {EXCEL_FIELDS.filter(f => columnMapping[f.key]).map(f => (
                            <td key={f.key} className="px-3 py-2 text-stone-700 whitespace-nowrap max-w-[160px] truncate">
                              {String(row[columnMapping[f.key]] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => { setExcelPreviewRows(null); setExcelAllRows(null); }}
                  className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors"
                >
                  <X size={14} /> Anulează
                </button>
                <button
                  onClick={handleExcelImport}
                  disabled={!columnMapping['cod_articol'] || excelImporting}
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors"
                >
                  {excelImporting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  {excelImporting ? 'Se importă...' : `Importă ${excelAllRows?.length ?? 0} rânduri`}
                </button>
              </div>
            </div>
          )}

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
                    {excelImportResult.errors.map((e, i) => (
                      <p key={i} className="text-xs text-red-600">{e}</p>
                    ))}
                  </div>
                </div>
              )}
              <button
                onClick={() => { setExcelImportResult(null); }}
                className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors"
              >
                <FileUp size={14} /> Import nou
              </button>
            </div>
          )}
        </div>
      )}

      {showImport && (
        <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-stone-900">Import imagini în masă</h3>
              <p className="text-xs text-stone-500 mt-0.5">Selectează fișierele PNG — codul materialului va fi detectat automat din numele fișierului</p>
            </div>
            <button onClick={() => { setShowImport(false); resetImport(); }} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors">
              <X size={16} />
            </button>
          </div>

          {importStatus !== 'done' && (
            <>
              <div
                onDrop={handleFileDrop}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${isDragging ? 'border-amber-400 bg-amber-50' : 'border-stone-200 hover:border-amber-300 hover:bg-stone-50'}`}
              >
                <input ref={fileInputRef} type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFileSelect} />
                <ImagePlus size={32} className={`mx-auto mb-3 ${isDragging ? 'text-amber-500' : 'text-stone-300'}`} />
                {importFiles.length > 0 ? (
                  <div>
                    <p className="text-sm font-semibold text-stone-800">{importFiles.length} fișiere selectate</p>
                    <p className="text-xs text-stone-500 mt-1">Click pentru a schimba selecția</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-stone-700">Trage fișierele aici sau click pentru selectare</p>
                    <p className="text-xs text-stone-400 mt-1">PNG, JPG, WebP — max. 2 MB/imagine</p>
                  </div>
                )}
              </div>

              {importFiles.length > 0 && (
                <div className="mt-4">
                  <div className="bg-stone-50 rounded-xl p-3 max-h-40 overflow-y-auto">
                    <p className="text-xs font-semibold text-stone-500 mb-2 uppercase tracking-wide">Fișiere detectate</p>
                    <div className="space-y-1">
                      {importFiles.map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-stone-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-stone-300 shrink-0" />
                          <span className="font-mono">{f.name}</span>
                          <span className="text-stone-400">→ cod: <strong>{normalizeCode(codeFromFilename(f.name))}</strong></span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {importStatus === 'uploading' && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-stone-600 mb-1.5">
                    <span>Se uploadează... {importProgress}%</span>
                    <span>{Math.round(importFiles.length * importProgress / 100)} / {importFiles.length}</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-2">
                    <div className="bg-amber-500 h-2 rounded-full transition-all duration-300" style={{ width: `${importProgress}%` }} />
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-5">
                <button onClick={() => { setShowImport(false); resetImport(); }} className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors">
                  <X size={14} /> Anulează
                </button>
                <button
                  onClick={handleImport}
                  disabled={importFiles.length === 0 || importStatus === 'uploading'}
                  className="flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-semibold transition-colors"
                >
                  {importStatus === 'uploading' ? (
                    <><Loader2 size={14} className="animate-spin" /> Se procesează...</>
                  ) : (
                    <><Upload size={14} /> Importă {importFiles.length > 0 ? `${importFiles.length} imagini` : 'imagini'}</>
                  )}
                </button>
              </div>
            </>
          )}

          {importStatus === 'done' && (
            <div>
              <div className="grid grid-cols-3 gap-3 mb-5">
                <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
                  <CheckCircle2 size={20} className="text-green-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-green-700">{matched}</p>
                  <p className="text-xs text-green-600 font-medium">Importate</p>
                </div>
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-center">
                  <AlertCircle size={20} className="text-amber-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-amber-700">{notFound}</p>
                  <p className="text-xs text-amber-600 font-medium">Cod negăsit</p>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-center">
                  <X size={20} className="text-red-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-red-600">{errors}</p>
                  <p className="text-xs text-red-500 font-medium">Erori</p>
                </div>
              </div>

              {(notFound > 0 || errors > 0) && (
                <div className="bg-stone-50 rounded-xl p-3 max-h-48 overflow-y-auto mb-4">
                  <p className="text-xs font-semibold text-stone-500 mb-2 uppercase tracking-wide">Detalii probleme</p>
                  <div className="space-y-1.5">
                    {importResults.filter(r => r.status !== 'matched').map((r, i) => (
                      <div key={i} className={`flex items-start gap-2 text-xs rounded-lg px-2 py-1.5 ${r.status === 'not_found' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'}`}>
                        <span className="font-mono font-semibold shrink-0">{r.filename}</span>
                        <span className="text-stone-400">—</span>
                        <span>{r.status === 'not_found' ? `Codul "${r.code}" nu există în baza de date` : r.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={resetImport} className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors">
                  <Upload size={14} /> Import nou
                </button>
                <button onClick={() => { setShowImport(false); resetImport(); }} className="flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors">
                  <Check size={14} /> Gata
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {(creating || editingId) && (
        <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
          <h3 className="font-semibold text-stone-900 mb-4">{editingId ? 'Editează material' : 'Material nou'}</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Cod *</label>
              <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className={inputCls} placeholder="Ex: W980 ST2" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Denumire *</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="Ex: PAL Alb Mat Egger" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Culoare / Decor</label>
              <input value={form.color_name} onChange={e => setForm(f => ({ ...f, color_name: e.target.value }))} className={inputCls} placeholder="Ex: Alb Mat" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Tip utilizare</label>
              <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as Material['type'] }))} className={inputCls}>
                <option value="both">Ambele (corp + front)</option>
                <option value="corp">Numai corp (PAL)</option>
                <option value="front">Numai front (PAL)</option>
                <option value="hdf">HDF Spate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Preț / m² (RON)</label>
              <input type="number" step="0.01" value={form.price_per_m2} onChange={e => setForm(f => ({ ...f, price_per_m2: e.target.value }))} className={inputCls} placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Ordine afișare</label>
              <input type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))} className={inputCls} placeholder="0" />
            </div>
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">Imagine (swatch)</label>
              <input ref={formImageRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFormImageUpload} />
              <div className="flex gap-2 items-start">
                {form.image_url && (
                  <div className="w-10 h-10 rounded-lg border border-stone-200 overflow-hidden shrink-0 bg-stone-100">
                    <img src={form.image_url} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="flex-1 flex gap-2">
                  <input value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))} className={inputCls} placeholder="https://... sau încarcă o imagine" />
                  <button
                    type="button"
                    onClick={() => formImageRef.current?.click()}
                    disabled={formImageUploading}
                    className="flex items-center gap-1.5 px-3 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-700 transition-colors shrink-0 disabled:opacity-50"
                  >
                    {formImageUploading ? <Loader2 size={14} className="animate-spin" /> : <Image size={14} />}
                    {formImageUploading ? 'Se încarcă...' : 'Upload'}
                  </button>
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5 pt-5">
              <div className="flex items-center gap-2">
                <input type="checkbox" id="in_stock_mat" checked={form.in_stock} onChange={e => setForm(f => ({ ...f, in_stock: e.target.checked }))} className="w-4 h-4 accent-amber-600" />
                <label htmlFor="in_stock_mat" className="text-sm text-stone-700 cursor-pointer">În stoc</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="has_grain_mat" checked={form.has_grain} onChange={e => setForm(f => ({ ...f, has_grain: e.target.checked }))} className="w-4 h-4 accent-amber-600" />
                <label htmlFor="has_grain_mat" className="text-sm text-stone-700 cursor-pointer">Are direcție fibră</label>
              </div>
            </div>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={cancel} className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors">
              <X size={14} /> Anulează
            </button>
            <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {saving ? 'Se salvează...' : 'Salvează'}
            </button>
          </div>
          {saveError && (
            <p className="mt-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              Eroare: {saveError}
            </p>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-stone-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-100 flex flex-col items-center py-16">
          <Tag size={36} className="text-stone-300 mb-3" />
          <p className="text-stone-500 text-sm">Niciun material găsit</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] text-xs font-semibold text-stone-500 uppercase tracking-wide px-5 py-3 border-b border-stone-100 bg-stone-50">
            <span className="w-8 mr-3" />
            <span>Material</span>
            <span className="w-20 text-center">Tip</span>
            <span className="w-28 text-right">Preț / m²</span>
            <span className="w-16 text-center">Stoc</span>
            <span className="w-16 text-center">Fibră</span>
            <span className="w-20 text-right">Acțiuni</span>
          </div>
          <div className="divide-y divide-stone-50">
            {paginated.map(m => (
              <div key={m.id} className={`grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] items-center px-5 py-3 hover:bg-stone-50 transition-colors ${editingId === m.id ? 'bg-amber-50' : ''}`}>
                <div className="w-8 h-8 rounded-md overflow-hidden bg-stone-100 mr-3 shrink-0 border border-stone-200">
                  {m.image_url ? (
                    <img src={getSwatchUrl(m.image_url)} alt={m.color_name} loading="lazy" className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-stone-200 to-stone-300" />
                  )}
                </div>
                <div className="min-w-0 pr-4">
                  <p className="text-sm font-semibold text-stone-900 truncate">{m.name}</p>
                  <p className="text-xs text-stone-500 truncate">{m.code}{m.color_name ? ` · ${m.color_name}` : ''}</p>
                </div>
                <div className="w-20 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${TYPE_COLORS[m.type]}`}>{TYPE_LABELS[m.type]}</span>
                </div>
                <div className="w-28 text-right">
                  <span className="text-sm font-semibold text-stone-900">{m.price_per_m2.toLocaleString('ro-RO')} RON</span>
                </div>
                <div className="w-16 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${m.in_stock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {m.in_stock ? 'Da' : 'Nu'}
                  </span>
                </div>
                <div className="w-16 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${m.has_grain ? 'bg-amber-100 text-amber-700' : 'bg-stone-100 text-stone-400'}`}>
                    {m.has_grain ? 'Da' : '—'}
                  </span>
                </div>
                <div className="w-20 flex items-center justify-end gap-2">
                  <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(m.id)} disabled={deleting === m.id} className={`p-1.5 rounded-lg transition-colors ${confirmDelete === m.id ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'text-stone-400 hover:text-red-600 hover:bg-red-50'}`}>
                    {deleting === m.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-stone-100 bg-stone-50">
              <span className="text-xs text-stone-500">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} din {filtered.length} materiale
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Anterior
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1).map((p, idx, arr) => (
                  <span key={p}>
                    {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-stone-400 text-xs">…</span>}
                    <button
                      onClick={() => setPage(p)}
                      className={`w-8 h-7 text-xs rounded-lg border transition-colors ${p === page ? 'bg-amber-600 border-amber-600 text-white font-semibold' : 'border-stone-200 text-stone-600 hover:bg-stone-100'}`}
                    >
                      {p}
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Următor
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
