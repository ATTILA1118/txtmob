import { useEffect, useState } from 'react';
import { User, Phone, Mail, Package, ChevronRight, LogOut, Loader2, Check, ShoppingBag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Order, NavigationState } from '../lib/types';

interface ProfilePageProps {
  onNavigate: (state: NavigationState) => void;
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:   { label: 'În așteptare', color: 'bg-amber-100 text-amber-700' },
  confirmed: { label: 'Confirmat',    color: 'bg-blue-100 text-blue-700' },
  shipped:   { label: 'Expediat',     color: 'bg-orange-100 text-orange-700' },
  delivered: { label: 'Livrat',       color: 'bg-green-100 text-green-700' },
  cancelled: { label: 'Anulat',       color: 'bg-red-100 text-red-700' },
};

export default function ProfilePage({ onNavigate }: ProfilePageProps) {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name);
      setPhone(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setOrders(data || []);
        setLoadingOrders(false);
      });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from('profiles').update({ full_name: fullName, phone }).eq('id', user.id);
    await refreshProfile();
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSignOut = async () => {
    await signOut();
    onNavigate({ page: 'home' });
  };

  const inputClass = "w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500";

  return (
    <div className="min-h-screen bg-stone-50 pt-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-stone-900">Contul meu</h1>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 text-sm text-stone-500 hover:text-red-600 transition-colors"
          >
            <LogOut size={16} /> Deconectare
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-stone-100 p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center">
                  <User size={24} className="text-amber-600" />
                </div>
                <div>
                  <p className="font-semibold text-stone-900">{profile?.full_name || 'Utilizator'}</p>
                  <p className="text-xs text-stone-500">{user?.email}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1.5 flex items-center gap-1.5">
                    <User size={12} /> Nume complet
                  </label>
                  <input
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    className={inputClass}
                    placeholder="Nume Prenume"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1.5 flex items-center gap-1.5">
                    <Mail size={12} /> Email
                  </label>
                  <input value={user?.email || ''} disabled className={`${inputClass} bg-stone-50 text-stone-400`} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1.5 flex items-center gap-1.5">
                    <Phone size={12} /> Telefon
                  </label>
                  <input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className={inputClass}
                    placeholder="07XX XXX XXX"
                  />
                </div>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                    saved ? 'bg-green-600 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : saved ? <Check size={15} /> : null}
                  {saved ? 'Salvat!' : saving ? 'Se salvează...' : 'Salvează modificările'}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-stone-100 p-6">
              <div className="flex items-center gap-2 mb-6">
                <Package size={20} className="text-amber-600" />
                <h2 className="font-semibold text-stone-900 text-lg">Comenzile mele</h2>
                <span className="bg-stone-100 text-stone-600 text-xs font-semibold px-2 py-0.5 rounded-full ml-auto">
                  {orders.length}
                </span>
              </div>

              {loadingOrders ? (
                <div className="flex justify-center py-10">
                  <Loader2 size={24} className="animate-spin text-stone-400" />
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-10">
                  <ShoppingBag size={36} className="text-stone-300 mx-auto mb-3" />
                  <p className="text-stone-500 text-sm">Nu ai comenzi plasate încă</p>
                  <button
                    onClick={() => onNavigate({ page: 'products' })}
                    className="mt-4 text-amber-600 text-sm font-semibold hover:underline"
                  >
                    Explorează produsele
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map(order => {
                    const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                    return (
                      <div key={order.id} className="border border-stone-100 rounded-xl p-4 hover:border-stone-200 transition-colors">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <p className="font-mono text-sm font-semibold text-stone-900">
                              #{order.id.slice(0, 8).toUpperCase()}
                            </p>
                            <p className="text-xs text-stone-500 mt-0.5">
                              {new Date(order.created_at).toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' })}
                            </p>
                          </div>
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>
                            {cfg.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                          {order.order_items?.slice(0, 3).map(item => (
                            <div key={item.id} className="w-10 h-10 rounded-lg overflow-hidden bg-stone-100 border border-stone-200">
                              <img src={item.product_image} alt={item.product_name} className="w-full h-full object-cover" />
                            </div>
                          ))}
                          {(order.order_items?.length || 0) > 3 && (
                            <div className="w-10 h-10 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center">
                              <span className="text-xs text-stone-500 font-medium">+{(order.order_items?.length || 0) - 3}</span>
                            </div>
                          )}
                          <span className="ml-auto text-sm font-bold text-stone-900">
                            {order.total_price.toLocaleString('ro-RO')} RON
                          </span>
                        </div>
                        <p className="text-xs text-stone-500">{order.shipping_city}, {order.shipping_county}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
