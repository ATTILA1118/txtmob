import { ArrowRight, Truck, Shield, MessageCircle } from 'lucide-react';
import { NavigationState } from '../../lib/types';
import { useSiteSettings } from '../../lib/useSiteSettings';

interface HeroProps {
  onNavigate: (state: NavigationState) => void;
}

export default function Hero({ onNavigate }: HeroProps) {
  const { get } = useSiteSettings();

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(https://images.pexels.com/photos/3214064/pexels-photo-3214064.jpeg)' }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-900/60 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.15] mb-6">
            {get('hero_title_1')}{' '}
            <span className="text-amber-400">{get('hero_title_accent')}</span>{' '}
            {get('hero_title_2')}
          </h1>
          <p className="text-lg text-stone-300 leading-relaxed mb-10 max-w-xl">
            {get('hero_subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => onNavigate({ page: 'cabinets' })}
              className="group flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-8 py-4 rounded-full font-semibold text-sm transition-all duration-200 shadow-lg shadow-amber-900/30"
            >
              Explorează produsele
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => onNavigate({ page: 'cabinets', categorySlug: 'bucatarie' })}
              className="flex items-center justify-center gap-2 border border-white/30 hover:bg-white/10 text-white px-6 py-4 rounded-full font-semibold text-sm transition-all duration-200 backdrop-blur-sm"
            >
              Bucătărie
            </button>
            <button
              onClick={() => onNavigate({ page: 'cabinets', categorySlug: 'dressing' })}
              className="flex items-center justify-center gap-2 border border-white/30 hover:bg-white/10 text-white px-6 py-4 rounded-full font-semibold text-sm transition-all duration-200 backdrop-blur-sm"
            >
              Dressing
            </button>
            <button
              onClick={() => onNavigate({ page: 'cabinets', categorySlug: 'birou' })}
              className="flex items-center justify-center gap-2 border border-white/30 hover:bg-white/10 text-white px-6 py-4 rounded-full font-semibold text-sm transition-all duration-200 backdrop-blur-sm"
            >
              Birou
            </button>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-stone-950/80 to-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl">
            <div className="flex items-center gap-3 text-white/80">
              <div className="w-10 h-10 rounded-full bg-amber-600/30 flex items-center justify-center shrink-0">
                <Truck size={18} className="text-amber-300" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">{get('hero_badge_1_title')}</p>
                <p className="text-xs text-white/60">{get('hero_badge_1_sub')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/80">
              <div className="w-10 h-10 rounded-full bg-amber-600/30 flex items-center justify-center shrink-0">
                <Shield size={18} className="text-amber-300" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">{get('hero_badge_2_title')}</p>
                <p className="text-xs text-white/60">{get('hero_badge_2_sub')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/80">
              <div className="w-10 h-10 rounded-full bg-amber-600/30 flex items-center justify-center shrink-0">
                <MessageCircle size={18} className="text-amber-300" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">{get('hero_badge_3_title')}</p>
                <p className="text-xs text-white/60">{get('hero_badge_3_sub')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
