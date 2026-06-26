import { useEffect, useState } from 'react';
import { ChevronDown, Search, Eye, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Order } from '../../lib/types';

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:   { label: 'În așteptare', color: 'bg-amber-100 text-amber-700' },
  confirmed: { label: 'Confirmat',    color: 'bg-blue-100 text-blue-700' },
  shipped:   { label: 'Expediat',     color: 'bg-orange-100 text-orange-700' },
  delivered: { label: 'Livrat',       color: 'bg-green-100 text-green-700' },
  cancelled: { label: 'Anulat',       color: 'bg-red-100 text-red-700' },
};

const STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export default function OrdersAdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updating, setUpdating] = useState('');

  const loadOrders = async () => {
    let query = supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });

    if (filterStatus) query = query.eq('status', filterStatus);

    const { data } = await query;
    setOrders(data || []);
    setLoading(false);
  };

  useEffect(() => { loadOrders(); }, [filterStatus]);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    setUpdating(orderId);
    await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    await loadOrders();
    if (selectedOrder?.id === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, status: newStatus as Order['status'] } : null);
    }
    setUpdating('');
  };

  const filtered = orders.filter(o =>
    !search || o.id.includes(search) || o.shipping_name.toLowerCase().includes(search.toLowerCase()) || o.shipping_email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className={`${selectedOrder ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Caută după ID, nume, email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 bg-white"
            />
          </div>
          <div className="relative">
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="appearance-none bg-white border border-stone-200 rounded-xl px-4 pr-9 py-2.5 text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            >
              <option value="">Toate statusurile</option>
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 size={24} className="animate-spin text-stone-400" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center py-12 text-stone-500 text-sm">Nicio comandă găsită.</p>
          ) : (
            <div className="divide-y divide-stone-50">
              {filtered.map(order => {
                const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                return (
                  <div
                    key={order.id}
                    className={`px-5 py-4 hover:bg-stone-50 transition-colors cursor-pointer ${selectedOrder?.id === order.id ? 'bg-amber-50 border-l-2 border-amber-500' : ''}`}
                    onClick={() => setSelectedOrder(selectedOrder?.id === order.id ? null : order)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono text-sm font-semibold text-stone-900">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </p>
                        <p className="text-xs text-stone-500 mt-0.5">{order.shipping_name} · {order.shipping_email}</p>
                        <p className="text-xs text-stone-400 mt-0.5">{new Date(order.created_at).toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                        <span className="text-sm font-bold text-stone-900">{order.total_price.toLocaleString('ro-RO')} RON</span>
                        <Eye size={15} className="text-stone-400" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {selectedOrder && (
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-stone-100 p-5 sticky top-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-stone-900">Detalii comandă</h3>
              <button onClick={() => setSelectedOrder(null)} className="text-stone-400 hover:text-stone-600 text-sm">✕</button>
            </div>

            <p className="font-mono text-xs text-stone-500 mb-4">#{selectedOrder.id.slice(0, 8).toUpperCase()}</p>

            <div className="mb-4">
              <p className="text-xs font-medium text-stone-600 mb-2">Schimbă status</p>
              <div className="space-y-1.5">
                {STATUS_OPTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(selectedOrder.id, s)}
                    disabled={updating === selectedOrder.id}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                      selectedOrder.status === s
                        ? `${STATUS_CONFIG[s].color} font-semibold`
                        : 'text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {STATUS_CONFIG[s].label}
                    {updating === selectedOrder.id && selectedOrder.status === s && (
                      <Loader2 size={13} className="animate-spin" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-stone-100 pt-4 space-y-2 text-sm">
              <p><span className="text-stone-500">Client:</span> <span className="font-medium text-stone-800">{selectedOrder.shipping_name}</span></p>
              <p><span className="text-stone-500">Email:</span> <span className="font-medium text-stone-800 text-xs">{selectedOrder.shipping_email}</span></p>
              <p><span className="text-stone-500">Telefon:</span> <span className="font-medium text-stone-800">{selectedOrder.shipping_phone}</span></p>
              <p><span className="text-stone-500">Adresă:</span> <span className="font-medium text-stone-800 text-xs">{selectedOrder.shipping_address}, {selectedOrder.shipping_city}, {selectedOrder.shipping_county}</span></p>
            </div>

            {selectedOrder.order_items && selectedOrder.order_items.length > 0 && (
              <div className="border-t border-stone-100 pt-4 mt-4">
                <p className="text-xs font-medium text-stone-600 mb-3">Produse</p>
                <div className="space-y-3">
                  {selectedOrder.order_items.map(item => (
                    <div key={item.id} className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        <img src={item.product_image} alt={item.product_name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-stone-900 truncate">{item.product_name}</p>
                        <p className="text-xs text-stone-500">x{item.quantity} · {(item.unit_price * item.quantity).toLocaleString('ro-RO')} RON</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center mt-3 pt-3 border-t border-stone-100">
                  <span className="text-sm font-semibold text-stone-900">Total</span>
                  <span className="text-sm font-bold text-stone-900">{selectedOrder.total_price.toLocaleString('ro-RO')} RON</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
