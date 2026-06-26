import { useEffect, useRef, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Loader2, Wrench, Check, X, Download, FileUp, Upload, ImagePlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { HardwareItem } from '../../lib/types';
import { exportToExcel, parseExcelFile } from '../../lib/excelUtils';
import { getSwatchUrl } from '../../lib/imageUtils';

const DEFAULT_FORM = {
  code: '',
  name: '',
  description: '',
  price: '',
  unit: 'buc',
  image_url: '',
  in_stock: true,
};

type ImportStatus = 'idle' | 'uploading' | 'done';

interface ImportResult {
  filename: string;
  code: string;
  status: 'matched' | 'not_found' | 'error';
  message?: string;
}

export default function HardwareAdminPage() {
  const [items, setItems] = useState<HardwareItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');
  const [showExcelPanel, setShowExcelPanel] = useState(false);
  const [excelImporting, setExcelImporting] = useState(false);
  const [excelImportResult, setExcelImportResult] = useState<{ added: number; updated: number; errors: string[] } | null>(null);
  const [showImageImport, setShowImageImport] = useState(false);
  const [importFiles, setImportFiles] = useState<File[]>([]);
  const [importStatus, setImportStatus] = useState<ImportStatus>('idle');
  const [importResults, setImportResults] = useState<ImportResult[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [formImageUploading, setFormImageUploading] = useState(false);
  const excelFileRef = useRef<HTMLInputElement>(null);
  const bulkFileRef = useRef<HTMLInputElement>(null);
  const formImageRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    const { data } = await supabase.from('hardware_items').select('*').order('name');
    setItems(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm({ ...DEFAULT_FORM }); setCreating(true); setEditingId(null); };
  const openEdit = (h: HardwareItem) => {
    setForm({ code: h.code, name: h.name, description: h.description, price: h.price.toString(), unit: h.unit, image_url: h.image_url, in_stock: h.in_stock });
    setEditingId(h.id);
    setCreating(false);
  };
  const cancel = () => { setCreating(false); setEditingId(null); };

  const handleFormImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormImageUploading(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const code = form.code.trim() || `hw_${Date.now()}`;
      const path = `items/${code}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('hardware-images')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('hardware-images').getPublicUrl(path);
      setForm(f => ({ ...f, image_url: urlData.publicUrl }));
    } catch (err) {
      console.error(err);
    }
    setFormImageUploading(false);
    if (formImageRef.current) formImageRef.current.value = '';
  };

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) return;
    setSaving(true);
    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      price: parseFloat(form.price) || 0,
      unit: form.unit.trim() || 'buc',
      image_url: form.image_url.trim(),
      in_stock: form.in_stock,
    };
    if (editingId) {
      await supabase.from('hardware_items').update(payload).eq('id', editingId);
    } else {
      await supabase.from('hardware_items').insert(payload);
    }
    await load();
    setSaving(false);
    cancel();
  };

  const handleDelete = async (id: string) => {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setDeleting(id);
    await supabase.from('hardware_items').delete().eq('id', id);
    await load();
    setDeleting('');
    setConfirmDelete('');
  };

  const handleExport = () => {
    const rows = items.map(h => ({
      cod_articol: h.code,
      denumire: h.name,
      descriere: h.description,
      pret: h.price,
      unitate: h.unit,
      url_imagine: h.image_url,
      in_stoc: h.in_stock ? 'da' : 'nu',
    }));
    exportToExcel(rows, 'feronerii.xlsx');
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelImporting(true);
    setExcelImportResult(null);
    try {
      const rows = await parseExcelFile(file);
      const { data: existing } = await supabase.from('hardware_items').select('id, code');
      const codeToId = new Map((existing || []).map(h => [h.code.trim().toLowerCase(), h.id]));
      let added = 0;
      let updated = 0;
      const errors: string[] = [];
      for (const row of rows) {
        const code = String(row['cod_articol'] ?? '').trim();
        if (!code) { errors.push('Rând fără cod articol ignorat'); continue; }
        const payload = {
          code,
          name: String(row['denumire'] ?? '').trim() || code,
          description: String(row['descriere'] ?? '').trim(),
          price: parseFloat(String(row['pret'] ?? '0')) || 0,
          unit: String(row['unitate'] ?? 'buc').trim() || 'buc',
          image_url: String(row['url_imagine'] ?? '').trim(),
          in_stock: String(row['in_stoc'] ?? 'da').toLowerCase() !== 'nu',
        };
        const existingId = codeToId.get(code.toLowerCase());
        if (existingId) {
          const { error } = await supabase.from('hardware_items').update(payload).eq('id', existingId);
          if (error) errors.push(`Eroare actualizare cod "${code}": ${error.message}`);
          else updated++;
        } else {
          const { error } = await supabase.from('hardware_items').insert(payload);
          if (error) errors.push(`Eroare adăugare cod "${code}": ${error.message}`);
          else added++;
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

  const codeFromFilename = (filename: string) => filename.replace(/\.[^/.]+$/, '').trim();
  const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/[\s_\-\.]+/g, '');

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    setImportFiles(files);
    setImportResults([]);
    setImportStatus('idle');
  };

  const handleBulkFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImportFiles(files);
    setImportResults([]);
    setImportStatus('idle');
  };

  const handleBulkImport = async () => {
    if (!importFiles.length) return;
    setImportStatus('uploading');
    setImportProgress(0);

    const results: ImportResult[] = [];
    const { data: allItems } = await supabase.from('hardware_items').select('id, code');
    const itemMap = new Map((allItems || []).map(h => [normalizeCode(h.code), h.id]));

    for (let i = 0; i < importFiles.length; i++) {
      const file = importFiles[i];
      const code = codeFromFilename(file.name);
      const itemId = itemMap.get(normalizeCode(code));

      if (!itemId) {
        results.push({ filename: file.name, code, status: 'not_found' });
        setImportProgress(Math.round(((i + 1) / importFiles.length) * 100));
        continue;
      }

      try {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const path = `items/${code}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('hardware-images')
          .upload(path, file, { upsert: true, contentType: file.type });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('hardware-images').getPublicUrl(path);

        const { error: updateError } = await supabase
          .from('hardware_items')
          .update({ image_url: urlData.publicUrl })
          .eq('id', itemId);

        if (updateError) throw updateError;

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

  const resetBulkImport = () => {
    setImportFiles([]);
    setImportResults([]);
    setImportStatus('idle');
    setImportProgress(0);
    if (bulkFileRef.current) bulkFileRef.current.value = '';
  };

  const filtered = items.filter(h => {
    const q = search.toLowerCase();
    return !search || h.name.toLowerCase().includes(q) || h.code.toLowerCase().includes(q);
  });

  const matched = importResults.filter(r => r.status === 'matched').length;
  const notFound = importResults.filter(r => r.status === 'not_found').length;
  const errors = importResults.filter(r => r.status === 'error').length;

  const inputCls = 'w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white';

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input type="text" placeholder="Caută feronerie..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => { setShowExcelPanel(v => !v); if (showExcelPanel) setExcelImportResult(null); }}
            className="flex items-center gap-2 border border-stone-200 hover:border-green-400 hover:bg-green-50 text-stone-700 hover:text-green-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Download size={15} /> Export / Import
          </button>
          <button
            onClick={() => { setShowImageImport(v => !v); if (showImageImport) resetBulkImport(); }}
            className="flex items-center gap-2 border border-stone-200 hover:border-amber-400 hover:bg-amber-50 text-stone-700 hover:text-amber-700 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Upload size={15} /> Import imagini
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap">
            <Plus size={16} /> Adaugă feronerie
          </button>
        </div>
      </div>

      {showExcelPanel && (
        <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-stone-900">Import / Export Excel (.xlsx)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Coloane așteptate: <span className="font-mono text-stone-700">cod_articol, denumire, descriere, pret, unitate, url_imagine, in_stoc</span>
              </p>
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
                    {excelImportResult.errors.map((e, i) => (
                      <p key={i} className="text-xs text-red-600">{e}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showImageImport && (
        <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-semibold text-stone-900">Import imagini în masă</h3>
              <p className="text-xs text-stone-500 mt-0.5">Selectează fișierele — codul feroneriei va fi detectat automat din numele fișierului</p>
            </div>
            <button onClick={() => { setShowImageImport(false); resetBulkImport(); }} className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition-colors">
              <X size={16} />
            </button>
          </div>

          {importStatus !== 'done' && (
            <>
              <div
                onDrop={handleFileDrop}
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => bulkFileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${isDragging ? 'border-amber-400 bg-amber-50' : 'border-stone-200 hover:border-amber-300 hover:bg-stone-50'}`}
              >
                <input ref={bulkFileRef} type="file" multiple accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleBulkFileSelect} />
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
                <button onClick={() => { setShowImageImport(false); resetBulkImport(); }} className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors">
                  <X size={14} /> Anulează
                </button>
                <button
                  onClick={handleBulkImport}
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
                <button onClick={resetBulkImport} className="flex items-center gap-1.5 px-4 py-2 border border-stone-200 rounded-lg text-sm text-stone-600 hover:bg-stone-50 transition-colors">
                  <Upload size={14} /> Import nou
                </button>
                <button onClick={() => { setShowImageImport(false); resetBulkImport(); }} className="flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors">
                  <Check size={14} /> Gata
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {(creating || editingId) && (
        <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
          <h3 className="font-semibold text-stone-900 mb-4">{editingId ? 'Editează feronerie' : 'Feronerie nouă'}</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Cod *</label>
              <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className={inputCls} placeholder="Ex: HINGE-35-SOFT" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Denumire *</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputCls} placeholder="Ex: Balama Soft Close 35mm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Preț (RON)</label>
              <input type="number" step="0.01" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} className={inputCls} placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Unitate de măsură</label>
              <input value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className={inputCls} placeholder="buc, set, pereche..." />
            </div>
            <div className="sm:col-span-1 lg:col-span-2">
              <label className="block text-xs font-medium text-stone-600 mb-1">Descriere</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className={inputCls} placeholder="Descriere scurtă..." />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-stone-600 mb-1">Imagine</label>
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-xl border border-stone-200 bg-stone-50 overflow-hidden shrink-0 flex items-center justify-center">
                  {form.image_url ? (
                    <img src={form.image_url} alt="preview" className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <Wrench size={20} className="text-stone-300" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <input
                    value={form.image_url}
                    onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                    className={inputCls}
                    placeholder="https://... sau încarcă fișier"
                  />
                  <button
                    type="button"
                    onClick={() => formImageRef.current?.click()}
                    disabled={formImageUploading}
                    className="flex items-center gap-2 px-3 py-1.5 border border-stone-200 hover:border-amber-400 hover:bg-amber-50 text-stone-600 hover:text-amber-700 rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    {formImageUploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                    {formImageUploading ? 'Se încarcă...' : 'Încarcă imagine'}
                  </button>
                  <input ref={formImageRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFormImageUpload} />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input type="checkbox" id="hw_in_stock" checked={form.in_stock} onChange={e => setForm(f => ({ ...f, in_stock: e.target.checked }))} className="w-4 h-4 accent-amber-600" />
              <label htmlFor="hw_in_stock" className="text-sm text-stone-700 cursor-pointer">În stoc</label>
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
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-stone-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-100 flex flex-col items-center py-16">
          <Wrench size={36} className="text-stone-300 mb-3" />
          <p className="text-stone-500 text-sm">Nicio feronerie găsită</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto] text-xs font-semibold text-stone-500 uppercase tracking-wide px-5 py-3 border-b border-stone-100 bg-stone-50">
            <span className="w-8 mr-3" />
            <span>Articol</span>
            <span className="w-16 text-center">Unitate</span>
            <span className="w-24 text-right">Preț</span>
            <span className="w-16 text-center">Stoc</span>
            <span className="w-20 text-right">Acțiuni</span>
          </div>
          <div className="divide-y divide-stone-50">
            {filtered.map(h => (
              <div key={h.id} className={`grid grid-cols-[auto_1fr_auto_auto_auto_auto] items-center px-5 py-3 hover:bg-stone-50 transition-colors ${editingId === h.id ? 'bg-amber-50' : ''}`}>
                <div className="w-8 h-8 rounded-md overflow-hidden bg-stone-100 mr-3 shrink-0 border border-stone-200">
                  {h.image_url ? (
                    <img src={getSwatchUrl(h.image_url)} alt={h.name} loading="lazy" className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Wrench size={12} className="text-stone-400" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 pr-4">
                  <p className="text-sm font-semibold text-stone-900 truncate">{h.name}</p>
                  <p className="text-xs text-stone-500 truncate">{h.code}{h.description ? ` · ${h.description}` : ''}</p>
                </div>
                <div className="w-16 text-center">
                  <span className="text-xs text-stone-600">{h.unit}</span>
                </div>
                <div className="w-24 text-right">
                  <span className="text-sm font-semibold text-stone-900">{h.price.toLocaleString('ro-RO')} RON</span>
                </div>
                <div className="w-16 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${h.in_stock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {h.in_stock ? 'Da' : 'Nu'}
                  </span>
                </div>
                <div className="w-20 flex items-center justify-end gap-2">
                  <button onClick={() => openEdit(h)} className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(h.id)} disabled={deleting === h.id} className={`p-1.5 rounded-lg transition-colors ${confirmDelete === h.id ? 'bg-red-100 text-red-600' : 'text-stone-400 hover:text-red-600 hover:bg-red-50'}`}>
                    {deleting === h.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
