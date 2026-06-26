import { Star, ShoppingCart, Heart } from 'lucide-react';
import { Product, NavigationState } from '../../lib/types';
import { useCart } from '../../context/CartContext';

interface ProductCardProps {
  product: Product;
  onNavigate: (state: NavigationState) => void;
}

export default function ProductCard({ product, onNavigate }: ProductCardProps) {
  const { addToCart } = useCart();
  const discount = product.original_price
    ? Math.round((1 - product.price / product.original_price) * 100)
    : null;

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-stone-100 hover:border-stone-200 hover:shadow-xl transition-all duration-300">
      <div className="relative overflow-hidden bg-stone-100 aspect-[4/3]">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
          onClick={() => onNavigate({ page: 'product-detail', productSlug: product.slug })}
        />
        {discount && (
          <span className="absolute top-3 left-3 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            -{discount}%
          </span>
        )}
        {product.stock <= 3 && product.stock > 0 && (
          <span className="absolute top-3 right-3 bg-orange-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
            Ultimele {product.stock}
          </span>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-white text-stone-800 text-sm font-semibold px-4 py-2 rounded-full">Stoc epuizat</span>
          </div>
        )}
        <button className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-stone-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 shadow-sm">
          <Heart size={15} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); addToCart(product); }}
          disabled={product.stock === 0}
          className="absolute bottom-3 right-3 flex items-center gap-2 bg-amber-600 hover:bg-amber-700 disabled:bg-stone-400 text-white text-xs font-semibold px-3 py-2 rounded-full transition-all duration-200 opacity-0 group-hover:opacity-100 shadow-sm translate-y-2 group-hover:translate-y-0"
        >
          <ShoppingCart size={13} /> Adaugă
        </button>
      </div>

      <div className="p-4">
        <p className="text-xs text-amber-600 font-medium mb-1 uppercase tracking-wide">{product.color}</p>
        <h3
          className="text-stone-900 font-semibold text-sm mb-1 line-clamp-1 cursor-pointer hover:text-amber-600 transition-colors"
          onClick={() => onNavigate({ page: 'product-detail', productSlug: product.slug })}
        >
          {product.name}
        </h3>
        <p className="text-xs text-stone-500 line-clamp-2 mb-3">{product.short_description}</p>

        <div className="flex items-center gap-1 mb-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              size={11}
              className={i < Math.round(product.rating) ? 'text-amber-400 fill-amber-400' : 'text-stone-200 fill-stone-200'}
            />
          ))}
          <span className="text-xs text-stone-500 ml-1">({product.reviews_count})</span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-stone-900">
              {product.price.toLocaleString('ro-RO')} <span className="text-sm font-medium">RON</span>
            </span>
            {product.original_price && (
              <span className="text-xs text-stone-400 line-through ml-2">
                {product.original_price.toLocaleString('ro-RO')} RON
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
