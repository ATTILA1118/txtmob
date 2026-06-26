import { useEffect, useState, useRef, Suspense } from 'react';
import {
  ChevronLeft, Truck, Shield, Info, Check, Box, Palette, RotateCcw,
  Layers, Image as ImageIcon, Monitor, PenTool, X, Search, ChevronRight,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  ShopCabinet, Material, NavigationState,
  calcShopCabinetFrontAreaM2, calcShopFrontPrice,
  FrontPricingSettings, CorpPricingSettings,
} from '../lib/types';
import { useMaterialPreference } from '../context/MaterialPreferenceContext';
import { useCart } from '../context/CartContext';
import { getSwatchUrl, getMediumUrl } from '../lib/imageUtils';
import { useMaterialColor } from '../lib/colorUtils';
import BodyV2Viewport from '../components/bodyconfigurator/BodyV2Viewport';
import BodyV2SketchSVG from '../components/cabinets/BodyV2SketchSVG';

interface Props {
  cabinetSlug: string;
  onNavigate: (state: NavigationState) => void;
}

// ─── Material Picker Modal ─────────────────────────────────────────────────────

function MaterialPickerModal({
  title,
  materials,
  selected,
  onSelect,
  onClose,
  loading,
}: {
  title: string;
  materials: Material[];
  selected: Material | null;
  onSelect: (mat: Material) => void;
  onClose: () => void;
  loading: boolean;
}) {
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  // close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const filtered = materials.filter(m => {
    const q = search.toLowerCase();
    return !q || m.name.toLowerCase().includes(q) || m.color_name.toLowerCase().includes(q) || (m.code ?? '').toLowerCase().includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      {/* Sheet */}
      <div className="relative bg-white w-full sm:max-w-2xl sm:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-stone-100">
          <h2 className="text-base font-bold text-stone-900">{title}</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center transition-colors">
            <X size={15} className="text-stone-600" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-stone-100">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              ref={searchRef}
              type="text"
              placeholder="Caută după cod, culoare..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-stone-50"
            />
          </div>
        </div>

        {/* Grid */}
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-stone-400 py-16 text-sm">Niciun material găsit</p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {filtered.map(mat => {
                const isSelected = selected?.id === mat.id;
                return (
                  <button
                    key={mat.id}
                    onClick={() => { onSelect(mat); onClose(); }}
                    className={`relative rounded-xl border-2 overflow-hidden transition-all text-left flex flex-col group ${
                      isSelected
                        ? 'border-amber-600 shadow-md'
                        : 'border-stone-200 hover:border-amber-400 hover:shadow-sm'
                    }`}
                  >
                    <div className="w-full aspect-square relative">
                      {mat.image_url ? (
                        <img
                          src={getSwatchUrl(mat.image_url)}
                          alt={mat.color_name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                          onError={e => (e.currentTarget.style.display = 'none')}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-stone-100 to-stone-300" />
                      )}
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-600 flex items-center justify-center shadow">
                          <Check size={11} className="text-white" />
                        </div>
                      )}
                    </div>
                    <div className={`px-2 py-1.5 ${isSelected ? 'bg-amber-50' : 'bg-white group-hover:bg-stone-50'}`}>
                      <p className="text-[11px] font-bold text-stone-700 leading-tight truncate">{mat.code}</p>
                      <p className="text-[10px] text-stone-400 leading-tight truncate">{mat.color_name}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-stone-100 flex items-center justify-between">
          <p className="text-xs text-stone-400">{filtered.length} materiale disponibile</p>
          <button onClick={onClose} className="text-sm text-stone-500 hover:text-stone-700 font-medium">Închide</button>
        </div>
      </div>
    </div>
  );
}

// ─── Selected Material Chip ────────────────────────────────────────────────────

