import { useEffect, useState } from 'react';
import { CheckCircle2, Package, ArrowRight, Home } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Order, NavigationState } from '../lib/types';

interface OrderConfirmationPageProps {
  orderId: string;
  onNavigate: (state: NavigationState) => void;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'În așteptare',
  confirmed: 'Confirmat',
  shipped: 'Expediat',
  delivered: 'Livrat',
  cancelled: 'Anulat',
};

export default function OrderConfirmationPage({ orderId, onNavigate }: OrderConfirmationPageProps) {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .maybeSingle()
      .then(({ data }) => { if (data) setOrder(data); });
  }, [orderId]);

  return (
    <div className="min-h-screen bg-stone-50 pt-20 flex items-center justify-center px-4">
      <div className="max-w-lg w-full">
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden shadow-sm">
          <div className="bg-gradient-to-br from-green-600 to-emerald-700 p-8 text-center text-white">
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={32} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Comandă plasată!</h1>
            <p className="text-green-100 text-sm">Vei fi contactat în maxim 24 de ore pentru confirmare.</p>
          </div>

          <div className="p-8">
            {order && (
              <>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-stone-500 mb-1">Număr comandă</p>
                    <p className="font-mono text-sm font-semibold text-stone-900">#{order.id.slice(0, 8).toUpperCase()}</p>
                  </div>
                  <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-3 py-1.5 rounded-full">
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>

                <div className="border border-stone-100 rounded-xl p-4 mb-5 space-y-3">
                  {order.order_items?.map(item => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        <img src={item.product_image} alt={item.product_name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">{item.product_name}</p>
                        <p className="text-xs text-stone-500">Cant.: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-semibold text-stone-900 shrink-0">
                        {(item.unit_price * item.quantity).toLocaleString('ro-RO')} RON
                      </p>
                    </div>
                  ))}
                </div>

                <div className="bg-stone-50 rounded-xl p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-stone-600 text-sm">Total comandă</span>
                    <span className="text-xl font-bold text-stone-900">{order.total_price.toLocaleString('ro-RO')} RON</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-stone-200 text-xs text-stone-500 space-y-1">
                    <p><span className="font-medium text-stone-700">Livrare la:</span> {order.shipping_address}, {order.shipping_city}, {order.shipping_county}</p>
                    <p><span className="font-medium text-stone-700">Contact:</span> {order.shipping_phone}</p>
                  </div>
                </div>
              </>
            )}

            <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl p-4 mb-6">
              <Package size={18} className="text-amber-600 shrink-0" />
              <p className="text-sm text-stone-700">Un consultant te va contacta la numărul de telefon pentru a confirma comanda și estima data livrării.</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => onNavigate({ page: 'profile' })}
                className="flex-1 flex items-center justify-center gap-2 border border-stone-200 text-stone-700 py-3 rounded-xl text-sm font-semibold hover:bg-stone-50 transition-colors"
              >
                Comenzile mele
              </button>
              <button
                onClick={() => onNavigate({ page: 'home' })}
                className="flex-1 flex items-center justify-center gap-2 bg-amber-600 text-white py-3 rounded-xl text-sm font-semibold hover:bg-amber-700 transition-colors"
              >
                <Home size={16} /> Acasă <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
