import { useEffect, useState } from 'react';
import { ShoppingBag, Package, TrendingUp, Users, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Order, NavigationState } from '../../lib/types';

interface DashboardPageProps {
  onNavigate: (state: NavigationState) => void;
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:   { label: 'În așteptare', color: 'bg-amber-100 text-amber-700' },
  confirmed: { label: 'Confirmat',    color: 'bg-blue-100 text-blue-700' },
  shipped:   { label: 'Expediat',     color: 'bg-orange-100 text-orange-700' },
  delivered: { label: 'Livrat',       color: 'bg-green-100 text-green-700' },
  cancelled: { label: 'Anulat',       color: 'bg-red-100 text-red-700' },
};

export default function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [stats, setStats] = useState({ orders: 0, products: 0, revenue: 0, users: 0 });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [ordersRes, productsRes, usersRes] = await Promise.all([
        supabase.from('orders').select('total_price, status'),
        supabase.from('products').select('id', { count: 'exact' }),
        supabase.from('profiles').select('id', { count: 'exact' }),
      ]);

      const orders = ordersRes.data || [];
      const revenue = orders
        .filter(o => o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.total_price, 0);

      setStats({
        orders: orders.length,
        products: productsRes.count || 0,
        revenue,
        users: usersRes.count || 0,
      });

      const { data: recent } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);
      setRecentOrders(recent || []);
      setLoading(false);
    }
    load();
  }, []);

  const cards = [
    { icon: ShoppingBag, label: 'Total comenzi', value: stats.orders.toString(), color: 'text-blue-600 bg-blue-50' },
    { icon: TrendingUp,  label: 'Venituri totale', value: `${stats.revenue.toLocaleString('ro-RO')} RON`, color: 'text-green-600 bg-green-50' },
    { icon: Package,     label: 'Produse active', value: stats.products.toString(), color: 'text-amber-600 bg-amber-50' },
    { icon: Users,       label: 'Utilizatori', value: stats.users.toString(), color: 'text-stone-600 bg-stone-100' },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-stone-100 p-6 animate-pulse">
            <div className="w-10 h-10 rounded-xl bg-stone-200 mb-4" />
            <div className="h-4 bg-stone-200 rounded w-1/2 mb-2" />
            <div className="h-7 bg-stone-200 rounded w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-stone-100 p-6">
            <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center mb-4`}>
              <Icon size={22} />
            </div>
            <p className="text-stone-500 text-sm mb-1">{label}</p>
            <p className="text-2xl font-bold text-stone-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-stone-100">
        <div className="flex items-center justify-between p-6 border-b border-stone-100">
          <h2 className="font-semibold text-stone-900">Comenzi recente</h2>
          <button
            onClick={() => onNavigate({ page: 'admin-orders' })}
            className="text-sm text-amber-600 hover:text-amber-700 flex items-center gap-1 font-medium"
          >
            Vezi toate <ArrowRight size={14} />
          </button>
        </div>
        <div className="divide-y divide-stone-50">
          {recentOrders.length === 0 ? (
            <p className="p-6 text-stone-500 text-sm text-center">Nicio comandă plasată încă.</p>
          ) : (
            recentOrders.map(order => {
              const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
              return (
                <div key={order.id} className="px-6 py-4 flex items-center justify-between hover:bg-stone-50 transition-colors">
                  <div>
                    <p className="font-mono text-sm font-semibold text-stone-900">#{order.id.slice(0, 8).toUpperCase()}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {order.shipping_name} · {new Date(order.created_at).toLocaleDateString('ro-RO')}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                    <span className="text-sm font-bold text-stone-900">{order.total_price.toLocaleString('ro-RO')} RON</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
