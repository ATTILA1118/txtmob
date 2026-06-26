import { ArrowRight } from 'lucide-react';
import { Category, NavigationState } from '../../lib/types';

interface CategoriesProps {
  categories: Category[];
  onNavigate: (state: NavigationState) => void;
}

export default function Categories({ categories, onNavigate }: CategoriesProps) {
  return (
    <section className="py-20 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="text-amber-600 text-sm font-semibold uppercase tracking-widest mb-3">Categorii</p>
            <h2 className="text-4xl font-bold text-stone-900">Mobilă pentru<br />fiecare cameră</h2>
          </div>
          <button
            onClick={() => onNavigate({ page: 'products' })}
            className="hidden sm:flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-amber-600 transition-colors"
          >
            Vezi toate <ArrowRight size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat, i) => (
            <button
              key={cat.id}
              onClick={() => onNavigate({ page: 'products', categorySlug: cat.slug })}
              className={`group relative overflow-hidden rounded-2xl cursor-pointer ${i === 0 ? 'row-span-2 col-span-1' : ''}`}
              style={{ minHeight: i === 0 ? '400px' : '190px' }}
            >
              <img
                src={cat.image_url}
                alt={cat.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-900/80 via-stone-900/20 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-5">
                <h3 className="text-white font-bold text-xl mb-1">{cat.name}</h3>
                <p className="text-white/70 text-xs line-clamp-1 mb-3">{cat.description}</p>
                <span className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-semibold group-hover:gap-2.5 transition-all duration-200">
                  Explorează <ArrowRight size={12} />
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 text-center sm:hidden">
          <button
            onClick={() => onNavigate({ page: 'products' })}
            className="inline-flex items-center gap-2 text-sm font-medium text-amber-600 hover:text-amber-700 transition-colors"
          >
            Vezi toate categoriile <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
