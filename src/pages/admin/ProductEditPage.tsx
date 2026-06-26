import { useEffect, useState } from 'react';
import { ChevronLeft, Loader2, Check, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Product, Category, NavigationState } from '../../lib/types';
import ImageGalleryEditor from '../../components/admin/ImageGalleryEditor';

interface ProductEditPageProps {
  productId?: string;
  onNavigate: (state: NavigationState) => void;
}

type FormState = {
  name: string;
  slug: string;
  description: string;
  short_description: string;
  price: string;
  original_price: string;
  category_id: string;
  material: string;
  color: string;
  width: string;
  height: string;
  depth: string;
  stock: string;
  featured: boolean;
};

const DEFAULT_FORM: FormState = {
  name: '', slug: '', description: '', short_description: '',
  price: '', original_price: '', category_id: '',
  material: '', color: '',
  width: '', height: '', depth: '',
  stock: '0', featured: false,
};

function toSlug(text: string) {
  return text.toLowerCase()
    .replace(/ă/g,'a').replace(/â/g,'a').replace(/î/g,'i')
    .replace(/ș/g,'s').replace(/ț/g,'t').replace(/ş/g,'s').replace(/ţ/g,'t')
    .replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').trim();
}

export default function ProductEditPage({ productId, onNavigate }: ProductEditPageProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [images, setImages] = useState<string[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(!!productId);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<Partial<FormState>>({});
  const isEdit = !!productId;

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => {
      setCategories(data || []);
    });

    if (productId) {
      supabase.from('products').select('*').eq('id', productId).maybeSingle().then(({ data }) => {
        if (data) {
          setForm({
            name: data.name,
            slug: data.slug,
            description: data.description,
            short_description: data.short_description,
            price: data.price.toString(),
            original_price: data.original_price?.toString() || '',
            category_id: data.category_id || '',
            material: data.material,
            color: data.color,
            width: data.dimensions?.width?.toString() || '',
            height: data.dimensions?.height?.toString() || '',
            depth: data.dimensions?.depth?.toString() || '',
            stock: data.stock.toString(),
            featured: data.featured,
          });
          const allImgs: string[] = [];
          if (data.image_url) allImgs.push(data.image_url);
          for (const img of (data.gallery || [])) {
            if (img && img !== data.image_url) allImgs.push(img);
          }
          setImages(allImgs);
        }
        setLoading(false);
      });
    }
  }, [productId]);

  const setField = (key: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm(f => ({ ...f, [key]: value }));
    if (key === 'name' && !isEdit) {
      setForm(f => ({ ...f, [key]: value as string, slug: toSlug(value as string) }));
    }
    setErrors(err => ({ ...err, [key]: undefined }));
  };

  const validate = () => {
    const errs: Partial<FormState> = {};
    if (!form.name.trim()) errs.name = 'Obligatoriu';
    if (!form.slug.trim()) errs.slug = 'Obligatoriu';
    if (!form.price || isNaN(parseFloat(form.price))) errs.price = 'Preț invalid';
    if (!form.category_id) errs.category_id = 'Selectează o categorie';
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSaving(true);

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      short_description: form.short_description.trim(),
      price: parseFloat(form.price),
      original_price: form.original_price ? parseFloat(form.original_price) : null,
      category_id: form.category_id || null,
      image_url: images[0] || '',
      gallery: images.slice(1),
      material: form.material.trim(),
      color: form.color.trim(),
      dimensions: {
        width: parseFloat(form.width) || 0,
        height: parseFloat(form.height) || 0,
        depth: parseFloat(form.depth) || 0,
      },
      stock: parseInt(form.stock) || 0,
      featured: form.featured,
    };

    if (isEdit) {
      await supabase.from('products').update(payload).eq('id', productId!);
    } else {
      await supabase.from('products').insert(payload);
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => {
      onNavigate({ page: 'admin-products' });
    }, 800);
  };

  const inputClass = (key?: keyof FormState) =>
    `w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 ${
      key && errors[key] ? 'border-red-400 bg-red-50' : 'border-stone-200 bg-white'
    }`;

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={24} className="animate-spin text-stone-400" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <button
        onClick={() => onNavigate({ page: 'admin-products' })}
        className="flex items-center gap-1.5 text-stone-600 hover:text-amber-600 text-sm font-medium mb-6 transition-colors"
      >
        <ChevronLeft size={16} /> Înapoi la produse
      </button>

      <h2 className="text-2xl font-bold text-stone-900 mb-8">
        {isEdit ? 'Editează produs' : 'Produs nou'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <h3 className="font-semibold text-stone-900">Informații generale</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Nume produs *</label>
              <input value={form.name} onChange={setField('name')} className={inputClass('name')} placeholder="Ex: Pat Matrimonial Nordic" />
              {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Slug (URL) *</label>
              <input value={form.slug} onChange={setField('slug')} className={inputClass('slug')} placeholder="pat-matrimonial-nordic" />
              {errors.slug && <p className="text-red-600 text-xs mt-1">{errors.slug}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Categorie *</label>
              <select value={form.category_id} onChange={setField('category_id')} className={inputClass('category_id')}>
                <option value="">Selectează categoria</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {errors.category_id && <p className="text-red-600 text-xs mt-1">{errors.category_id}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Descriere scurtă</label>
              <input value={form.short_description} onChange={setField('short_description')} className={inputClass()} placeholder="Rezumat scurt afișat pe card" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Descriere completă</label>
              <textarea
                value={form.description}
                onChange={setField('description')}
                rows={4}
                className={`${inputClass()} resize-none`}
                placeholder="Descrie produsul în detaliu..."
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <h3 className="font-semibold text-stone-900">Preț și stoc</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Preț (RON) *</label>
              <input type="number" step="0.01" value={form.price} onChange={setField('price')} className={inputClass('price')} placeholder="0.00" />
              {errors.price && <p className="text-red-600 text-xs mt-1">{errors.price}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Preț original (RON)</label>
              <input type="number" step="0.01" value={form.original_price} onChange={setField('original_price')} className={inputClass()} placeholder="Opțional" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Stoc</label>
              <input type="number" value={form.stock} onChange={setField('stock')} className={inputClass()} placeholder="0" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="featured"
              checked={form.featured}
              onChange={setField('featured')}
              className="w-4 h-4 accent-amber-600 rounded"
            />
            <label htmlFor="featured" className="text-sm font-medium text-stone-700 cursor-pointer">
              Afișează ca produs recomandat pe homepage
            </label>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-5">
          <h3 className="font-semibold text-stone-900">Specificații</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Material</label>
              <input value={form.material} onChange={setField('material')} className={inputClass()} placeholder="Ex: Lemn masiv stejar, catifea" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Culoare</label>
              <input value={form.color} onChange={setField('color')} className={inputClass()} placeholder="Ex: Gri deschis" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Lățime (cm)</label>
              <input type="number" value={form.width} onChange={setField('width')} className={inputClass()} placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Înălțime (cm)</label>
              <input type="number" value={form.height} onChange={setField('height')} className={inputClass()} placeholder="0" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Adâncime (cm)</label>
              <input type="number" value={form.depth} onChange={setField('depth')} className={inputClass()} placeholder="0" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-stone-900">Imagini</h3>
            <p className="text-xs text-stone-500 mt-0.5">Prima imagine va fi afișată ca principală. Poți adăuga mai multe imagini pentru galerie.</p>
          </div>
          <ImageGalleryEditor images={images} folder="products" onChange={setImages} />
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'admin-products' })}
            className="flex-1 sm:flex-none py-3 px-6 border border-stone-200 rounded-xl text-stone-700 text-sm font-semibold hover:bg-stone-50 transition-colors"
          >
            Anulează
          </button>
          <button
            type="submit"
            disabled={saving || saved}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 py-3 px-8 rounded-xl text-sm font-semibold transition-colors ${
              saved ? 'bg-green-600 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'
            }`}
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : saved ? <Check size={16} /> : <Save size={16} />}
            {saving ? 'Se salvează...' : saved ? 'Salvat!' : isEdit ? 'Salvează modificările' : 'Creează produsul'}
          </button>
        </div>
      </form>
    </div>
  );
}
