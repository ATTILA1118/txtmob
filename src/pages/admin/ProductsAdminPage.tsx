import { useEffect, useState } from 'react';
import { Plus, Search, CreditCard as Edit2, Trash2, Loader2, Star, Package } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Product, NavigationState } from '../../lib/types';

interface ProductsAdminPageProps {
  onNavigate: (state: NavigationState) => void;
}

export default function ProductsAdminPage({ onNavigate }: ProductsAdminPageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState('');
  const [confirmDelete, setConfirmDelete] = useState('');

  const loadProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*, categories(name)')
      .order('created_at', { ascending: false });
    setProducts(data || []);
    setLoading(false);
  };

  useEffect(() => { loadProducts(); }, []);

  const handleDelete = async (id: string) => {
    if (confirmDelete !== id) {
      setConfirmDelete(id);
      return;
    }
    setDeleting(id);
    await supabase.from('products').delete().eq('id', id);
    await loadProducts();
    setDeleting('');
    setConfirmDelete('');
  };

  const filtered = products.filter(p =>
    !search ||
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.material.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Caută produse..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 bg-white"
          />
        </div>
        <button
          onClick={() => onNavigate({ page: 'admin-product-edit' })}
          className="flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <Plus size={16} /> Adaugă produs
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 size={24} className="animate-spin text-stone-400" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-100 flex flex-col items-center py-16 text-center">
          <Package size={36} className="text-stone-300 mb-3" />
          <p className="text-stone-500 text-sm">Niciun produs găsit</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-0 text-xs font-semibold text-stone-500 uppercase tracking-wide px-5 py-3 border-b border-stone-100 bg-stone-50">
            <span className="w-14" />
            <span>Produs</span>
            <span className="w-24 text-right">Preț</span>
            <span className="w-16 text-center">Stoc</span>
            <span className="w-24 text-right">Acțiuni</span>
          </div>
          <div className="divide-y divide-stone-50">
            {filtered.map(product => (
              <div key={product.id} className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-0 items-center px-5 py-3 hover:bg-stone-50 transition-colors">
                <div className="w-14 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0 mr-4">
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 pr-4">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-stone-900 truncate">{product.name}</p>
                    {product.featured && <Star size={12} className="text-amber-500 fill-amber-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-stone-500 truncate">
                    {(product.categories as { name: string } | undefined)?.name || '–'} · {product.color}
                  </p>
                </div>
                <div className="w-24 text-right">
                  <p className="text-sm font-semibold text-stone-900">{product.price.toLocaleString('ro-RO')} RON</p>
                </div>
                <div className="w-16 text-center">
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                    product.stock === 0 ? 'bg-red-100 text-red-700' :
                    product.stock <= 3 ? 'bg-orange-100 text-orange-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {product.stock}
                  </span>
                </div>
                <div className="w-24 flex items-center justify-end gap-2">
                  <button
                    onClick={() => onNavigate({ page: 'admin-product-edit', adminProductId: product.id })}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    disabled={deleting === product.id}
                    className={`p-1.5 rounded-lg transition-colors ${
                      confirmDelete === product.id
                        ? 'bg-red-100 text-red-600 hover:bg-red-200'
                        : 'text-stone-400 hover:text-red-600 hover:bg-red-50'
                    }`}
                    title={confirmDelete === product.id ? 'Confirma ștergerea' : 'Șterge'}
                  >
                    {deleting === product.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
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
