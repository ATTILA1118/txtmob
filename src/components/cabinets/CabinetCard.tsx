import { Box } from 'lucide-react';
import { ShopCabinet, NavigationState } from '../../lib/types';
import BodyV2SketchSVG from './BodyV2SketchSVG';

interface Props {
  cabinet: ShopCabinet;
  onNavigate: (state: NavigationState) => void;
  vatMultiplier?: number;
}

export default function CabinetCard({ cabinet, onNavigate, vatMultiplier = 1.21 }: Props) {
  const hasFront = (cabinet.front_zones ?? []).some(z => z.front_type !== 'open');
  const dims = cabinet.dims
    ? `${cabinet.dims.width_mm}×${cabinet.dims.depth_mm}×${cabinet.dims.height_mm} mm`
    : null;

  return (
    <button
      onClick={() => onNavigate({ page: 'cabinet-detail', cabinetSlug: cabinet.slug })}
      className="group bg-white rounded-2xl overflow-hidden border border-stone-100 hover:border-stone-200 hover:shadow-lg transition-all duration-300 text-left w-full"
    >
      <div className="aspect-[4/3] bg-stone-50 overflow-hidden relative">
        {cabinet.image_mode === 'photo' && cabinet.preview_image_url ? (
          <img
            src={cabinet.preview_image_url}
            alt={cabinet.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : cabinet.dims ? (
          <div className="w-full h-full flex items-center justify-center p-3 group-hover:scale-105 transition-transform duration-500">
            <BodyV2SketchSVG config={cabinet} className="w-full h-full" />
          </div>
        ) : cabinet.preview_image_url ? (
          <img
            src={cabinet.preview_image_url}
            alt={cabinet.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Box size={40} className="text-stone-300" />
          </div>
        )}
        {hasFront && (
          <span className="absolute top-3 left-3 bg-blue-600 text-white text-xs font-semibold px-2.5 py-1 rounded-full">
            Decor front la alegere
          </span>
        )}
        {cabinet.stock === 0 && (
          <span className="absolute top-3 right-3 bg-stone-800/80 text-white text-xs font-medium px-2.5 py-1 rounded-full">
            Stoc epuizat
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <p className="text-xs text-amber-600 font-semibold uppercase tracking-wide">
            {(cabinet.categories as { name: string } | undefined)?.name || ''}
            {(cabinet.subcategories as { name: string } | undefined)?.name
              ? ` · ${(cabinet.subcategories as { name: string }).name}`
              : ''}
          </p>
        </div>
        <h3 className="font-semibold text-stone-900 text-sm leading-snug mb-1 group-hover:text-amber-700 transition-colors line-clamp-2">
          {cabinet.name}
        </h3>
        {dims && <p className="text-xs text-stone-400 mb-3">{dims}</p>}

        <div className="flex items-baseline gap-1.5 mt-auto">
          <span className="text-lg font-bold text-stone-900">{(Math.round(cabinet.base_price * vatMultiplier * 100) / 100).toLocaleString('ro-RO')}</span>
          <span className="text-sm text-stone-500">RON</span>
          {hasFront && <span className="text-xs text-stone-400">+ front</span>}
        </div>
      </div>
    </button>
  );
}
