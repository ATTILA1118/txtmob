import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Loader2, Layers, Check, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Category, Subcategory } from '../../lib/types';

const DEFAULT_FORM = {
  category_id: '',
  name: '',
  slug: '',
  description: '',
  sort_order: '0',
};

function toSlug(text: string) {
  return text.toLowerCase()
    .replace(/ă/g, 'a').replace(/â/g, 'a').replace(/î/g, 'i')
    .replace(/ș/g, 's').replace(/ț/g, 't').replace(/ş/g, 's').replace(/ţ/g, 't')
    .replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
}

export default function SubcategoriesAdminPage() {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');

  const load = async () => {
    const [{ data: subs }, { data: cats }] = await Promise.all([
      supabase.from('subcategories').select('*, categories(name, slug)').order('sort_order').order('name'),
      supabase.from('categories').select('*').order('name'),
    ]);
    setSubcategories(subs || []);
    setCategories(cats || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm({ ...DEFAULT_FORM }); setCreating(true); setEditingId(null); };
  const openEdit = (s: Subcategory) => {
    setForm({ category_id: s.category_id, name: s.name, slug: s.slug, description: s.description, sort_order: s.sort_order.toString() });
    setEditingId(s.id);
    setCreating(false);
  };
  const cancel = () => { setCreating(false); setEditingId(null); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.category_id) return;
    setSaving(true);
    const payload = {
      category_id: form.category_id,
      name: form.name.trim(),
      slug: form.slug.trim() || toSlug(form.name),
      description: form.description.trim(),
      sort_order: parseInt(form.sort_order) || 0,
    };
    if (editingId) {
      await supabase.from('subcategories').update(payload).eq('id', editingId);
    } else {
      await supabase.from('subcategories').insert(payload);
    }
    await load();
    setSaving(false);
    cancel();
  };

  const handleDelete = async (id: string) => {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setDeleting(id);
    await supabase.from('subcategories').delete().eq('id', id);
    await load();
    setDeleting('');
    setConfirmDelete('');
  };

  const filtered = subcategories.filter(s => {
    const q = search.toLowerCase();
    const matchSearch = !search || s.name.toLowerCase().includes(q);
    const matchCat = !catFilter || s.category_id === catFilter;
    return matchSearch && matchCat;
  });

  const inputCls = 'w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white';

  const FormPanel = () => (
    <div className="bg-white rounded-2xl border border-stone-100 p-6 mb-6">
      <h3 className="font-semibold text-stone-900 mb-4">{editingId ? 'Editează subcategorie' : 'Subcategorie nouă'}</h3>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Categorie principală *</label>
          <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className={inputCls}>
            <option value="">Selectează categoria</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Denumire *</label>
          <input
            value={form.name}
            onChange={e => {
              const name = e.target.value;
              setForm(f => ({ ...f, name, slug: editingId ? f.slug : toSlug(name) }));
            }}
            className={inputCls}
            placeholder="Ex: Corpuri suspendate"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Slug (URL)</label>
          <input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} className={inputCls} placeholder="corpuri-suspendate" />
        </div>
        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Ordine afișare</label>
          <input type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))} className={inputCls} placeholder="0" />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-stone-600 mb-1">Descriere</label>
          <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className={inputCls} placeholder="Descriere scurtă..." />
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
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input type="text" placeholder="Caută subcategorii..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white" />
        </div>
        <div className="flex gap-2">
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="border border-stone-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none">
            <option value="">Toate categoriile</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={openCreate} className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap">
            <Plus size={16} /> Adaugă
          </button>
        </div>
      </div>

      {(creating || editingId) && <FormPanel />}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 size={24} className="animate-spin text-stone-400" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-100 flex flex-col items-center py-16">
          <Layers size={36} className="text-stone-300 mb-3" />
          <p className="text-stone-500 text-sm">Nicio subcategorie găsită</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto] text-xs font-semibold text-stone-500 uppercase tracking-wide px-5 py-3 border-b border-stone-100 bg-stone-50">
            <span>Subcategorie</span>
            <span className="w-40 text-left pl-4">Categorie</span>
            <span className="w-16 text-center">Ordine</span>
            <span className="w-20 text-right">Acțiuni</span>
          </div>
          <div className="divide-y divide-stone-50">
            {filtered.map(s => (
              <div key={s.id} className={`grid grid-cols-[1fr_auto_auto_auto] items-center px-5 py-3 hover:bg-stone-50 transition-colors ${editingId === s.id ? 'bg-amber-50' : ''}`}>
                <div className="min-w-0 pr-4">
                  <p className="text-sm font-semibold text-stone-900">{s.name}</p>
                  <p className="text-xs text-stone-400">{s.slug}</p>
                </div>
                <div className="w-40 pl-4">
                  <span className="text-xs font-medium text-stone-600 bg-stone-100 px-2 py-1 rounded-full">
                    {(s.categories as { name: string } | undefined)?.name || '–'}
                  </span>
                </div>
                <div className="w-16 text-center">
                  <span className="text-xs text-stone-500">{s.sort_order}</span>
                </div>
                <div className="w-20 flex items-center justify-end gap-2">
                  <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(s.id)} disabled={deleting === s.id} className={`p-1.5 rounded-lg transition-colors ${confirmDelete === s.id ? 'bg-red-100 text-red-600' : 'text-stone-400 hover:text-red-600 hover:bg-red-50'}`}>
                    {deleting === s.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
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
