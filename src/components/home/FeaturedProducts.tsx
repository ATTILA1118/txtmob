import { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import ProductCard from '../products/ProductCard';
import { Product, NavigationState } from '../../lib/types';

interface FeaturedProductsProps {
  products: Product[];
  onNavigate: (state: NavigationState) => void;
}

export default function FeaturedProducts({ products, onNavigate }: FeaturedProductsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const displayed = products.slice(0, 10);

  function scroll(direction: 'left' | 'right') {
    if (!scrollRef.current) return;
    const amount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
  }

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="text-amber-600 text-sm font-semibold uppercase tracking-widest mb-3">Produse recomandate</p>
            <h2 className="text-4xl font-bold text-stone-900">Cele mai apreciate<br />de clienții noștri</h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate({ page: 'products' })}
              className="hidden sm:flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-amber-600 transition-colors mr-4"
            >
              Toate produsele <ArrowRight size={16} />
            </button>
            <button
              onClick={() => scroll('left')}
              className="w-10 h-10 rounded-full border border-stone-200 bg-white hover:bg-stone-50 hover:border-amber-400 flex items-center justify-center transition-colors shadow-sm"
              aria-label="Inapoi"
            >
              <ChevronLeft size={18} className="text-stone-700" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="w-10 h-10 rounded-full border border-stone-200 bg-white hover:bg-stone-50 hover:border-amber-400 flex items-center justify-center transition-colors shadow-sm"
              aria-label="Inainte"
            >
              <ChevronRight size={18} className="text-stone-700" />
            </button>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex gap-5 overflow-x-auto scroll-smooth pb-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {displayed.map(p => (
            <div key={p.id} className="flex-none w-64 sm:w-72">
              <ProductCard product={p} onNavigate={onNavigate} />
            </div>
          ))}
        </div>

        <div className="mt-8 text-center sm:hidden">
          <button
            onClick={() => onNavigate({ page: 'products' })}
            className="inline-flex items-center gap-2 bg-stone-900 text-white px-6 py-3 rounded-full text-sm font-semibold hover:bg-stone-800 transition-colors"
          >
            Toate produsele <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
