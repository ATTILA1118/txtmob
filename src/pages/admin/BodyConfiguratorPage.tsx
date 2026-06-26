import { useState, useCallback, useEffect, useRef } from 'react';
import {
  Save, Plus, Trash2, Copy, Download, RotateCcw,
  Monitor, Eye, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Maximize2, Zap,
  Store, X, Check, Globe, EyeOff, Upload, Wrench, Search, ChevronDown, ChevronUp, Minus,
  PanelLeftClose, PanelLeftOpen, DollarSign
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { BodyV2Config, BodyV2ViewMode, Category, Subcategory, HardwareItem } from '../../lib/types';
import { defaultBodyV2Config, calculateBodyV2Pieces } from '../../lib/bodyV2Calculator';
import LeftPanel from '../../components/bodyconfigurator/LeftPanel';
import RightPanel from '../../components/bodyconfigurator/RightPanel';
import BodyV2Viewport from '../../components/bodyconfigurator/BodyV2Viewport';
import PricePanel from '../../components/bodyconfigurator/PricePanel';
import { getThumbnailUrl } from '../../lib/imageUtils';

// ─── Types for shop fields stored alongside BodyV2Config ──────────────────────

interface ShopFields {
  published: boolean;
  slug: string;
  description: string;
  base_price: number;
  preview_image_url: string;
  image_mode: 'sketch' | 'photo';
  category_id: string | null;
  subcategory_id: string | null;
  stock: number;
}

function defaultShopFields(): ShopFields {
  return {
    published: false,
    slug: '',
    description: '',
    base_price: 0,
    preview_image_url: '',
    image_mode: 'sketch',
    category_id: null,
    subcategory_id: null,
    stock: 0,
  };
}

// ─── View mode button bar ──────────────────────────────────────────────────────

const VIEW_BUTTONS: { mode: BodyV2ViewMode; label: string; icon: React.ReactNode }[] = [
  { mode: 'perspective', label: '3D',       icon: <Monitor size={13} /> },
  { mode: 'front',       label: 'Fata',     icon: <Eye size={13} /> },
  { mode: 'back',        label: 'Spate',    icon: <ArrowLeft size={13} /> },
  { mode: 'left',        label: 'Stg',      icon: <ArrowLeft size={13} /> },
  { mode: 'right',       label: 'Dr',       icon: <ArrowRight size={13} /> },
  { mode: 'top',         label: 'Sus',      icon: <ArrowUp size={13} /> },
  { mode: 'bottom',      label: 'Jos',      icon: <ArrowDown size={13} /> },
  { mode: 'explode',     label: 'Explozie', icon: <Zap size={13} /> },
];

const LAST_STRUCT_KEY = 'bodyConfigurator_lastStructural';

type StructuralDefaults = Pick<
  Omit<BodyV2Config, 'id' | 'created_at'>,
  'dims' | 'gaps' | 'top' | 'bottom' | 'lateral_left' | 'lateral_right' | 'has_back' | 'back_thickness_mm' | 'back_gap_mm'
>;

function saveLastStructural(form: Omit<BodyV2Config, 'id' | 'created_at'>) {
  const s: StructuralDefaults = {
    dims: form.dims,
    gaps: form.gaps,
    top: form.top,
    bottom: form.bottom,
    lateral_left: form.lateral_left,
    lateral_right: form.lateral_right,
    has_back: form.has_back,
    back_thickness_mm: form.back_thickness_mm,
    back_gap_mm: form.back_gap_mm,
  };
  localStorage.setItem(LAST_STRUCT_KEY, JSON.stringify(s));
}

function loadLastStructural(): StructuralDefaults | null {
  try {
    const raw = localStorage.getItem(LAST_STRUCT_KEY);
    return raw ? (JSON.parse(raw) as StructuralDefaults) : null;
  } catch {
    return null;
  }
}

function newConfigData(): Omit<BodyV2Config, 'id' | 'created_at'> {
  const base = defaultBodyV2Config();
  const last = loadLastStructural();
  if (!last) return base;
  return {
    ...base,
    dims: last.dims,
    gaps: last.gaps,
    top: last.top,
    bottom: last.bottom,
    lateral_left: last.lateral_left,
    lateral_right: last.lateral_right,
    has_back: last.has_back,
    back_thickness_mm: last.back_thickness_mm,
    back_gap_mm: last.back_gap_mm,
  };
}

// ─── ShopPanel: right drawer for shop settings ────────────────────────────────

interface ShopPanelProps {
  shop: ShopFields;
  onChange: (s: ShopFields) => void;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
  categories: Category[];
  subcategories: Subcategory[];
  configName: string;
}

function ShopPanel({ shop, onChange, onClose, onSave, saving, categories, subcategories, configName }: ShopPanelProps) {
  const set = <K extends keyof ShopFields>(k: K, v: ShopFields[K]) => onChange({ ...shop, [k]: v });

  const visibleSubs = shop.category_id
    ? subcategories.filter(s => s.category_id === shop.category_id)
    : subcategories;

  function autoSlug() {
    const slug = configName
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    set('slug', slug);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200 bg-stone-50 shrink-0">
        <div className="flex items-center gap-2">
          <Store size={15} className="text-amber-600" />
          <span className="text-sm font-bold text-stone-800">Publicare în magazin</span>
        </div>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-700 transition-colors">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
        {/* Published toggle */}
        <div className="flex items-center justify-between p-3 rounded-xl border-2 transition-colors border-stone-200 bg-stone-50">
          <div className="flex items-center gap-2">
            {shop.published ? <Globe size={15} className="text-green-600" /> : <EyeOff size={15} className="text-stone-400" />}
            <div>
              <p className="text-sm font-semibold text-stone-800">{shop.published ? 'Publicat' : 'Nepublicat'}</p>
              <p className="text-xs text-stone-500">{shop.published ? 'Vizibil în magazin' : 'Ascuns din magazin'}</p>
            </div>
          </div>
          <button
            onClick={() => set('published', !shop.published)}
            className={`relative w-11 h-6 rounded-full transition-colors ${shop.published ? 'bg-green-500' : 'bg-stone-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${shop.published ? 'translate-x-5' : ''}`} />
          </button>
        </div>

        {/* Slug */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">URL slug</label>
          <div className="flex gap-2">
            <input
              value={shop.slug}
              onChange={e => set('slug', e.target.value)}
              placeholder="ex: corp-inferior-600mm"
              className="flex-1 px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
            />
            <button
              onClick={autoSlug}
              title="Generează din nume"
              className="px-3 py-2 text-xs bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-lg border border-stone-200 transition-colors"
            >
              Auto
            </button>
          </div>
          {shop.slug && <p className="text-xs text-stone-400 mt-1">/corpuri/{shop.slug}</p>}
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Categorie</label>
          <select
            value={shop.category_id ?? ''}
            onChange={e => onChange({ ...shop, category_id: e.target.value || null, subcategory_id: null })}
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 bg-white"
          >
            <option value="">— Fără categorie —</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {/* Subcategory */}
        {visibleSubs.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Subcategorie</label>
            <select
              value={shop.subcategory_id ?? ''}
              onChange={e => set('subcategory_id', e.target.value || null)}
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 bg-white"
            >
              <option value="">— Fără subcategorie —</option>
              {visibleSubs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        )}

        {/* Base price — read-only, set via Price panel */}
        {shop.base_price > 0 && (
          <div className="bg-stone-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide mb-0.5">Preț corp (fără front)</p>
            <p className="text-lg font-bold text-stone-800">{shop.base_price.toFixed(2)} RON <span className="text-xs font-normal text-stone-400">net</span></p>
            <p className="text-xs text-stone-400 mt-0.5">Configurat în panoul Preț →</p>
          </div>
        )}

        {/* Stock */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Stoc disponibil</label>
          <input
            type="number"
            min={0}
            step={1}
            value={shop.stock}
            onChange={e => set('stock', parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40"
          />
        </div>

        {/* Image mode toggle */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-2 uppercase tracking-wide">Imagine în magazin</label>
          <div className="flex rounded-xl border border-stone-200 overflow-hidden text-xs">
            <button
              onClick={() => set('image_mode', 'sketch')}
              className={`flex-1 py-2 font-semibold transition-colors ${shop.image_mode === 'sketch' ? 'bg-amber-500 text-white' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'}`}
            >
              Schita tehnica
            </button>
            <button
              onClick={() => set('image_mode', 'photo')}
              className={`flex-1 py-2 font-semibold transition-colors ${shop.image_mode === 'photo' ? 'bg-amber-500 text-white' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'}`}
            >
              Fotografie
            </button>
          </div>
          <p className="text-xs text-stone-400 mt-1.5">
            {shop.image_mode === 'sketch'
              ? 'Se afișează schița tehnică generată automat.'
              : 'Se afișează fotografia de mai jos.'}
          </p>
        </div>

        {/* Preview image (shown only when photo mode) */}
        {shop.image_mode === 'photo' && (
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">URL fotografie</label>
            <input
              value={shop.preview_image_url}
              onChange={e => set('preview_image_url', e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40"
            />
            {shop.preview_image_url && (
              <img src={shop.preview_image_url} alt="preview" className="mt-2 w-full h-28 object-cover rounded-lg border border-stone-200" onError={e => (e.currentTarget.style.display = 'none')} />
            )}
          </div>
        )}

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5 uppercase tracking-wide">Descriere</label>
          <textarea
            rows={4}
            value={shop.description}
            onChange={e => set('description', e.target.value)}
            placeholder="Descriere pentru pagina de magazin..."
            className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 resize-none"
          />
        </div>
      </div>

      <div className="px-4 py-3 border-t border-stone-200 shrink-0">
        <button
          onClick={onSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors disabled:opacity-60"
        >
          <Save size={14} /> {saving ? 'Se salvează...' : 'Salvează tot'}
        </button>
        {shop.published && shop.slug && (
          <p className="text-xs text-center text-green-600 mt-2 flex items-center justify-center gap-1">
            <Check size={11} /> Publicat la /corpuri/{shop.slug}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Hardware panel types ──────────────────────────────────────────────────────

interface BodyHardwareEntry {
  id: string;
  hardware_item_id: string;
  quantity: number;
  note: string;
  hardware_item?: HardwareItem;
}

// ─── HardwarePanel ────────────────────────────────────────────────────────────

interface HardwarePanelProps {
  bodyId: string | null;
  onClose: () => void;
}

function HardwarePanel({ bodyId, onClose }: HardwarePanelProps) {
  const [entries, setEntries] = useState<BodyHardwareEntry[]>([]);
  const [allHardware, setAllHardware] = useState<HardwareItem[]>([]);
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  // Load hardware items catalog once
  useEffect(() => {
    supabase.from('hardware_items').select('*').order('name').then(({ data }) => {
      setAllHardware(data ?? []);
    });
  }, []);

  // Load entries for current body
  useEffect(() => {
    if (!bodyId) { setEntries([]); return; }
    supabase
      .from('body_config_v2_hardware')
      .select('*, hardware_item:hardware_items(*)')
      .eq('body_config_id', bodyId)
      .order('created_at')
      .then(({ data }) => setEntries((data as BodyHardwareEntry[]) ?? []));
  }, [bodyId]);

  // Close search dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  async function addHardware(item: HardwareItem) {
    if (!bodyId) return;
    const existing = entries.find(e => e.hardware_item_id === item.id);
    if (existing) {
      await updateQty(existing.id, existing.quantity + 1);
      setSearch('');
      setSearchOpen(false);
      return;
    }
    setSaving(true);
    const { data } = await supabase
      .from('body_config_v2_hardware')
      .insert({ body_config_id: bodyId, hardware_item_id: item.id, quantity: 1, note: '' })
      .select('*, hardware_item:hardware_items(*)')
      .single();
    if (data) setEntries(prev => [...prev, data as BodyHardwareEntry]);
    setSaving(false);
    setSearch('');
    setSearchOpen(false);
  }

  async function updateQty(entryId: string, qty: number) {
    if (qty < 1) return;
    await supabase.from('body_config_v2_hardware').update({ quantity: qty }).eq('id', entryId);
    setEntries(prev => prev.map(e => e.id === entryId ? { ...e, quantity: qty } : e));
  }

  async function updateNote(entryId: string, note: string) {
    await supabase.from('body_config_v2_hardware').update({ note }).eq('id', entryId);
    setEntries(prev => prev.map(e => e.id === entryId ? { ...e, note } : e));
  }

  async function removeEntry(entryId: string) {
    await supabase.from('body_config_v2_hardware').delete().eq('id', entryId);
    setEntries(prev => prev.filter(e => e.id !== entryId));
  }

  const filtered = allHardware.filter(h => {
    const q = search.toLowerCase();
    return !q || h.name.toLowerCase().includes(q) || h.code.toLowerCase().includes(q);
  }).filter(h => !entries.find(e => e.hardware_item_id === h.id));

  const totalHardwareCost = entries.reduce((sum, e) => {
    return sum + (e.hardware_item?.price ?? 0) * e.quantity;
  }, 0);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-stone-200 bg-stone-50 shrink-0">
        <div className="flex items-center gap-2">
          <Wrench size={15} className="text-amber-600" />
          <span className="text-sm font-bold text-stone-800">Feronerie corp</span>
          {entries.length > 0 && (
            <span className="text-[11px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">{entries.length}</span>
          )}
        </div>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-700 transition-colors">
          <X size={16} />
        </button>
      </div>

      {!bodyId ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div>
            <Wrench size={28} className="mx-auto mb-2 text-stone-300" />
            <p className="text-sm text-stone-400">Salvează corpul mai întâi pentru a adăuga feronerie.</p>
          </div>
        </div>
      ) : (
        <>
          {/* Search / add hardware */}
          <div className="px-4 pt-3 pb-2 shrink-0" ref={searchRef}>
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Caută feronerie..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400"
              />
              {searchOpen && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-xl shadow-lg z-50 max-h-52 overflow-y-auto">
                  {filtered.length === 0 ? (
                    <p className="text-xs text-stone-400 px-3 py-2">{search ? 'Niciun rezultat' : 'Toate feroneriile sunt adăugate'}</p>
                  ) : (
                    filtered.slice(0, 20).map(item => (
                      <button
                        key={item.id}
                        onClick={() => addHardware(item)}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-amber-50 transition-colors text-left"
                      >
                        {item.image_url
                          ? <img src={getThumbnailUrl(item.image_url)} className="w-8 h-8 rounded object-cover shrink-0 bg-stone-100" />
                          : <div className="w-8 h-8 rounded bg-stone-100 shrink-0 flex items-center justify-center"><Wrench size={12} className="text-stone-400" /></div>
                        }
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-stone-800 truncate">{item.name}</p>
                          <p className="text-[11px] text-stone-400 font-mono">{item.code} · {item.price} lei/{item.unit}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Entries list */}
          <div className="flex-1 overflow-y-auto px-4 pb-3 space-y-2">
            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-stone-300">
                <Wrench size={24} className="mb-2" />
                <p className="text-xs">Nicio feronerie adăugată</p>
              </div>
            ) : (
              entries.map(entry => {
                const item = entry.hardware_item;
                return (
                  <div key={entry.id} className="bg-stone-50 border border-stone-100 rounded-xl p-3 space-y-2">
                    <div className="flex items-start gap-2">
                      {item?.image_url
                        ? <img src={getThumbnailUrl(item.image_url)} className="w-9 h-9 rounded-lg object-cover shrink-0 bg-stone-100" />
                        : <div className="w-9 h-9 rounded-lg bg-stone-100 shrink-0 flex items-center justify-center"><Wrench size={14} className="text-stone-400" /></div>
                      }
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-stone-800 truncate">{item?.name ?? '—'}</p>
                        <p className="text-[11px] text-stone-400 font-mono">{item?.code}</p>
                      </div>
                      <button onClick={() => removeEntry(entry.id)} className="text-stone-300 hover:text-red-400 transition-colors mt-0.5">
                        <X size={13} />
                      </button>
                    </div>

                    {/* Qty + price row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateQty(entry.id, entry.quantity - 1)}
                          disabled={entry.quantity <= 1}
                          className="w-6 h-6 flex items-center justify-center rounded border border-stone-200 bg-white hover:bg-stone-100 disabled:opacity-30 transition-colors"
                        >
                          <Minus size={10} />
                        </button>
                        <span className="text-sm font-bold text-stone-800 w-6 text-center">{entry.quantity}</span>
                        <button
                          onClick={() => updateQty(entry.id, entry.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center rounded border border-stone-200 bg-white hover:bg-stone-100 transition-colors"
                        >
                          <Plus size={10} />
                        </button>
                        <span className="text-[11px] text-stone-400 ml-1">{item?.unit}</span>
                      </div>
                      <span className="text-xs font-semibold text-amber-600">
                        {((item?.price ?? 0) * entry.quantity).toFixed(2)} lei
                      </span>
                    </div>

                    {/* Note */}
                    <input
                      value={entry.note}
                      onChange={e => updateNote(entry.id, e.target.value)}
                      placeholder="Notă instalare..."
                      className="w-full text-[11px] px-2 py-1 border border-stone-100 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-amber-400/40 text-stone-500 placeholder-stone-300"
                    />
                  </div>
                );
              })
            )}
          </div>

          {/* Footer — total cost */}
          {entries.length > 0 && (
            <div className="px-4 py-3 border-t border-stone-200 shrink-0 bg-stone-50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-600">Total feronerie</span>
                <span className="text-sm font-bold text-amber-600">{totalHardwareCost.toFixed(2)} lei</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────

interface BodyConfiguratorPageProps {
  initialBodyId?: string;
  onBack?: () => void;
}

export default function BodyConfiguratorPage({ initialBodyId, onBack }: BodyConfiguratorPageProps = {}) {
  const [configs, setConfigs] = useState<(BodyV2Config & Partial<ShopFields>)[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<BodyV2Config, 'id' | 'created_at'>>(newConfigData());
  const [shop, setShop] = useState<ShopFields>(defaultShopFields());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saveMsg, setSaveMsg] = useState('');
  const [viewMode, setViewMode] = useState<BodyV2ViewMode>('perspective');
  const [explode, setExplode] = useState(false);
  const [shopPanelOpen,     setShopPanelOpen]     = useState(false);
  const [hardwarePanelOpen, setHardwarePanelOpen] = useState(false);
  const [pricePanelOpen,    setPricePanelOpen]    = useState(false);
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);

  // ── Load categories/subcategories ──────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('subcategories').select('*').order('sort_order').order('name'),
    ]).then(([{ data: cats }, { data: subs }]) => {
      setCategories(cats || []);
      setSubcategories(subs || []);
    });
  }, []);

  // ── Load configs ────────────────────────────────────────────────────────────
  const loadConfigs = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('body_configs_v2')
      .select('*')
      .order('created_at', { ascending: false });
    setConfigs((data as (BodyV2Config & Partial<ShopFields>)[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { loadConfigs(); }, [loadConfigs]);

  // Auto-select body when navigated from BodiesAdminPage
  useEffect(() => {
    if (!initialBodyId || loading) return;
    const found = configs.find(c => c.id === initialBodyId);
    if (found) selectConfig(found);
  }, [initialBodyId, loading, configs]);

  // ── Select a config ─────────────────────────────────────────────────────────
  function selectConfig(cfg: BodyV2Config & Partial<ShopFields>) {
    setSelectedId(cfg.id);
    const { id, created_at, published, slug, description, base_price, preview_image_url, category_id, subcategory_id, stock, ...rest } = cfg as any;
    setForm(rest);
    setShop({
      published: published ?? false,
      slug: slug ?? '',
      description: description ?? '',
      base_price: base_price ?? 0,
      preview_image_url: preview_image_url ?? '',
      image_mode: (cfg as any).image_mode ?? 'sketch',
      category_id: category_id ?? null,
      subcategory_id: subcategory_id ?? null,
      stock: stock ?? 0,
    });
  }

  function newConfig_() {
    setSelectedId(null);
    setForm(newConfigData());
    setShop(defaultShopFields());
  }

  // ── Save (config + shop fields together) ────────────────────────────────────
  async function save() {
    setSaving(true);
    setSaveMsg('');
    try {
      const payload = { ...form, ...shop };
      if (selectedId) {
        const { error } = await supabase.from('body_configs_v2').update(payload).eq('id', selectedId);
        if (error) { setSaveMsg(`Eroare: ${error.message}`); return; }
      } else {
        const { data, error } = await supabase.from('body_configs_v2').insert(payload).select().single();
        if (error) { setSaveMsg(`Eroare: ${error.message}`); return; }
        if (data) setSelectedId(data.id);
      }
      saveLastStructural(form);
      await loadConfigs();
      setSaveMsg('Salvat!');
      setTimeout(() => setSaveMsg(''), 2000);
    } finally {
      setSaving(false);
    }
  }

  // ── Delete ──────────────────────────────────────────────────────────────────
  async function deleteConfig(id: string) {
    if (!confirm('Stergi aceasta configuratie?')) return;
    await supabase.from('body_configs_v2').delete().eq('id', id);
    if (selectedId === id) newConfig_();
    await loadConfigs();
  }

  // ── Duplicate ───────────────────────────────────────────────────────────────
  async function duplicateConfig(cfg: BodyV2Config & Partial<ShopFields>) {
    const { id, created_at, ...rest } = cfg as any;
    const copy = { ...rest, name: rest.name + ' (copie)', code: '', slug: '', published: false };
    const { data } = await supabase.from('body_configs_v2').insert(copy).select().single();
    if (data) selectConfig(data as any);
    await loadConfigs();
  }

  const pieceCount = calculateBodyV2Pieces(form as BodyV2Config).length;

  return (
    <div className="flex flex-col h-screen bg-stone-100 overflow-hidden">

      {/* ── TOP BAR ──────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-white border-b border-stone-200 shrink-0 shadow-sm">

        {/* Back button */}
        {onBack && (
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-xs text-stone-400 hover:text-amber-600 transition-colors shrink-0 mr-1"
          >
            <ArrowLeft size={13} /> Corpuri
          </button>
        )}

        {/* Config name + code */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <input
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="Nume configuratie..."
            className="text-sm font-semibold text-stone-800 bg-stone-50 border border-stone-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-amber-400 min-w-0 w-56"
          />
          <input
            value={form.code}
            onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
            placeholder="Cod..."
            className="text-xs text-stone-400 bg-stone-50 border border-stone-200 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-amber-400 w-24"
          />
          {/* Published badge */}
          {selectedId && shop.published && (
            <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-2.5 py-0.5">
              <Globe size={10} /> Publicat
            </span>
          )}
        </div>

        {/* Dimensions */}
        <div className="hidden lg:flex items-center gap-1 text-xs text-stone-400 font-mono bg-stone-50 border border-stone-100 rounded-lg px-3 py-1.5">
          <span className="text-stone-600 font-semibold">{form.dims.width_mm}</span>
          <span>×</span>
          <span className="text-stone-600 font-semibold">{form.dims.height_mm}</span>
          <span>×</span>
          <span className="text-stone-600 font-semibold">{form.dims.depth_mm}</span>
          <span className="ml-1 text-stone-300">mm</span>
        </div>

        {/* Piece count */}
        <div className="hidden md:flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-3 py-1">
          <span className="font-bold">{pieceCount}</span>
          <span>piese</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={newConfig_}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs text-stone-600 hover:bg-stone-50 transition-colors"
          >
            <Plus size={13} /> Nou
          </button>
          <button
            onClick={() => { setShopPanelOpen(false); setHardwarePanelOpen(false); setPricePanelOpen(o => !o); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              pricePanelOpen
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <DollarSign size={13} /> Preț
          </button>
          <button
            onClick={() => { setShopPanelOpen(false); setPricePanelOpen(false); setHardwarePanelOpen(o => !o); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              hardwarePanelOpen
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <Wrench size={13} /> Feronerie
          </button>
          <button
            onClick={() => { setHardwarePanelOpen(false); setPricePanelOpen(false); setShopPanelOpen(o => !o); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              shopPanelOpen
                ? 'bg-amber-500 text-white border-amber-500'
                : shop.published
                  ? 'bg-green-50 text-green-700 border-green-300 hover:bg-green-100'
                  : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
            }`}
          >
            <Store size={13} /> Magazin
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <Save size={13} /> {saving ? 'Se salveaza...' : 'Salveaza'}
          </button>
          {saveMsg && <span className="text-xs text-green-600 font-medium">{saveMsg}</span>}
        </div>
      </div>

      {/* ── MAIN LAYOUT ──────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT: Accordion settings */}
        <div className={`shrink-0 bg-white border-r border-stone-200 flex flex-col overflow-hidden transition-all duration-200 ${leftPanelOpen ? 'w-72' : 'w-9'}`}>
          <div className="px-2 py-2 border-b border-stone-100 bg-stone-50 shrink-0 flex items-center gap-1">
            {leftPanelOpen && (
              <p className="text-xs font-bold text-stone-500 uppercase tracking-widest flex-1 whitespace-nowrap">Setari corp</p>
            )}
            <button
              onClick={() => setLeftPanelOpen(o => !o)}
              title={leftPanelOpen ? 'Minimizeaza' : 'Extinde'}
              className="flex items-center justify-center w-5 h-5 rounded hover:bg-stone-200 text-stone-400 hover:text-stone-700 transition-colors shrink-0 ml-auto"
            >
              {leftPanelOpen ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />}
            </button>
          </div>
          {leftPanelOpen && (
            <div className="flex-1 overflow-hidden">
              <LeftPanel
                config={form as BodyV2Config}
                onChange={cfg => {
                  const { id: _id, created_at: _ca, ...rest } = cfg as BodyV2Config;
                  setForm(rest);
                }}
              />
            </div>
          )}
        </div>

        {/* CENTER: 3D Viewport */}
        <div className="flex-1 flex flex-col overflow-hidden bg-stone-100">
          <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-stone-200 shrink-0">
            <div className="flex items-center gap-1 flex-wrap">
              {VIEW_BUTTONS.map(b => (
                <button
                  key={b.mode}
                  onClick={() => {
                    setViewMode(b.mode);
                    if (b.mode === 'explode') setExplode(true);
                    else if (viewMode === 'explode') setExplode(false);
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    viewMode === b.mode
                      ? 'bg-stone-800 text-white'
                      : 'bg-stone-50 text-stone-600 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  {b.icon} {b.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setExplode(e => !e)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                explode
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              }`}
            >
              <Zap size={12} /> Explozie
            </button>
          </div>
          <div className="flex-1 overflow-hidden p-2">
            <BodyV2Viewport
              config={form as BodyV2Config}
              viewMode={viewMode}
              explode={explode}
            />
          </div>
        </div>

        {/* RIGHT: Fronturi / Interior / Rezultat */}
        <div className={`shrink-0 bg-white border-l border-stone-200 flex flex-col overflow-hidden transition-all duration-300 ${shopPanelOpen || hardwarePanelOpen || pricePanelOpen ? 'w-0 opacity-0 border-0' : 'w-80'}`}>
          <RightPanel
            config={form as BodyV2Config}
            onChange={cfg => {
              const { id: _id, created_at: _ca, ...rest } = cfg as BodyV2Config;
              setForm(rest);
            }}
          />
        </div>

        {/* SHOP PANEL: slides in from right */}
        <div className={`shrink-0 bg-white border-l border-stone-200 flex flex-col overflow-hidden transition-all duration-300 ${shopPanelOpen ? 'w-80' : 'w-0 opacity-0 border-0'}`}>
          <ShopPanel
            shop={shop}
            onChange={setShop}
            onClose={() => setShopPanelOpen(false)}
            onSave={save}
            saving={saving}
            categories={categories}
            subcategories={subcategories}
            configName={form.name}
          />
        </div>

        {/* HARDWARE PANEL: slides in from right */}
        <div className={`shrink-0 bg-white border-l border-stone-200 flex flex-col overflow-hidden transition-all duration-300 ${hardwarePanelOpen ? 'w-80' : 'w-0 opacity-0 border-0'}`}>
          <HardwarePanel
            bodyId={selectedId}
            onClose={() => setHardwarePanelOpen(false)}
          />
        </div>

        {/* PRICE PANEL: slides in from right */}
        <div className={`shrink-0 bg-white border-l border-stone-200 flex flex-col overflow-hidden transition-all duration-300 ${pricePanelOpen ? 'w-80' : 'w-0 opacity-0 border-0'}`}>
          <PricePanel
            bodyId={selectedId}
            bodyConfig={form as BodyV2Config}
            savedCorpMatId={(form as any).calc_corp_material_id ?? null}
            savedHdfMatId={(form as any).calc_hdf_material_id  ?? null}
            savedManual={(form as any).calc_manual_inputs ?? null}
            savedBasePrice={shop.base_price}
            onClose={() => setPricePanelOpen(false)}
            onPriceSaved={(price, corpMatId, hdfMatId, manual) => {
              setShop(s => ({ ...s, base_price: price }));
              setForm(f => ({
                ...f,
                calc_corp_material_id: corpMatId,
                calc_hdf_material_id:  hdfMatId,
                calc_manual_inputs:    manual,
              } as any));
              // Refresh configs so re-navigating to this body shows saved data
              setConfigs(prev => prev.map(c => c.id === selectedId ? {
                ...c,
                base_price: price,
                calc_corp_material_id: corpMatId,
                calc_hdf_material_id:  hdfMatId,
                calc_manual_inputs:    manual,
              } as any : c));
            }}
          />
        </div>
      </div>

      {/* BOTTOM: Saved configs list */}
      {configs.length > 0 && (
        <div className="border-t border-stone-200 bg-white shrink-0 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-semibold text-stone-400 uppercase tracking-wide shrink-0 mr-1">Salvate:</span>
          {loading ? (
            <span className="text-xs text-stone-400">Se incarca...</span>
          ) : (
            configs.map(cfg => (
              <div
                key={cfg.id}
                className={`flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                  selectedId === cfg.id
                    ? 'bg-amber-50 border-amber-300 text-amber-800 font-semibold'
                    : 'bg-stone-50 border-stone-200 text-stone-600 hover:bg-stone-100'
                }`}
                onClick={() => selectConfig(cfg)}
              >
                {(cfg as any).published && <Globe size={9} className="text-green-500 shrink-0" />}
                <span className="font-medium">{cfg.name}</span>
                {cfg.code && <span className="text-stone-400 font-mono">[{cfg.code}]</span>}
                <button
                  onClick={e => { e.stopPropagation(); duplicateConfig(cfg); }}
                  className="ml-1 text-stone-400 hover:text-stone-600"
                  title="Duplica"
                >
                  <Copy size={10} />
                </button>
                <button
                  onClick={e => { e.stopPropagation(); deleteConfig(cfg.id); }}
                  className="text-stone-300 hover:text-red-400"
                  title="Sterge"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