function MaterialChip({
  mat,
  placeholder,
  onClick,
}: {
  mat: Material | null;
  placeholder: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 mt-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all group ${
        mat
          ? 'border-stone-200 bg-stone-50 text-stone-700 hover:border-amber-400 hover:bg-amber-50'
          : 'border-dashed border-amber-400 bg-amber-50/50 text-amber-600 hover:bg-amber-50'
      }`}
    >
      {mat?.image_url && (
        <img
          src={getSwatchUrl(mat.image_url)}
          alt={mat.color_name}
          className="w-5 h-5 rounded object-cover border border-stone-200"
          onError={e => (e.currentTarget.style.display = 'none')}
        />
      )}
      <span className="truncate">
        {mat ? mat.name : placeholder}
      </span>
      <ChevronRight size={11} className="shrink-0 text-stone-400 group-hover:text-amber-500 transition-colors" />
    </button>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function CabinetDetailPage({ cabinetSlug, onNavigate }: Props) {
  const { preference, setCorpPreference, setFrontPreference } = useMaterialPreference();
  const { addCabinetToCart } = useCart();

  const [cabinet, setCabinet] = useState<ShopCabinet | null>(null);
  const [relatedCabinets, setRelatedCabinets] = useState<ShopCabinet[]>([]);
  const [loading, setLoading] = useState(true);

  // Materials loaded lazily when modal opens
  const [corpMaterials, setCorpMaterials] = useState<Material[]>([]);
  const [frontMaterials, setFrontMaterials] = useState<Material[]>([]);
  const [matsLoaded, setMatsLoaded] = useState(false);
  const [matsLoading, setMatsLoading] = useState(false);

  const [selectedCorpMat, setSelectedCorpMat] = useState<Material | null>(null);
  const [selectedFrontMat, setSelectedFrontMat] = useState<Material | null>(null);
  const [withFront, setWithFront] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | 'sketch' | 'foto'>('3d');
  const [frontPricingSettings, setFrontPricingSettings] = useState<FrontPricingSettings | null>(null);
  const [corpPricingSettings, setCorpPricingSettings] = useState<CorpPricingSettings | null>(null);
  const [vatMultiplier, setVatMultiplier] = useState(1.21);

  // Modal state
  const [pickerOpen, setPickerOpen] = useState<'corp' | 'front' | null>(null);

  const corpColor = useMaterialColor(selectedCorpMat, '#e8e0d8');
  const rawFrontColor = useMaterialColor(selectedFrontMat, '#f0c98a');
  const frontColor = withFront ? rawFrontColor : undefined;

  // Load cabinet + pricing settings + corp materials (corp list is small, needed immediately)
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [{ data: cab }, { data: priceRows }, { data: edgeRows }, { data: corpMats }, { data: hdfMats }] = await Promise.all([
        supabase
          .from('body_configs_v2')
          .select('*, categories(id, name, slug), subcategories(id, name, slug)')
          .eq('slug', cabinetSlug)
          .eq('published', true)
          .maybeSingle(),
        supabase.from('price_calculator_settings').select('key,value'),
        supabase.from('edgeband_prices').select('id,price_per_ml'),
        supabase.from('materials').select('*').eq('in_stock', true).in('type', ['corp', 'both']).order('sort_order').order('name'),
        supabase.from('materials').select('*').eq('in_stock', true).eq('type', 'hdf').limit(1),
      ]);

      if (cab) {
        setCabinet(cab as ShopCabinet);
        if (cab.category_id) {
          const { data: related } = await supabase
            .from('body_configs_v2')
            .select('*, categories(id, name, slug), subcategories(id, name, slug)')
            .eq('published', true)
            .eq('category_id', cab.category_id)
            .neq('id', cab.id)
            .limit(4);
          setRelatedCabinets((related || []) as ShopCabinet[]);
        }
      }

      // Corp materials — small list, loaded upfront so we know if choice is fixed
      const loadedCorpMats = corpMats || [];
      setCorpMaterials(loadedCorpMats);
      const prefSnap = preference;
      const suggestedCorp = prefSnap.corpMaterial
        ? loadedCorpMats.find(m => m.id === prefSnap.corpMaterial!.id) ?? loadedCorpMats[0] ?? null
        : loadedCorpMats[0] ?? null;
      setSelectedCorpMat(suggestedCorp);
      if (suggestedCorp) setCorpPreference(suggestedCorp);

      if (priceRows && edgeRows) {
        const get = (key: string) => parseFloat(priceRows.find(r => r.key === key)?.value ?? '0') || 0;
        const vatPct = get('vat_percent') || 21;
        setVatMultiplier(1 + vatPct / 100);
        const edgeMap = Object.fromEntries(edgeRows.map(r => [r.id, parseFloat(r.price_per_ml) || 0]));
        const edgePrices = {
          corp_uni:    edgeMap['corp_uni']    ?? 0,
          corp_decor:  edgeMap['corp_decor']  ?? 0,
          front_uni:   edgeMap['front_uni']   ?? 0,
          front_decor: edgeMap['front_decor'] ?? 0,
        };
        setFrontPricingSettings({
          edgebandPrices: edgePrices,
          labor: {
            front_labor_debitare_ml: get('front_labor_debitare_ml'),
            front_labor_cantuire_ml: get('front_labor_cantuire_ml'),
            front_labor_cnc_gaura:   get('front_labor_cnc_gaura'),
            front_labor_altele:      get('front_labor_altele'),
            front_adaos_percent:     get('front_adaos_percent'),
          },
        });
        setCorpPricingSettings({
          edgebandPrices: edgePrices,
          labor: {
            corp_labor_debitare_ml: get('corp_labor_debitare_ml'),
            corp_labor_cantuire_ml: get('corp_labor_cantuire_ml'),
            corp_labor_altele:      get('corp_labor_altele'),
            corp_adaos_percent:     get('corp_adaos_percent'),
          },
          hdfMaterial: (hdfMats && hdfMats.length > 0) ? hdfMats[0] as Material : null,
        });
      }

      setLoading(false);
    };
    load();
  }, [cabinetSlug]);

  // Lazy load FRONT materials when modal opens for the first time
  const loadMaterials = async () => {
    if (matsLoaded || matsLoading) return;
    setMatsLoading(true);
    const { data: mats } = await supabase
      .from('materials')
      .select('*')
      .eq('in_stock', true)
      .in('type', ['front', 'both'])
      .order('sort_order')
      .order('name');

    const frontMats = mats || [];
    setFrontMaterials(frontMats);

    // Restore front preference
    const prefSnap = preference;
    if (!selectedFrontMat && prefSnap.frontMaterial) {
      const suggested = frontMats.find(m => m.id === prefSnap.frontMaterial!.id) ?? null;
      setSelectedFrontMat(suggested);
      if (suggested) {
        setWithFront(prefSnap.withFront);
        setFrontPreference(suggested, prefSnap.withFront);
      }
    }

    setMatsLoaded(true);
    setMatsLoading(false);
  };

  const openPicker = async (zone: 'corp' | 'front') => {
    await loadMaterials();
    setPickerOpen(zone);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 flex items-center justify-center">
        <div className="w-12 h-12 border-[3px] border-amber-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!cabinet) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-stone-900 mb-4">Corpul nu a fost găsit</h2>
        <button onClick={() => onNavigate({ page: 'cabinets' })} className="text-amber-600 hover:underline">
          Înapoi la corpuri
        </button>
      </div>
    );
  }

  const totalFrontAreaM2 = calcShopCabinetFrontAreaM2(cabinet);
  const hasFront = totalFrontAreaM2 > 0 || (cabinet.front_zones ?? []).some(z => z.front_type !== 'open');

  // NET prices (stored in DB)
  const corpCostNet = cabinet.base_price;
  const frontCostNet = hasFront && selectedFrontMat && withFront
    ? calcShopFrontPrice(cabinet, selectedFrontMat, frontPricingSettings)
    : null;
  const totalPriceNet = Math.round((corpCostNet + (frontCostNet ?? 0)) * 100) / 100;

  // GROSS prices (with TVA) — displayed in shop
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const corpCost  = r2(corpCostNet * vatMultiplier);
  const frontCost = frontCostNet !== null ? r2(frontCostNet * vatMultiplier) : null;
  const totalPrice = r2(totalPriceNet * vatMultiplier);

  const frontsCount = (cabinet.front_zones ?? []).filter(z => z.front_type !== 'open').length || (hasFront ? 1 : 0);
  const dims = cabinet.dims
    ? `${cabinet.dims.width_mm} × ${cabinet.dims.depth_mm} × ${cabinet.dims.height_mm} mm`
    : null;
  const hasPhoto = !!cabinet.preview_image_url;

  const handleCorpSelect = (mat: Material) => {
    setSelectedCorpMat(mat);
    setCorpPreference(mat);
  };

  const handleFrontSelect = (mat: Material) => {
    setSelectedFrontMat(mat);
    if (!withFront) {
      setWithFront(true);
      setFrontPreference(mat, true);
    } else {
      setFrontPreference(mat, true);
    }
  };

  const handleWithFrontChange = (val: boolean) => {
    setWithFront(val);
    setFrontPreference(selectedFrontMat, val);
  };

  const handleAddToCart = () => {
    if (!cabinet) return;
    setCorpPreference(selectedCorpMat);
    setFrontPreference(selectedFrontMat, withFront);
    addCabinetToCart(cabinet, quantity, selectedCorpMat, selectedFrontMat, withFront, totalPrice);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="min-h-screen bg-stone-50 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-stone-500 mb-6 flex-wrap">
          <button onClick={() => onNavigate({ page: 'home' })} className="hover:text-amber-600 transition-colors">Acasă</button>
          <span>/</span>
          <button onClick={() => onNavigate({ page: 'cabinets' })} className="hover:text-amber-600 transition-colors">Corpuri modulare</button>
          {cabinet.categories && (
            <>
              <span>/</span>
              <button
                onClick={() => onNavigate({ page: 'cabinets', categorySlug: (cabinet.categories as { slug: string }).slug })}
                className="hover:text-amber-600 transition-colors"
              >
                {(cabinet.categories as { name: string }).name}
              </button>
            </>
          )}
          <span>/</span>
          <span className="text-stone-900 font-medium truncate">{cabinet.name}</span>
        </nav>

        <button
          onClick={() => onNavigate({ page: 'cabinets' })}
          className="flex items-center gap-1.5 text-stone-600 hover:text-amber-600 transition-colors text-sm font-medium mb-8"
        >
          <ChevronLeft size={16} /> Înapoi la corpuri
        </button>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Left: 3D viewport / photo */}
          <div>
            <div className="flex items-center gap-1 mb-3 bg-stone-100 rounded-xl p-1 w-fit">
              <button
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === '3d' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
              >
                <Monitor size={14} /> Vedere 3D
              </button>
              <button
                onClick={() => setViewMode('sketch')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'sketch' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
              >
                <PenTool size={14} /> Schiță
              </button>
              {hasPhoto && (
                <button
                  onClick={() => setViewMode('foto')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${viewMode === 'foto' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
                >
                  <ImageIcon size={14} /> Fotografie
                </button>
              )}
            </div>

            {viewMode === '3d' && (
              <div className="rounded-2xl overflow-hidden bg-[#f8f7f5] border border-stone-200" style={{ height: 420 }}>
                <Suspense fallback={<div className="w-full h-full flex items-center justify-center"><div className="w-10 h-10 border-[3px] border-amber-600 border-t-transparent rounded-full animate-spin" /></div>}>
                  <BodyV2Viewport
                    config={cabinet}
                    explode={false}
                    corpColor={corpColor}
                    frontColor={frontColor}
                    corpTextureUrl={selectedCorpMat?.image_url ? getMediumUrl(selectedCorpMat.image_url) : undefined}
                    frontTextureUrl={withFront && selectedFrontMat?.image_url ? getMediumUrl(selectedFrontMat.image_url) : undefined}
                  />
                </Suspense>
              </div>
            )}

            {viewMode === 'sketch' && (
              <div className="rounded-2xl overflow-hidden bg-[#f8f7f5] border border-stone-200" style={{ height: 420 }}>
                <BodyV2SketchSVG config={cabinet} corpColor={corpColor} frontColor={frontColor} className="w-full h-full" />
              </div>
            )}

            {viewMode === 'foto' && (
              <div className="rounded-2xl overflow-hidden bg-stone-100 aspect-square">
                <img src={cabinet.preview_image_url} alt={cabinet.name} className="w-full h-full object-cover" />
              </div>
            )}

            {dims && (
              <div className="mt-3 flex items-center gap-2">
                <Layers size={13} className="text-stone-400" />
                <span className="text-xs text-stone-500">{dims}</span>
              </div>
            )}
          </div>

          {/* Right: info + cart */}
          <div>
            {cabinet.categories && (
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <p className="text-amber-600 text-sm font-semibold uppercase tracking-wider">
                  {(cabinet.categories as { name: string }).name}
                </p>
                {cabinet.subcategories && (
                  <span className="text-xs bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">
                    {(cabinet.subcategories as { name: string }).name}
                  </span>
                )}
              </div>
            )}

            <h1 className="text-3xl lg:text-4xl font-bold text-stone-900 mb-1">{cabinet.name}</h1>
            {cabinet.code && <p className="text-sm text-stone-400 mb-4">Cod: {cabinet.code}</p>}

            {cabinet.description && (
              <p className="text-stone-600 leading-relaxed mb-6">{cabinet.description}</p>
            )}

            {/* Price breakdown */}
            <div className="flex flex-col gap-2 mb-6">
              {/* Corp row */}
              <div className="bg-stone-50 rounded-xl px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-stone-500">Preț corp</p>
                  <p className="text-sm font-semibold text-stone-800">{corpCost.toLocaleString('ro-RO')} RON</p>
                </div>
                {corpMaterials.length <= 1 && selectedCorpMat ? (
                  <div className="flex items-center gap-2 mt-1.5">
                    {selectedCorpMat.image_url && (
                      <img
                        src={getSwatchUrl(selectedCorpMat.image_url)}
                        alt={selectedCorpMat.color_name}
                        className="w-5 h-5 rounded object-cover border border-stone-200"
                        onError={e => (e.currentTarget.style.display = 'none')}
                      />
                    )}
                    <span className="text-xs text-stone-600 font-medium">
                      {selectedCorpMat.code} — {selectedCorpMat.color_name}
                    </span>
                  </div>
                ) : (
                  <MaterialChip
                    mat={selectedCorpMat}
                    placeholder="Alege culoarea corpului"
                    onClick={() => openPicker('corp')}
                  />
                )}
              </div>

              {/* Front row */}
              {hasFront && (
                <div className="bg-stone-50 rounded-xl px-4 py-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-stone-500">Preț front</p>
                    <p className="text-sm font-semibold text-stone-800">
                      {frontCost !== null
                        ? `${frontCost.toLocaleString('ro-RO')} RON`
                        : '—'}
                    </p>
                  </div>
                  {/* Front toggle + material chip */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => handleWithFrontChange(false)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${!withFront ? 'border-amber-600 bg-amber-50 text-amber-700' : 'border-stone-200 text-stone-400 hover:border-stone-300'}`}
                    >
                      Fără
                    </button>
                    <button
                      onClick={() => { handleWithFrontChange(true); if (!selectedFrontMat) openPicker('front'); }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${withFront ? 'border-amber-600 bg-amber-50 text-amber-700' : 'border-stone-200 text-stone-400 hover:border-stone-300'}`}
                    >
                      Cu front{frontsCount > 1 ? ` (${frontsCount})` : ''}
                    </button>
                    {withFront && (
                      <MaterialChip
                        mat={selectedFrontMat}
                        placeholder="Alege materialul"
                        onClick={() => openPicker('front')}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Total */}
              {hasFront && (
                <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                  <p className="text-base font-semibold text-amber-700">Total incl. front</p>
                  <p className="text-lg font-bold text-amber-800">
                    {withFront && selectedFrontMat ? `${totalPrice.toLocaleString('ro-RO')} RON` : '—'}
                  </p>
                </div>
              )}

              {/* Stock */}
              <div className="flex items-center justify-between bg-stone-50 rounded-xl px-4 py-3">
                <p className="text-sm text-stone-500">Disponibilitate</p>
                <p className={`text-sm font-semibold ${cabinet.stock > 0 ? 'text-green-700' : 'text-red-600'}`}>
                  {cabinet.stock > 0 ? `${cabinet.stock} în stoc` : 'Stoc epuizat'}
                </p>
              </div>
            </div>

            {/* Total price hero */}
            <div className="bg-stone-50 rounded-2xl p-5 mb-6">
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-3xl font-bold text-stone-900">{totalPrice.toLocaleString('ro-RO')}</span>
                <span className="text-lg text-stone-600">RON</span>
                {withFront && selectedFrontMat && <span className="text-sm text-green-700 font-medium">incl. front</span>}
              </div>
              {withFront && !selectedFrontMat && (
                <p className="text-xs text-amber-600 flex items-center gap-1">
                  <Info size={12} /> Selectează materialul frontului pentru preț final
                </p>
              )}
            </div>

            {/* Qty + add to cart */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden bg-white">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="w-11 h-11 flex items-center justify-center text-stone-500 hover:bg-stone-50 transition-colors text-lg font-medium">−</button>
                <span className="w-12 text-center font-semibold text-stone-900">{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(cabinet.stock, q + 1))} className="w-11 h-11 flex items-center justify-center text-stone-500 hover:bg-stone-50 transition-colors text-lg font-medium">+</button>
              </div>
              <button
                onClick={handleAddToCart}
                disabled={cabinet.stock === 0 || (withFront && !selectedFrontMat)}
                className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold text-sm transition-all ${
                  added ? 'bg-green-600 text-white'
                  : (cabinet.stock === 0 || (withFront && !selectedFrontMat))
                    ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                }`}
              >
                {added ? <><Check size={18} /> Adăugat!</> : 'Adaugă în coș'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-5 border-t border-stone-100">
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

        {/* Related */}
        {relatedCabinets.length > 0 && (
          <div className="mt-20">
            <h2 className="text-2xl font-bold text-stone-900 mb-8">Corpuri similare</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedCabinets.map(c => (
                <button
                  key={c.id}
                  onClick={() => onNavigate({ page: 'cabinet-detail', cabinetSlug: c.slug })}
                  className="group bg-white rounded-2xl overflow-hidden border border-stone-100 hover:shadow-lg transition-all text-left"
                >
                  <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                    {c.preview_image_url ? (
                      <img src={c.preview_image_url} alt={c.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><Box size={32} className="text-stone-300" /></div>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-amber-600 font-semibold mb-1">{(c.categories as { name: string } | undefined)?.name}</p>
                    <h3 className="text-sm font-semibold text-stone-900 line-clamp-2 mb-2">{c.name}</h3>
                    <p className="font-bold text-stone-900">
                      {Math.round(c.base_price * vatMultiplier * 100) / 100} RON
                      {(c.front_zones ?? []).some(z => z.front_type !== 'open') ? ' + front' : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Material Picker Modal */}
      {pickerOpen === 'corp' && (
        <MaterialPickerModal
          title="Alege culoarea corpului (PAL)"
          materials={corpMaterials}
          selected={selectedCorpMat}
          onSelect={handleCorpSelect}
          onClose={() => setPickerOpen(null)}
          loading={matsLoading}
        />
      )}
      {pickerOpen === 'front' && (
        <MaterialPickerModal
          title="Alege culoarea/decorul frontului"
          materials={frontMaterials}
          selected={selectedFrontMat}
          onSelect={handleFrontSelect}
          onClose={() => setPickerOpen(null)}
          loading={matsLoading}
        />
      )}
    </div>
  );
}
