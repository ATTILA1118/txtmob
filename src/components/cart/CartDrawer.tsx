import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight, Box } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { NavigationState } from '../../lib/types';

interface CartDrawerProps {
  onNavigate: (state: NavigationState) => void;
  onAuthRequired: () => void;
}

export default function CartDrawer({ onNavigate, onAuthRequired }: CartDrawerProps) {
  const {
    items, cabinetItems,
    isOpen, closeCart,
    removeFromCart, removeCabinetFromCart,
    updateQuantity, updateCabinetQuantity,
    totalPrice, totalItems,
  } = useCart();
  const { user } = useAuth();

  const handleCheckout = () => {
    if (!user) {
      closeCart();
      onAuthRequired();
      return;
    }
    closeCart();
    onNavigate({ page: 'checkout' });
  };

  const isEmpty = items.length === 0 && cabinetItems.length === 0;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          onClick={closeCart}
        />
      )}
      <div className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'}`}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <ShoppingBag size={20} className="text-stone-700" />
            <h2 className="font-semibold text-stone-900 text-lg">Coșul meu</h2>
            {totalItems > 0 && (
              <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                {totalItems} {totalItems === 1 ? 'produs' : 'produse'}
              </span>
            )}
          </div>
          <button onClick={closeCart} className="p-2 rounded-full hover:bg-stone-100 text-stone-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        {isEmpty ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <div className="w-20 h-20 rounded-full bg-stone-100 flex items-center justify-center mb-4">
              <ShoppingBag size={32} className="text-stone-400" />
            </div>
            <h3 className="text-stone-800 font-semibold text-lg mb-2">Coșul este gol</h3>
            <p className="text-stone-500 text-sm mb-6">Adaugă produse pentru a continua</p>
            <button onClick={closeCart} className="bg-amber-600 text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-amber-700 transition-colors">
              Continuă cumpărăturile
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {items.map(item => (
                <div key={item.product.id} className="flex gap-4 py-4 border-b border-stone-100 last:border-0">
                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-stone-100">
                    {item.product.image_url ? (
                      <img src={item.product.image_url} alt={item.product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Box size={24} className="text-stone-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate">{item.product.name}</p>
                    <p className="text-xs text-stone-500 mt-0.5">{item.product.color}</p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-7 h-7 rounded-full border border-stone-200 flex items-center justify-center hover:bg-stone-100 transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-semibold w-5 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-7 h-7 rounded-full border border-stone-200 flex items-center justify-center hover:bg-stone-100 transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-stone-900">
                          {(item.product.price * item.quantity).toLocaleString('ro-RO')} RON
                        </span>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-stone-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {cabinetItems.map(item => (
                <div key={item.itemId} className="flex gap-4 py-4 border-b border-stone-100 last:border-0">
                  <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-stone-100">
                    {item.cabinet.preview_image_url ? (
                      <img src={item.cabinet.preview_image_url} alt={item.cabinet.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Box size={24} className="text-stone-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-900 line-clamp-2">{item.cabinet.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      {item.corpMaterial && (
                        <span className="text-xs text-stone-500">
                          Corp: <span className="font-medium text-stone-700">{item.corpMaterial.code}</span>
                        </span>
                      )}
                      {item.frontMaterial && (
                        <>
                          <span className="text-stone-300 text-xs">·</span>
                          <span className="text-xs text-stone-500">
                            Front: <span className="font-medium text-stone-700">{item.frontMaterial.code}</span>
                          </span>
                        </>
                      )}
                      {!item.frontMaterial && (
                        <span className="text-xs text-stone-400">Fără front</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateCabinetQuantity(item.itemId, item.quantity - 1)}
                          className="w-7 h-7 rounded-full border border-stone-200 flex items-center justify-center hover:bg-stone-100 transition-colors"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-semibold w-5 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateCabinetQuantity(item.itemId, item.quantity + 1)}
                          className="w-7 h-7 rounded-full border border-stone-200 flex items-center justify-center hover:bg-stone-100 transition-colors"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-stone-900">
                          {(item.unitPrice * item.quantity).toLocaleString('ro-RO')} RON
                        </span>
                        <button
                          onClick={() => removeCabinetFromCart(item.itemId)}
                          className="text-stone-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-6 py-5 border-t border-stone-100 bg-stone-50">
              <div className="flex justify-between items-center mb-2">
                <span className="text-stone-600 text-sm">Subtotal</span>
                <span className="font-semibold text-stone-900">{totalPrice.toLocaleString('ro-RO')} RON</span>
              </div>
              <div className="flex justify-between items-center mb-4">
                <span className="text-stone-600 text-sm">Livrare</span>
                <span className="text-green-600 text-sm font-medium">Gratuită</span>
              </div>
              <div className="flex justify-between items-center mb-5 pt-3 border-t border-stone-200">
                <span className="font-semibold text-stone-900">Total</span>
                <span className="text-xl font-bold text-stone-900">{totalPrice.toLocaleString('ro-RO')} RON</span>
              </div>
              <button onClick={handleCheckout} className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3.5 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm">
                Finalizează comanda <ArrowRight size={16} />
              </button>
              <button onClick={closeCart} className="w-full mt-2 py-2.5 text-stone-600 text-sm hover:text-stone-900 transition-colors">
                Continuă cumpărăturile
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
