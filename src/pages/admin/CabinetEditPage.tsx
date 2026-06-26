import { useEffect, useState } from 'react';
import { ChevronLeft, Loader2, Check, Save, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Category, Subcategory, HardwareItem, NavigationState, CabinetFront, CabinetPiece } from '../../lib/types';
import ImageGalleryEditor from '../../components/admin/ImageGalleryEditor';
import CabinetPiecesEditor, { DraftPiece } from '../../components/admin/CabinetPiecesEditor';

interface Props {
  cabinetId?: string;
  onNavigate: (state: NavigationState) => void;
}

type FormState = {
  code: string;
  name: string;
  slug: string;
  description: string;
  category_id: string;
  subcategory_id: string;
  base_price: string;
  width_mm: string;
  height_mm: string;
  depth_mm: string;
  stock: string;
  featured: boolean;
};

type HardwareRow = { hardware_item_id: string; quantity: number; id?: string };
type FrontRow = { front_index: number; width_mm: string; height_mm: string; label: string; id?: string };

const DEFAULT_FORM: FormState = {
  code: '', name: '', slug: '', description: '',
  category_id: '', subcategory_id: '',
  base_price: '',
  width_mm: '', height_mm: '', depth_mm: '',
  stock: '0', featured: false,
};

function toSlug(text: string) {
  return text.toLowerCase()
    .replace(/ă/g, 'a').replace(/â/g, 'a').replace(/î/g, 'i')
    .replace(/ș/g, 's').replace(/ț/g, 't').replace(/ş/g, 's').replace(/ţ/g, 't')
    .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
}

function calcFrontsAreaM2(rows: FrontRow[]): number {
  return rows.reduce((sum, f) => {
    const w = parseInt(f.width_mm) || 0;
    const h = parseInt(f.height_mm) || 0;
    return sum + (w * h) / 1_000_000;
  }, 0);
}

