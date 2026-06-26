import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Globe, EyeOff, Search, Copy, Box } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BodyV2Config, Category, Subcategory, NavigationState } from '../../lib/types';
import BodyV2SketchSVG from '../../components/cabinets/BodyV2SketchSVG';

interface ShopFields {
  published: boolean;
  slug: string;
  description: string;
  base_price: number;
  preview_image_url: string;
  category_id: string | null;
  subcategory_id: string | null;
  stock: number;
}

type BodyRow = BodyV2Config & Partial<ShopFields>;

interface Props {
  onNavigate: (state: NavigationState) => void;
}

function MiniPreview({ config }: { config: BodyV2Config }) {
  return (
    <div className="w-full h-full flex items-center justify-center p-3">
      <BodyV2SketchSVG config={config} className="w-full h-full" />
    </div>
  );
}

export default function BodiesAdminPage({ onNavigate }: Props) {
  const [bodies, setBodies] = useState<BodyRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterPublished, setFilterPublished] = useState<'all' | 'published' | 'draft'>('all');

  useEffect(() => {
    Promise.all([
      supabase.from('body_configs_v2').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
      supabase.from('subcategories').select('*').order('sort_order').order('name'),
    ]).then(([{ data: b }, { data: c }, { data: s }]) => {
      setBodies((b as BodyRow[]) ?? []);
      setCategories(c ?? []);
      setSubcategories(s ?? []);
      setLoading(false);
    });
  }, []);

  async function handleDelete(id: string) {
    if (!confirm('Stergi acest corp?')) return;
    await supabase.from('body_configs_v2').delete().eq('id', id);
    setBodies(prev => prev.filter(b => b.id !== id));
  }

  async function handleDuplicate(row: BodyRow) {
    const { id, created_at, ...rest } = row as any;
    const copy = { ...rest, name: rest.name + ' (copie)', code: '', slug: '', published: false };
    const { data } = await supabase.from('body_configs_v2').insert(copy).select().single();
    if (data) setBodies(prev => [data as BodyRow, ...prev]);
  }

  function getCategoryName(id: string | null | undefined) {
    if (!id) return null;
    return categories.find(c => c.id === id)?.name ?? null;
  }

  function getSubcategoryName(id: string | null | undefined) {
    if (!id) return null;
    return subcategories.find(s => s.id === id)?.name ?? null;
  }

  const filtered = bodies.filter(b => {
    const q = search.toLowerCase();
    const matchesSearch = !q || b.name?.toLowerCase().includes(q) || b.code?.toLowerCase().includes(q) || b.slug?.toLowerCase().includes(q);
    const matchesFilter =
      filterPublished === 'all' ||
      (filterPublished === 'published' && b.published) ||
      (filterPublished === 'draft' && !b.published);
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900">Corpuri configurate</h2>
          <p className="text-sm text-stone-500 mt-0.5">{bodies.length} corpuri totale · {bodies.filter(b => b.published).length} publicate</p>
        </div>
        <button
          onClick={() => onNavigate({ page: 'admin-body-configurator' })}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
        >
          <Plus size={15} /> Corp nou
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Caută după nume, cod, slug..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 bg-white"
          />
        </div>
        <div className="flex rounded-xl border border-stone-200 overflow-hidden bg-white text-sm">
          {(['all', 'published', 'draft'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterPublished(f)}
              className={`px-3 py-2 transition-colors ${filterPublished === f ? 'bg-amber-500 text-white font-semibold' : 'text-stone-500 hover:bg-stone-50'}`}
            >
              {f === 'all' ? 'Toate' : f === 'published' ? 'Publicate' : 'Draft'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-400">
          <Box size={40} className="mb-3 opacity-30" />
          <p className="text-sm">Niciun corp găsit</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map(body => {
            const catName = getCategoryName(body.category_id);
            const subName = getSubcategoryName(body.subcategory_id);
            return (
              <div key={body.id} className="bg-white rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group">

                {/* Preview */}
                <div className="h-44 bg-gradient-to-br from-stone-50 to-stone-100 relative">
                  {body.preview_image_url ? (
                    <img
                      src={body.preview_image_url}
                      alt={body.name}
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <MiniPreview config={body as BodyV2Config} />
                  )}
                  {/* Published badge — deasupra preview-ului */}
                  <div className="absolute top-2 left-2 z-10">
                    {body.published
                      ? <span className="flex items-center gap-1 text-[11px] font-semibold bg-green-500 text-white px-2 py-0.5 rounded-full shadow-sm"><Globe size={9} /> Publicat</span>
                      : <span className="flex items-center gap-1 text-[11px] font-semibold bg-stone-200 text-stone-500 px-2 py-0.5 rounded-full"><EyeOff size={9} /> Draft</span>
                    }
                  </div>
                  {/* Hover actions */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 z-10">
                    <button
                      onClick={() => onNavigate({ page: 'admin-body-configurator', adminBodyId: body.id })}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold shadow-lg transition-colors"
                    >
                      <Pencil size={12} /> Editează
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-stone-900 text-sm truncate">{body.name || 'Fără nume'}</h3>
                      {body.code && <p className="text-xs text-stone-400 font-mono mt-0.5">{body.code}</p>}
                    </div>
                    {(body.base_price ?? 0) > 0 && (
                      <span className="text-sm font-bold text-amber-600 shrink-0">{body.base_price} lei</span>
                    )}
                  </div>

                  {/* Dimensions */}
                  <div className="flex items-center gap-1 text-xs text-stone-400 font-mono bg-stone-50 rounded-lg px-2 py-1 w-fit">
                    <span className="text-stone-600 font-semibold">{body.dims?.width_mm}</span>
                    <span>×</span>
                    <span className="text-stone-600 font-semibold">{body.dims?.height_mm}</span>
                    <span>×</span>
                    <span className="text-stone-600 font-semibold">{body.dims?.depth_mm}</span>
                    <span className="text-stone-300 ml-1">mm</span>
                  </div>

                  {/* Category */}
                  {catName && (
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">{catName}</span>
                      {subName && <span className="text-[11px] bg-stone-100 text-stone-500 px-2 py-0.5 rounded-full">{subName}</span>}
                    </div>
                  )}

                  {/* Stock */}
                  {body.published && (
                    <p className="text-xs text-stone-400">Stoc: <span className={`font-semibold ${(body.stock ?? 0) > 0 ? 'text-green-600' : 'text-red-500'}`}>{body.stock ?? 0}</span></p>
                  )}

                  {/* Actions row */}
                  <div className="flex items-center justify-between pt-1 border-t border-stone-50">
                    <button
                      onClick={() => onNavigate({ page: 'admin-body-configurator', adminBodyId: body.id })}
                      className="flex items-center gap-1 text-xs text-amber-600 hover:text-amber-700 font-medium transition-colors"
                    >
                      <Pencil size={11} /> Editează
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDuplicate(body)}
                        className="text-stone-400 hover:text-stone-600 transition-colors p-1"
                        title="Duplică"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(body.id)}
                        className="text-stone-400 hover:text-red-500 transition-colors p-1"
                        title="Șterge"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
