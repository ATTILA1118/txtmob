import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X, Box } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ShopCabinet, Category, Subcategory, NavigationState } from '../lib/types';
import CabinetCard from '../components/cabinets/CabinetCard';

interface Props {
  onNavigate: (state: NavigationState) => void;
  initialCategory?: string;
  initialSubcategory?: string;
}

export default function CabinetsPage({ onNavigate, initialCategory, initialSubcategory }: Props) {
  const [cabinets, setCabinets] = useState<ShopCabinet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || '');
  const [selectedSubcategory, setSelectedSubcategory] = useState(initialSubcategory || '');
  const [showFilters, setShowFilters] = useState(false);
  const [vatMultiplier, setVatMultiplier] = useState(1.21);

  useEffect(() => {
    Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('subcategories').select('*').order('sort_order').order('name'),
      supabase.from('price_calculator_settings').select('key,value').eq('key', 'vat_percent'),
    ]).then(([{ data: cats }, { data: subs }, { data: vatRows }]) => {
      setCategories(cats || []);
      setSubcategories(subs || []);
      const vatPct = parseFloat(vatRows?.[0]?.value ?? '21') || 21;
      setVatMultiplier(1 + vatPct / 100);
    });
  }, []);

  useEffect(() => {
    setSelectedCategory(initialCategory || '');
    setSelectedSubcategory(initialSubcategory || '');
  }, [initialCategory, initialSubcategory]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      let query = supabase
        .from('body_configs_v2')
        .select('*, categories(id, name, slug), subcategories(id, name, slug)')
        .eq('published', true)
        .order('created_at', { ascending: false });

      if (selectedCategory) {
        const cat = categories.find(c => c.slug === selectedCategory);
        if (cat) query = query.eq('category_id', cat.id);
      }
      if (selectedSubcategory) {
        const sub = subcategories.find(s => s.slug === selectedSubcategory);
        if (sub) query = query.eq('subcategory_id', sub.id);
      }

      const { data } = await query;
      let results = (data || []) as ShopCabinet[];
      if (search.trim()) {
        const q = search.toLowerCase();
        results = results.filter(c =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
        );
      }
      setCabinets(results);
      setLoading(false);
    };

    if (categories.length > 0 || !selectedCategory) load();
  }, [selectedCategory, selectedSubcategory, search, categories, subcategories]);

  const visibleSubcategories = selectedCategory
    ? subcategories.filter(s => {
        const cat = categories.find(c => c.slug === selectedCategory);
        return cat ? s.category_id === cat.id : false;
      })
    : subcategories;

  const currentCategoryName = categories.find(c => c.slug === selectedCategory)?.name;
  const currentSubcategoryName = subcategories.find(s => s.slug === selectedSubcategory)?.name;

  const handleCategorySelect = (slug: string) => {
    setSelectedCategory(slug);
    setSelectedSubcategory('');
  };

  return (
    <div className="min-h-screen bg-stone-50 pt-20">
      <div className="bg-white border-b border-stone-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-amber-600 text-sm font-semibold uppercase tracking-wider mb-2">Mobilă Modulară</p>
          <h1 className="text-3xl font-bold text-stone-900">
            {currentSubcategoryName || currentCategoryName || 'Corpuri Modulare'}
          </h1>
          <p className="text-stone-500 mt-2">
            {loading ? '...' : `${cabinets.length} corpuri disponibile`}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className={`lg:w-64 shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-6">
              <div>
                <h3 className="font-semibold text-stone-900 mb-3 text-sm uppercase tracking-wide">Tip mobilă</h3>
                <div className="space-y-1.5">
                  <button
                    onClick={() => handleCategorySelect('')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${!selectedCategory ? 'bg-amber-50 text-amber-700 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}
                  >
                    Toate
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat.slug)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${selectedCategory === cat.slug ? 'bg-amber-50 text-amber-700 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {visibleSubcategories.length > 0 && (
                <div className="border-t border-stone-100 pt-5">
                  <h3 className="font-semibold text-stone-900 mb-3 text-sm uppercase tracking-wide">Subcategorie</h3>
                  <div className="space-y-1.5">
                    <button
                      onClick={() => setSelectedSubcategory('')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${!selectedSubcategory ? 'bg-amber-50 text-amber-700 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}
                    >
                      Toate
                    </button>
                    {visibleSubcategories.map(s => (
                      <button
                        key={s.id}
                        onClick={() => setSelectedSubcategory(s.slug)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${selectedSubcategory === s.slug ? 'bg-amber-50 text-amber-700 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          <div className="flex-1">
            <div className="flex gap-3 mb-6">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="Caută corpuri..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                    <X size={14} />
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <SlidersHorizontal size={15} /> Filtre
              </button>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl overflow-hidden border border-stone-100 animate-pulse">
                    <div className="aspect-[4/3] bg-stone-200" />
                    <div className="p-4 space-y-3">
                      <div className="h-3 bg-stone-200 rounded w-1/3" />
                      <div className="h-4 bg-stone-200 rounded w-3/4" />
                      <div className="h-6 bg-stone-200 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : cabinets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center mb-4">
                  <Box size={24} className="text-stone-400" />
                </div>
                <h3 className="text-stone-800 font-semibold text-lg mb-2">Niciun corp găsit</h3>
                <p className="text-stone-500 text-sm">Încearcă să modifici filtrele sau termenul de căutare</p>
                <button
                  onClick={() => { setSearch(''); setSelectedCategory(''); setSelectedSubcategory(''); }}
                  className="mt-5 text-amber-600 text-sm font-medium hover:text-amber-700"
                >
                  Resetează filtrele
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {cabinets.map(c => (
                  <CabinetCard key={c.id} cabinet={c} onNavigate={onNavigate} vatMultiplier={vatMultiplier} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
