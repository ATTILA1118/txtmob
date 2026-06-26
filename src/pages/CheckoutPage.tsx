import { useState } from 'react';
import { ChevronLeft, ShoppingBag, Loader2, CheckCircle2, CreditCard, Box } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { NavigationState } from '../lib/types';

interface CheckoutPageProps {
  onNavigate: (state: NavigationState) => void;
}

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  county: string;
  zip: string;
  notes: string;
}

const COUNTIES = [
  'Alba', 'Arad', 'Argeș', 'Bacău', 'Bihor', 'Bistrița-Năsăud', 'Botoșani', 'Brașov',
  'Brăila', 'Buzău', 'Caraș-Severin', 'Călărași', 'Cluj', 'Constanța', 'Covasna',
  'Dâmbovița', 'Dolj', 'Galați', 'Giurgiu', 'Gorj', 'Harghita', 'Hunedoara', 'Ialomița',
  'Iași', 'Ilfov', 'Maramureș', 'Mehedinți', 'Mureș', 'Neamț', 'Olt', 'Prahova',
  'Satu Mare', 'Sălaj', 'Sibiu', 'Suceava', 'Teleorman', 'Timiș', 'Tulcea', 'Vaslui',
  'Vâlcea', 'Vrancea', 'București',
];

export default function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const { items, cabinetItems, totalPrice, clearCart } = useCart();
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormData>({
    fullName: profile?.full_name || '',
    email: user?.email || '',
    phone: profile?.phone || '',
    address: '',
    city: '',
    county: 'București',
    zip: '',
    notes: '',
  });

  const set = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        status: 'pending',
        total_price: totalPrice,
        shipping_name: form.fullName,
        shipping_email: form.email,
        shipping_phone: form.phone,
        shipping_address: form.address,
        shipping_city: form.city,
        shipping_county: form.county,
        shipping_zip: form.zip,
        notes: form.notes,
      })
      .select()
      .maybeSingle();

    if (error || !order) {
      setLoading(false);
      return;
    }

    const productOrderItems = items.map(item => ({
      order_id: order.id,
      product_id: item.product.id,
      product_name: item.product.name,
      product_image: item.product.image_url,
      unit_price: item.product.price,
      quantity: item.quantity,
    }));

    const cabinetOrderItems = cabinetItems.map(item => {
      const details = [
        item.corpMaterial ? `Corp: ${item.corpMaterial.code}` : null,
        item.frontMaterial ? `Front: ${item.frontMaterial.code}` : 'Fără front',
      ].filter(Boolean).join(', ');
      return {
        order_id: order.id,
        product_id: item.cabinet.id,
        product_name: `${item.cabinet.name} (${details})`,
        product_image: item.cabinet.image_url || '',
        unit_price: item.unitPrice,
        quantity: item.quantity,
      };
    });

    await supabase.from('order_items').insert([...productOrderItems, ...cabinetOrderItems]);

    clearCart();
    setLoading(false);
    onNavigate({ page: 'order-confirmation', orderId: order.id });
  };

  const isEmpty = items.length === 0 && cabinetItems.length === 0;

  if (isEmpty) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 flex flex-col items-center justify-center text-center px-4">
        <ShoppingBag size={48} className="text-stone-300 mb-4" />
        <h2 className="text-2xl font-bold text-stone-900 mb-2">Coșul este gol</h2>
        <button onClick={() => onNavigate({ page: 'products' })} className="mt-4 bg-amber-600 text-white px-6 py-3 rounded-full text-sm font-semibold hover:bg-amber-700 transition-colors">
          Explorează produsele
        </button>
      </div>
    );
  }

  const inputClass = "w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white";
  const labelClass = "block text-sm font-medium text-stone-700 mb-1.5";

  return (
    <div className="min-h-screen bg-stone-50 pt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <button
          onClick={() => onNavigate({ page: 'products' })}
          className="flex items-center gap-1.5 text-stone-600 hover:text-amber-600 transition-colors text-sm font-medium mb-8"
        >
          <ChevronLeft size={16} /> Continuă cumpărăturile
        </button>

        <h1 className="text-3xl font-bold text-stone-900 mb-8">Finalizare comandă</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl border border-stone-100 p-6">
                <h2 className="font-semibold text-stone-900 text-lg mb-5">Date de livrare</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Nume complet *</label>
                    <input required value={form.fullName} onChange={set('fullName')} className={inputClass} placeholder="Ion Popescu" />
                  </div>
                  <div>
                    <label className={labelClass}>Adresă email *</label>
                    <input required type="email" value={form.email} onChange={set('email')} className={inputClass} placeholder="ion@email.ro" />
                  </div>
                  <div>
                    <label className={labelClass}>Telefon *</label>
                    <input required value={form.phone} onChange={set('phone')} className={inputClass} placeholder="07XX XXX XXX" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Adresă *</label>
                    <input required value={form.address} onChange={set('address')} className={inputClass} placeholder="Str. Exemplu, nr. 1, ap. 2" />
                  </div>
                  <div>
                    <label className={labelClass}>Localitate *</label>
                    <input required value={form.city} onChange={set('city')} className={inputClass} placeholder="București" />
                  </div>
                  <div>
                    <label className={labelClass}>Județ *</label>
                    <select required value={form.county} onChange={set('county')} className={inputClass}>
                      {COUNTIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Cod poștal</label>
                    <input value={form.zip} onChange={set('zip')} className={inputClass} placeholder="012345" />
                  </div>
                  <div>
                    <label className={labelClass}>Mențiuni</label>
                    <input value={form.notes} onChange={set('notes')} className={inputClass} placeholder="Instrucțiuni livrare..." />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-100 p-6">
                <h2 className="font-semibold text-stone-900 text-lg mb-3">Metodă de plată</h2>
                <div className="flex items-center gap-3 p-4 border-2 border-amber-500 bg-amber-50 rounded-xl">
                  <div className="w-5 h-5 rounded-full bg-amber-600 flex items-center justify-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-white" />
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard size={18} className="text-amber-600" />
                    <span className="text-sm font-medium text-stone-800">Ramburs la livrare (OP/Card)</span>
                  </div>
                </div>
                <p className="text-xs text-stone-500 mt-3">Plata se efectuează la primirea coletului sau prin transfer bancar. Vei fi contactat de un consultant în maxim 24h.</p>
              </div>
            </div>

            <div>
              <div className="bg-white rounded-2xl border border-stone-100 p-6 sticky top-24">
                <h2 className="font-semibold text-stone-900 text-lg mb-5">Sumar comandă</h2>
                <div className="space-y-4 mb-5">
                  {items.map(item => (
                    <div key={item.product.id} className="flex gap-3">
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        {item.product.image_url ? (
                          <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Box size={20} className="text-stone-300" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">{item.product.name}</p>
                        <p className="text-xs text-stone-500">Cant.: {item.quantity}</p>
                        <p className="text-sm font-semibold text-stone-900 mt-0.5">
                          {(item.product.price * item.quantity).toLocaleString('ro-RO')} RON
                        </p>
                      </div>
                    </div>
                  ))}

                  {cabinetItems.map(item => (
                    <div key={item.itemId} className="flex gap-3">
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        {item.cabinet.image_url ? (
                          <img src={item.cabinet.image_url} alt={item.cabinet.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Box size={20} className="text-stone-300" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 line-clamp-2">{item.cabinet.name}</p>
                        <div className="text-xs text-stone-500 mt-0.5 space-y-0.5">
                          {item.corpMaterial && <p>Corp: {item.corpMaterial.code} — {item.corpMaterial.color_name}</p>}
                          {item.frontMaterial
                            ? <p>Front: {item.frontMaterial.code} — {item.frontMaterial.color_name}</p>
                            : <p>Fără front</p>
                          }
                          <p>Cant.: {item.quantity}</p>
                        </div>
                        <p className="text-sm font-semibold text-stone-900 mt-0.5">
                          {(item.unitPrice * item.quantity).toLocaleString('ro-RO')} RON
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-stone-100 pt-4 space-y-2">
                  <div className="flex justify-between text-sm text-stone-600">
                    <span>Subtotal</span>
                    <span>{totalPrice.toLocaleString('ro-RO')} RON</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-stone-600">Livrare</span>
                    <span className="text-green-600 font-medium">Gratuită</span>
                  </div>
                  <div className="flex justify-between font-bold text-stone-900 pt-2 border-t border-stone-100 text-lg">
                    <span>Total</span>
                    <span>{totalPrice.toLocaleString('ro-RO')} RON</span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white py-3.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                  {loading ? 'Se procesează...' : 'Plasează comanda'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
