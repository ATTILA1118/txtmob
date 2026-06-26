import { useEffect, useState } from 'react';
import { Star, ShoppingCart, Heart, ChevronLeft, Truck, Shield, Check, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Product, NavigationState } from '../lib/types';
import { useCart } from '../context/CartContext';
import ProductCard from '../components/products/ProductCard';

interface ProductDetailPageProps {
  productSlug: string;
  onNavigate: (state: NavigationState) => void;
}

export default function ProductDetailPage({ productSlug, onNavigate }: ProductDetailPageProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await supabase
        .from('products')
        .select('*, categories(name, slug)')
        .eq('slug', productSlug)
        .maybeSingle();

      if (data) {
        setProduct(data);
        setSelectedImage(0);

        const { data: rel } = await supabase
          .from('products')
          .select('*')
          .eq('category_id', data.category_id)
          .neq('id', data.id)
          .limit(4);
        setRelated(rel || []);
      }
      setLoading(false);
    }
    load();
  }, [productSlug]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [productSlug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 flex items-center justify-center">
        <div className="w-12 h-12 border-[3px] border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-stone-900 mb-4">Produsul nu a fost găsit</h2>
        <button onClick={() => onNavigate({ page: 'products' })} className="text-amber-600 hover:underline">
          Înapoi la produse
        </button>
      </div>
    );
  }

  const discount = product.original_price
    ? Math.round((1 - product.price / product.original_price) * 100)
    : null;
  const images = [product.image_url, ...(product.gallery || []).filter(img => img !== product.image_url)];

  return (
    <div className="min-h-screen bg-stone-50 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <nav className="flex items-center gap-2 text-sm text-stone-500 mb-8">
          <button onClick={() => onNavigate({ page: 'home' })} className="hover:text-amber-600 transition-colors">Acasă</button>
          <span>/</span>
          <button onClick={() => onNavigate({ page: 'products' })} className="hover:text-amber-600 transition-colors">Produse</button>
          {product.categories && (
            <>
              <span>/</span>
              <button
                onClick={() => onNavigate({ page: 'products', categorySlug: (product.categories as { slug: string }).slug })}
                className="hover:text-amber-600 transition-colors capitalize"
              >
                {(product.categories as { name: string }).name}
              </button>
            </>
          )}
          <span>/</span>
          <span className="text-stone-900 font-medium truncate">{product.name}</span>
        </nav>

        <button
          onClick={() => onNavigate({ page: 'products' })}
          className="flex items-center gap-1.5 text-stone-600 hover:text-amber-600 transition-colors text-sm font-medium mb-8"
        >
          <ChevronLeft size={16} /> Înapoi la produse
        </button>

        <div className="grid lg:grid-cols-2 gap-12">
          <div>
            <div className="relative rounded-2xl overflow-hidden bg-stone-100 aspect-square mb-4">
              <img
                key={images[selectedImage] || product.image_url}
                src={images[selectedImage] || product.image_url}
                alt={product.name}
                className="w-full h-full object-cover transition-opacity duration-300"
              />
              {discount && (
                <span className="absolute top-4 left-4 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full">
                  -{discount}%
                </span>
              )}
              <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center text-stone-400 hover:text-red-500 transition-colors shadow-sm">
                <Heart size={18} />
              </button>
              {images.length > 1 && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(i)}
                      className={`h-2 rounded-full transition-all ${selectedImage === i ? 'bg-amber-500 w-4' : 'w-2 bg-white/70 hover:bg-white'}`}
                    />
                  ))}
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImage(i)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${selectedImage === i ? 'border-amber-600 shadow-md scale-105' : 'border-transparent hover:border-stone-300'}`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            {product.categories && (
              <p className="text-amber-600 text-sm font-semibold uppercase tracking-wider mb-2">
                {(product.categories as { name: string }).name}
              </p>
            )}
            <h1 className="text-3xl lg:text-4xl font-bold text-stone-900 mb-4">{product.name}</h1>

            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={16} className={i < Math.round(product.rating) ? 'text-amber-400 fill-amber-400' : 'text-stone-200 fill-stone-200'} />
                ))}
              </div>
              <span className="text-stone-600 text-sm">{product.rating} ({product.reviews_count} recenzii)</span>
            </div>

            <div className="flex items-baseline gap-3 mb-6">
              <span className="text-4xl font-bold text-stone-900">{product.price.toLocaleString('ro-RO')}</span>
              <span className="text-xl text-stone-600">RON</span>
              {product.original_price && (
                <span className="text-lg text-stone-400 line-through">{product.original_price.toLocaleString('ro-RO')} RON</span>
              )}
            </div>

            <p className="text-stone-600 leading-relaxed mb-8">{product.description}</p>

            <div className="grid grid-cols-2 gap-4 mb-8">
              {[
                { label: 'Material', value: product.material },
                { label: 'Culoare', value: product.color },
                { label: 'Dimensiuni', value: product.dimensions ? `${product.dimensions.width}×${product.dimensions.depth}×${product.dimensions.height} cm` : '–' },
                { label: 'Disponibilitate', value: product.stock > 0 ? `${product.stock} în stoc` : 'Stoc epuizat' },
              ].map(({ label, value }) => (
                <div key={label} className="bg-stone-50 rounded-xl p-3.5">
                  <p className="text-xs text-stone-500 mb-1">{label}</p>
                  <p className="text-sm font-semibold text-stone-800">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-white">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-stone-500 hover:bg-stone-50 transition-colors text-lg font-medium"
                >
                  −
                </button>
                <span className="w-12 text-center font-semibold text-stone-900">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(product.stock, q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-stone-500 hover:bg-stone-50 transition-colors text-lg font-medium"
                >
                  +
                </button>
              </div>
              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold text-sm transition-all ${
                  added
                    ? 'bg-green-600 text-white'
                    : product.stock === 0
                    ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                }`}
              >
                {added ? <><Check size={18} /> Adăugat!</> : <><ShoppingCart size={18} /> Adaugă în coș</>}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-6 border-t border-stone-100">
              {[
                { icon: Truck, title: 'Livrare gratuită', desc: 'Comenzi +1000 RON' },
                { icon: Shield, title: 'Garanție 3 ani', desc: 'Certificat inclus' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="text-center">
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center mx-auto mb-2">
                    <Icon size={17} className="text-amber-600" />
                  </div>
                  <p className="text-xs font-semibold text-stone-800">{title}</p>
                  <p className="text-xs text-stone-500">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-20">
            <div className="flex items-center gap-3 mb-8">
              <Package size={20} className="text-amber-600" />
              <h2 className="text-2xl font-bold text-stone-900">Produse similare</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map(p => (
                <ProductCard key={p.id} product={p} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
