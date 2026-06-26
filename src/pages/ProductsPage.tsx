import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, ChevronDown, X, Grid2x2, LayoutList } from 'lucide-react';
import ProductCard from '../components/products/ProductCard';
import { supabase } from '../lib/supabase';
import { Product, Category, NavigationState } from '../lib/types';

interface ProductsPageProps {
  onNavigate: (state: NavigationState) => void;
  initialCategory?: string;
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Cele mai noi' },
  { value: 'price_asc', label: 'Preț crescător' },
  { value: 'price_desc', label: 'Preț descrescător' },
  { value: 'rating', label: 'Cele mai apreciate' },
];

export default function ProductsPage({ onNavigate, initialCategory }: ProductsPageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || '');
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);
  const [gridView, setGridView] = useState<'grid' | 'list'>('grid');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => {
      if (data) setCategories(data);
    });
  }, []);

  useEffect(() => {
    setSelectedCategory(initialCategory || '');
  }, [initialCategory]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      let query = supabase.from('products').select('*, categories(name, slug)');

      if (selectedCategory) {
        const cat = categories.find(c => c.slug === selectedCategory);
        if (cat) query = query.eq('category_id', cat.id);
      }

      if (priceRange.min) query = query.gte('price', parseFloat(priceRange.min));
      if (priceRange.max) query = query.lte('price', parseFloat(priceRange.max));

      if (sortBy === 'price_asc') query = query.order('price', { ascending: true });
      else if (sortBy === 'price_desc') query = query.order('price', { ascending: false });
      else if (sortBy === 'rating') query = query.order('rating', { ascending: false });
      else query = query.order('created_at', { ascending: false });

      const { data } = await query;
      let results = data || [];

      if (search.trim()) {
        const q = search.toLowerCase();
        results = results.filter(p =>
          p.name.toLowerCase().includes(q) ||
          p.short_description.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q)
        );
      }

      setProducts(results);
      setLoading(false);
    }
    if (categories.length > 0 || !selectedCategory) {
      load();
    }
  }, [selectedCategory, sortBy, priceRange, search, categories]);

  const currentCategoryName = categories.find(c => c.slug === selectedCategory)?.name;

  return (
    <div className="min-h-screen bg-stone-50 pt-20">
      <div className="bg-white border-b border-stone-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h1 className="text-3xl font-bold text-stone-900">
            {currentCategoryName || 'Toate produsele'}
          </h1>
          <p className="text-stone-500 mt-2">
            {loading ? '...' : `${products.length} produse disponibile`}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className={`lg:w-64 shrink-0 ${showFilters ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white rounded-2xl border border-stone-100 p-5 space-y-6">
              <div>
                <h3 className="font-semibold text-stone-900 mb-3 text-sm uppercase tracking-wide">Categorii</h3>
                <div className="space-y-1.5">
                  <button
                    onClick={() => setSelectedCategory('')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${!selectedCategory ? 'bg-amber-50 text-amber-700 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}
                  >
                    Toate produsele
                  </button>
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${selectedCategory === cat.slug ? 'bg-amber-50 text-amber-700 font-medium' : 'text-stone-600 hover:bg-stone-50'}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-stone-100 pt-5">
                <h3 className="font-semibold text-stone-900 mb-3 text-sm uppercase tracking-wide">Interval de preț</h3>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    placeholder="Min"
                    value={priceRange.min}
                    onChange={e => setPriceRange(p => ({ ...p, min: e.target.value }))}
                    className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                  />
                  <span className="text-stone-400 text-sm">–</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={priceRange.max}
                    onChange={e => setPriceRange(p => ({ ...p, max: e.target.value }))}
                    className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                  />
                </div>
                {(priceRange.min || priceRange.max) && (
                  <button
                    onClick={() => setPriceRange({ min: '', max: '' })}
                    className="mt-2 text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1"
                  >
                    <X size={12} /> Șterge filtrul
                  </button>
                )}
              </div>
            </div>
          </aside>

          <div className="flex-1">
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="Caută produse..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white"
                />
              </div>

              <div className="flex gap-2">
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    className="appearance-none bg-white border border-stone-200 rounded-xl px-4 pr-9 py-2.5 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 cursor-pointer"
                  >
                    {SORT_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
                </div>

                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="lg:hidden flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-4 py-2.5 text-sm text-stone-700 hover:bg-stone-50 transition-colors"
                >
                  <SlidersHorizontal size={15} /> Filtre
                </button>

                <div className="hidden sm:flex items-center gap-1 bg-white border border-stone-200 rounded-xl p-1">
                  <button
                    onClick={() => setGridView('grid')}
                    className={`p-1.5 rounded-lg transition-colors ${gridView === 'grid' ? 'bg-stone-100 text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
                  >
                    <Grid2x2 size={15} />
                  </button>
                  <button
                    onClick={() => setGridView('list')}
                    className={`p-1.5 rounded-lg transition-colors ${gridView === 'list' ? 'bg-stone-100 text-stone-900' : 'text-stone-400 hover:text-stone-600'}`}
                  >
                    <LayoutList size={15} />
                  </button>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl overflow-hidden border border-stone-100 animate-pulse">
                    <div className="aspect-[4/3] bg-stone-200" />
                    <div className="p-4 space-y-3">
                      <div className="h-3 bg-stone-200 rounded w-1/3" />
                      <div className="h-4 bg-stone-200 rounded w-3/4" />
                      <div className="h-3 bg-stone-200 rounded w-full" />
                      <div className="h-6 bg-stone-200 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center mb-4">
                  <Search size={24} className="text-stone-400" />
                </div>
                <h3 className="text-stone-800 font-semibold text-lg mb-2">Niciun produs găsit</h3>
                <p className="text-stone-500 text-sm">Încearcă să modifici filtrele sau termenul de căutare</p>
                <button
                  onClick={() => { setSearch(''); setSelectedCategory(''); setPriceRange({ min: '', max: '' }); }}
                  className="mt-5 text-amber-600 text-sm font-medium hover:text-amber-700"
                >
                  Resetează filtrele
                </button>
              </div>
            ) : (
              <div className={gridView === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'space-y-4'
              }>
                {products.map(p => (
                  <ProductCard key={p.id} product={p} onNavigate={onNavigate} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
