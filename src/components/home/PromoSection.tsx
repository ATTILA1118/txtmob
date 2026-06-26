import { ArrowRight, Award, Leaf, Wrench } from 'lucide-react';
import { NavigationState } from '../../lib/types';
import { useSiteSettings } from '../../lib/useSiteSettings';

interface PromoSectionProps {
  onNavigate: (state: NavigationState) => void;
}

export default function PromoSection({ onNavigate }: PromoSectionProps) {
  const { get } = useSiteSettings();

  const features = [
    { icon: Award, titleKey: 'promo_feat_1_title', descKey: 'promo_feat_1_desc' },
    { icon: Leaf,  titleKey: 'promo_feat_2_title', descKey: 'promo_feat_2_desc' },
    { icon: Wrench,titleKey: 'promo_feat_3_title', descKey: 'promo_feat_3_desc' },
  ];

  return (
    <section className="py-20 bg-teal-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-teal-600 text-sm font-semibold uppercase tracking-widest mb-4">
              {get('promo_eyebrow')}
            </p>
            <h2 className="text-4xl font-bold text-stone-900 mb-6 leading-tight">
              {get('promo_title')}
            </h2>
            <p className="text-stone-600 leading-relaxed mb-8">
              {get('promo_body')}
            </p>
            <div className="space-y-5">
              {features.map(({ icon: Icon, titleKey, descKey }) => (
                <div key={titleKey} className="flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon size={18} className="text-teal-600" />
                  </div>
                  <div>
                    <p className="text-stone-900 font-semibold text-sm mb-0.5">{get(titleKey)}</p>
                    <p className="text-stone-500 text-sm">{get(descKey)}</p>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => onNavigate({ page: 'cabinets' })}
              className="group mt-10 inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-7 py-3.5 rounded-full font-semibold text-sm transition-colors"
            >
              Descoperă colecția <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
          <div className="relative">
            <div className="rounded-2xl overflow-hidden aspect-[4/5]">
              <img
                src="https://images.pexels.com/photos/1743229/pexels-photo-1743229.jpeg"
                alt="Dormitor premium"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-5 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                  <Award size={22} className="text-amber-600" />
                </div>
                <div>
                  <p className="font-bold text-stone-900 text-2xl">3 ani</p>
                  <p className="text-stone-600 text-xs">Garanție inclus</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
