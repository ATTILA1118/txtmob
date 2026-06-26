import { MapPin, Phone, Mail, Clock, Facebook, Instagram } from 'lucide-react';
import { NavigationState } from '../../lib/types';
import { useSiteSettings } from '../../lib/useSiteSettings';

interface FooterProps {
  onNavigate: (state: NavigationState) => void;
}

const INFO_PAGES = [
  { label: 'Despre noi', slug: 'despre-noi' },
  { label: 'Livrare și montaj', slug: 'livrare' },
  { label: 'Garanție', slug: 'garantie' },
  { label: 'Returnare produse', slug: 'returnare' },
  { label: 'GDPR', slug: 'gdpr' },
];

export default function Footer({ onNavigate }: FooterProps) {
  const { get } = useSiteSettings();

  return (
    <footer className="bg-stone-900 text-stone-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="text-2xl font-bold text-white mb-4">
              {get('brand_name', 'MobilaRO').replace(/([A-Z]+)$/, '')}
              <span className="text-amber-400">
                {get('brand_name', 'MobilaRO').match(/([A-Z]+)$/)?.[0] ?? ''}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-stone-400">
              {get('brand_tagline')}
            </p>
            <div className="flex gap-3 mt-6">
              <a
                href={get('contact_facebook', '#')}
                className="w-9 h-9 rounded-full bg-stone-800 flex items-center justify-center text-stone-400 hover:bg-amber-600 hover:text-white transition-colors"
              >
                <Facebook size={16} />
              </a>
              <a
                href={get('contact_instagram', '#')}
                className="w-9 h-9 rounded-full bg-stone-800 flex items-center justify-center text-stone-400 hover:bg-amber-600 hover:text-white transition-colors"
              >
                <Instagram size={16} />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Categorii</h4>
            <ul className="space-y-3">
              {[
                { name: 'Bucătărie', slug: 'bucatarie' },
                { name: 'Dressing', slug: 'dressing' },
                { name: 'Birou', slug: 'birou' },
              ].map(c => (
                <li key={c.slug}>
                  <button
                    onClick={() => onNavigate({ page: 'cabinets', categorySlug: c.slug })}
                    className="text-sm text-stone-400 hover:text-amber-400 transition-colors"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Informații</h4>
            <ul className="space-y-3">
              {INFO_PAGES.map(item => (
                <li key={item.slug}>
                  <button
                    onClick={() => onNavigate({ page: 'page-view', pageSlug: item.slug })}
                    className="text-sm text-stone-400 hover:text-amber-400 transition-colors text-left"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-5 text-sm uppercase tracking-wider">Contact</h4>
            <ul className="space-y-4">
              <li className="flex gap-3 items-start text-sm text-stone-400">
                <MapPin size={15} className="text-amber-400 mt-0.5 shrink-0" />
                {get('contact_address')}
              </li>
              <li className="flex gap-3 items-center text-sm text-stone-400">
                <Phone size={15} className="text-amber-400 shrink-0" />
                {get('contact_phone')}
              </li>
              <li className="flex gap-3 items-center text-sm text-stone-400">
                <Mail size={15} className="text-amber-400 shrink-0" />
                {get('contact_email')}
              </li>
              <li className="flex gap-3 items-start text-sm text-stone-400">
                <Clock size={15} className="text-amber-400 mt-0.5 shrink-0" />
                {get('contact_schedule')}<br />{get('contact_schedule2')}
              </li>
            </ul>
            <button
              onClick={() => onNavigate({ page: 'page-view', pageSlug: 'contact' })}
              className="mt-5 text-sm text-amber-400 hover:text-amber-300 transition-colors"
            >
              Vezi pagina Contact →
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-stone-500">
          <span>&copy; {new Date().getFullYear()} {get('brand_name', 'MobilaRO')}. Toate drepturile rezervate.</span>
          <span>Fabricat cu grijă în România</span>
        </div>
      </div>
    </footer>
  );
}