export default function CabinetEditPage({ cabinetId, onNavigate }: Props) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [images, setImages] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [allHardware, setAllHardware] = useState<HardwareItem[]>([]);
  const [hardwareRows, setHardwareRows] = useState<HardwareRow[]>([]);
  const [frontRows, setFrontRows] = useState<FrontRow[]>([]);
  const [pieceDrafts, setPieceDrafts] = useState<DraftPiece[]>([]);
  const [initialPiecesForEditor, setInitialPiecesForEditor] = useState<CabinetPiece[]>([]);
  const [loading, setLoading] = useState(!!cabinetId);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const isEdit = !!cabinetId;

  useEffect(() => {
    const fetchBase = async () => {
      const [{ data: cats }, { data: subs }, { data: hw }] = await Promise.all([
        supabase.from('categories').select('*').order('name'),
        supabase.from('subcategories').select('*').order('name'),
        supabase.from('hardware_items').select('*').order('name'),
      ]);
      setCategories(cats || []);
      setSubcategories(subs || []);
      setAllHardware(hw || []);

      if (cabinetId) {
        const [{ data }, { data: frontsData }, { data: piecesData }] = await Promise.all([
          supabase.from('cabinet_types')
            .select('*, cabinet_hardware(id, hardware_item_id, quantity)')
            .eq('id', cabinetId)
            .maybeSingle(),
          supabase.from('cabinet_fronts')
            .select('*')
            .eq('cabinet_type_id', cabinetId)
            .order('front_index'),
          supabase.from('cabinet_pieces')
            .select('*')
            .eq('cabinet_type_id', cabinetId)
            .order('piece_index'),
        ]);

        if (data) {
          setForm({
            code: data.code || '',
            name: data.name,
            slug: data.slug,
            description: data.description,
            category_id: data.category_id || '',
            subcategory_id: data.subcategory_id || '',
            base_price: data.base_price.toString(),
            width_mm: data.width_mm.toString(),
            height_mm: data.height_mm.toString(),
            depth_mm: data.depth_mm.toString(),
            stock: data.stock.toString(),
            featured: data.featured,
          });
          const allImgs: string[] = [];
          if (data.image_url) allImgs.push(data.image_url);
          for (const img of (data.gallery || [])) {
            if (img && img !== data.image_url) allImgs.push(img);
          }
          setImages(allImgs);
          setHardwareRows((data.cabinet_hardware || []).map((h: { id: string; hardware_item_id: string; quantity: number }) => ({
            id: h.id,
            hardware_item_id: h.hardware_item_id,
            quantity: h.quantity,
          })));

          if (frontsData && frontsData.length > 0) {
            setFrontRows(frontsData.map((f: CabinetFront) => ({
              id: f.id,
              front_index: f.front_index,
              width_mm: f.width_mm.toString(),
              height_mm: f.height_mm.toString(),
              label: f.label,
            })));
          } else if (data.front_width_mm > 0 && data.front_height_mm > 0) {
            setFrontRows([{
              front_index: 0,
              width_mm: data.front_width_mm.toString(),
              height_mm: data.front_height_mm.toString(),
              label: '',
            }]);
          }

          if (piecesData && piecesData.length > 0) {
            setInitialPiecesForEditor(piecesData as CabinetPiece[]);
          }
        }
        setLoading(false);
      }
    };
    fetchBase();
  }, [cabinetId]);

  const filteredSubcategories = subcategories.filter(s => s.category_id === form.category_id);

  const setField = (key: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm(f => {
      const updated = { ...f, [key]: value };
      if (key === 'category_id') updated.subcategory_id = '';
      if (key === 'name' && !isEdit) updated.slug = toSlug(value as string);
      return updated;
    });
    setErrors(err => ({ ...err, [key]: undefined }));
  };

  const validate = () => {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Obligatoriu';
    if (!form.slug.trim()) errs.slug = 'Obligatoriu';
    if (!form.base_price || isNaN(parseFloat(form.base_price))) errs.base_price = 'Preț invalid';
    if (!form.category_id) errs.category_id = 'Selectează categoria';
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);

    const totalFrontArea = calcFrontsAreaM2(frontRows);
    const firstFront = frontRows[0];

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      category_id: form.category_id || null,
      subcategory_id: form.subcategory_id || null,
      base_price: parseFloat(form.base_price),
      front_width_mm: firstFront ? (parseInt(firstFront.width_mm) || 0) : 0,
      front_height_mm: firstFront ? (parseInt(firstFront.height_mm) || 0) : 0,
      width_mm: parseInt(form.width_mm) || 0,
      height_mm: parseInt(form.height_mm) || 0,
      depth_mm: parseInt(form.depth_mm) || 0,
      image_url: images[0] || '',
      gallery: images.slice(1),
      stock: parseInt(form.stock) || 0,
      featured: form.featured,
    };

    let targetId = cabinetId;

    if (isEdit) {
      await supabase.from('cabinet_types').update(payload).eq('id', cabinetId!);
    } else {
      const { data } = await supabase.from('cabinet_types').insert(payload).select('id').single();
      targetId = data?.id;
    }

    if (targetId) {
      await supabase.from('cabinet_hardware').delete().eq('cabinet_type_id', targetId);
      const hwToInsert = hardwareRows.filter(r => r.hardware_item_id).map(r => ({
        cabinet_type_id: targetId!,
        hardware_item_id: r.hardware_item_id,
        quantity: r.quantity,
      }));
      if (hwToInsert.length > 0) {
        await supabase.from('cabinet_hardware').insert(hwToInsert);
      }

      await supabase.from('cabinet_fronts').delete().eq('cabinet_type_id', targetId);
      const frontsToInsert = frontRows
        .filter(f => (parseInt(f.width_mm) || 0) > 0 && (parseInt(f.height_mm) || 0) > 0)
        .map((f, idx) => ({
          cabinet_type_id: targetId!,
          front_index: idx,
          width_mm: parseInt(f.width_mm) || 0,
          height_mm: parseInt(f.height_mm) || 0,
          label: f.label.trim(),
        }));
      if (frontsToInsert.length > 0) {
        await supabase.from('cabinet_fronts').insert(frontsToInsert);
      }

      // Save pieces
      await supabase.from('cabinet_pieces').delete().eq('cabinet_type_id', targetId);
      const piecesToInsert = pieceDrafts.map((p, idx) => ({
        cabinet_type_id: targetId!,
        piece_index: idx,
        piece_type: p.piece_type,
        label: p.label.trim(),
        width_mm: p.width_mm,
        height_mm: p.height_mm,
        qty: p.qty,
        material_override: p.material_override,
        note: p.note.trim(),
      }));
      if (piecesToInsert.length > 0) {
        await supabase.from('cabinet_pieces').insert(piecesToInsert);
      }
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => onNavigate({ page: 'admin-cabinets' }), 800);
  };

  const addHardwareRow = () => setHardwareRows(r => [...r, { hardware_item_id: '', quantity: 1 }]);
  const removeHardwareRow = (idx: number) => setHardwareRows(r => r.filter((_, i) => i !== idx));
  const updateHardwareRow = (idx: number, field: keyof HardwareRow, value: string | number) => {
    setHardwareRows(r => r.map((row, i) => i === idx ? { ...row, [field]: value } : row));
  };

  const addFrontRow = () => {
    if (frontRows.length >= 6) return;
    setFrontRows(r => [...r, { front_index: r.length, width_mm: '', height_mm: '', label: '' }]);
  };
  const removeFrontRow = (idx: number) => setFrontRows(r => r.filter((_, i) => i !== idx));
  const updateFrontRow = (idx: number, field: keyof FrontRow, value: string) => {
    setFrontRows(r => r.map((row, i) => i === idx ? { ...row, [field]: value } : row));
  };

  const totalFrontAreaM2 = calcFrontsAreaM2(frontRows);

  const inputCls = (key?: keyof FormState) =>
    `w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 ${key && errors[key] ? 'border-red-400 bg-red-50' : 'border-stone-200 bg-white'}`;

  if (loading) return <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-stone-400" /></div>;

  return (
    <div className="max-w-3xl">
      <button onClick={() => onNavigate({ page: 'admin-cabinets' })} className="flex items-center gap-1.5 text-stone-600 hover:text-amber-600 text-sm font-medium mb-6 transition-colors">
        <ChevronLeft size={16} /> Înapoi la corpuri
      </button>
      <h2 className="text-2xl font-bold text-stone-900 mb-8">{isEdit ? 'Editează corp' : 'Corp nou'}</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <h3 className="font-semibold text-stone-900">Informații generale</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Denumire corp *</label>
              <input value={form.name} onChange={setField('name')} className={inputCls('name')} placeholder="Ex: Corp suspendat 40cm 1 ușă" />
              {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Cod articol</label>
              <input value={form.code} onChange={setField('code')} className={inputCls()} placeholder="Ex: CI2U600" />
              <p className="text-xs text-stone-400 mt-1">Cod scurt folosit la import/export Excel</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Slug (URL) *</label>
              <input value={form.slug} onChange={setField('slug')} className={inputCls('slug')} placeholder="corp-suspendat-40cm" />
              {errors.slug && <p className="text-red-600 text-xs mt-1">{errors.slug}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Categorie *</label>
              <select value={form.category_id} onChange={setField('category_id')} className={inputCls('category_id')}>
                <option value="">Selectează categoria</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.category_id && <p className="text-red-600 text-xs mt-1">{errors.category_id}</p>}
            </div>
            {filteredSubcategories.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Subcategorie</label>
                <select value={form.subcategory_id} onChange={setField('subcategory_id')} className={inputCls()}>
                  <option value="">Fără subcategorie</option>
                  {filteredSubcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Descriere</label>
              <textarea value={form.description} onChange={setField('description')} rows={3} className={`${inputCls()} resize-none`} placeholder="Descriere corp mobilă..." />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <h3 className="font-semibold text-stone-900">Dimensiuni corp (mm)</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Lățime</label>
              <input type="number" value={form.width_mm} onChange={setField('width_mm')} className={inputCls()} placeholder="400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Înălțime</label>
              <input type="number" value={form.height_mm} onChange={setField('height_mm')} className={inputCls()} placeholder="720" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Adâncime</label>
              <input type="number" value={form.depth_mm} onChange={setField('depth_mm')} className={inputCls()} placeholder="560" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <div>
            <h3 className="font-semibold text-stone-900">Preț bază</h3>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Preț bază corp (RON) *</label>
              <input type="number" step="0.01" value={form.base_price} onChange={setField('base_price')} className={inputCls('base_price')} placeholder="0.00" />
              {errors.base_price && <p className="text-red-600 text-xs mt-1">{errors.base_price}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Stoc bucăți</label>
              <input type="number" value={form.stock} onChange={setField('stock')} className={inputCls()} placeholder="0" />
            </div>
            <div className="sm:col-span-2 flex items-center gap-3">
              <input type="checkbox" id="featured_cab" checked={form.featured} onChange={setField('featured')} className="w-4 h-4 accent-amber-600" />
              <label htmlFor="featured_cab" className="text-sm font-medium text-stone-700 cursor-pointer">Recomandat pe homepage</label>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-stone-900">Fronturi (uși / sertare)</h3>
              <p className="text-xs text-stone-500 mt-0.5">Prețul frontului = suprafața totală × prețul materialului/m²</p>
            </div>
            <button
              type="button"
              onClick={addFrontRow}
              disabled={frontRows.length >= 6}
              className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus size={15} /> Adaugă front
            </button>
          </div>

          {frontRows.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-4">Niciun front — corp fără ușă (ex: blat, corp deschis)</p>
          ) : (
            <div className="space-y-2">
              {frontRows.map((row, idx) => (
                <div key={idx} className="flex gap-2 items-center bg-stone-50 rounded-xl p-3">
                  <span className="text-xs font-semibold text-stone-500 w-16 shrink-0">Front {idx + 1}</span>
                  <div className="flex-1 grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs text-stone-500 mb-1">Lățime (mm)</label>
                      <input
                        type="number"
                        value={row.width_mm}
                        onChange={e => updateFrontRow(idx, 'width_mm', e.target.value)}
                        placeholder="400"
                        className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-stone-500 mb-1">Înălțime (mm)</label>
                      <input
                        type="number"
                        value={row.height_mm}
                        onChange={e => updateFrontRow(idx, 'height_mm', e.target.value)}
                        placeholder="716"
                        className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-stone-500 mb-1">Etichetă (opțional)</label>
                      <input
                        type="text"
                        value={row.label}
                        onChange={e => updateFrontRow(idx, 'label', e.target.value)}
                        placeholder="Ex: Sertar 1"
                        className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFrontRow(idx)}
                    className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {totalFrontAreaM2 > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
              Suprafață totală fronturi: <strong>{totalFrontAreaM2.toFixed(4)} m²</strong>
              {frontRows.length > 1 && (
                <span className="text-amber-600 ml-1">({frontRows.length} fronturi)</span>
              )}
              {' '}— prețul frontului se calculează pe această suprafață
            </div>
          )}
        </div>

        {/* Pieces configurator */}
        <div className="bg-white rounded-2xl border border-stone-100 p-6">
          <div className="mb-4">
            <h3 className="font-semibold text-stone-900">Piese constructive corp</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Defineste piesele (PAL-uri) din care este construit corpul. Previzualizarea se actualizeaza live.
            </p>
          </div>
          <CabinetPiecesEditor
            cabinetId={cabinetId}
            width_mm={parseInt(form.width_mm) || 0}
            height_mm={parseInt(form.height_mm) || 0}
            depth_mm={parseInt(form.depth_mm) || 0}
            initialPieces={initialPiecesForEditor}
            onChange={setPieceDrafts}
          />
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-stone-900">Imagini</h3>
            <p className="text-xs text-stone-500 mt-0.5">Prima imagine va fi afișată ca principală. Poți adăuga mai multe imagini pentru galerie.</p>
          </div>
          <ImageGalleryEditor images={images} folder="cabinets" onChange={setImages} />
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-stone-900">Feronerii incluse</h3>
              <p className="text-xs text-stone-500 mt-0.5">Balamalele, ghidajele și accesoriile incluse în corp</p>
            </div>
            <button type="button" onClick={addHardwareRow} className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-700 font-medium">
              <Plus size={15} /> Adaugă
            </button>
          </div>
          {hardwareRows.length === 0 ? (
            <p className="text-sm text-stone-400 text-center py-4">Nicio feronerie adăugată</p>
          ) : (
            <div className="space-y-2">
              {hardwareRows.map((row, idx) => (
                <div key={idx} className="flex gap-3 items-center">
                  <select
                    value={row.hardware_item_id}
                    onChange={e => updateHardwareRow(idx, 'hardware_item_id', e.target.value)}
                    className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
                  >
                    <option value="">Selectează articol</option>
                    {allHardware.map(h => <option key={h.id} value={h.id}>{h.name} ({h.code})</option>)}
                  </select>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-stone-500">Cant.:</span>
                    <input
                      type="number"
                      min={1}
                      value={row.quantity}
                      onChange={e => updateHardwareRow(idx, 'quantity', parseInt(e.target.value) || 1)}
                      className="w-16 border border-stone-200 rounded-lg px-2 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
                    />
                  </div>
                  <button type="button" onClick={() => removeHardwareRow(idx)} className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => onNavigate({ page: 'admin-cabinets' })} className="py-3 px-6 border border-stone-200 rounded-xl text-stone-700 text-sm font-semibold hover:bg-stone-50 transition-colors">
            Anulează
          </button>
          <button
            type="submit"
            disabled={saving || saved}
            className={`flex items-center justify-center gap-2 py-3 px-8 rounded-xl text-sm font-semibold transition-colors ${saved ? 'bg-green-600 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'}`}
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : saved ? <Check size={16} /> : <Save size={16} />}
            {saving ? 'Se salvează...' : saved ? 'Salvat!' : isEdit ? 'Salvează modificările' : 'Creează corpul'}
          </button>
        </div>
      </form>
    </div>
  );
}
