import { createContext, useContext, useState, ReactNode } from 'react';
import { CartItem, CabinetCartItem, Product, ShopCabinet, Material } from '../lib/types';

interface CartContextType {
  items: CartItem[];
  cabinetItems: CabinetCartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  addCabinetToCart: (
    cabinet: ShopCabinet,
    quantity: number,
    corpMaterial: Material | null,
    frontMaterial: Material | null,
    withFront: boolean,
    unitPrice: number,
  ) => void;
  removeFromCart: (productId: string) => void;
  removeCabinetFromCart: (itemId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateCabinetQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [cabinetItems, setCabinetItems] = useState<CabinetCartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const addToCart = (product: Product, quantity = 1) => {
    setItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, { product, quantity }];
    });
    setIsOpen(true);
  };

  const addCabinetToCart = (
    cabinet: ShopCabinet,
    quantity: number,
    corpMaterial: Material | null,
    frontMaterial: Material | null,
    withFront: boolean,
    unitPrice: number,
  ) => {
    const effectiveFront = withFront ? frontMaterial : null;
    const itemId = `${cabinet.id}__${corpMaterial?.id ?? 'none'}__${effectiveFront?.id ?? 'none'}`;

    setCabinetItems(prev => {
      const existing = prev.find(i => i.itemId === itemId);
      if (existing) {
        return prev.map(i =>
          i.itemId === itemId
            ? { ...i, quantity: i.quantity + quantity }
            : i
        );
      }
      return [...prev, {
        itemId,
        cabinet,
        quantity,
        corpMaterialId: corpMaterial?.id ?? null,
        frontMaterialId: effectiveFront?.id ?? null,
        corpMaterial: corpMaterial ?? undefined,
        frontMaterial: effectiveFront ?? undefined,
        unitPrice,
      }];
    });
    setIsOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setItems(prev => prev.filter(i => i.product.id !== productId));
  };

  const removeCabinetFromCart = (itemId: string) => {
    setCabinetItems(prev => prev.filter(i => i.itemId !== itemId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems(prev =>
      prev.map(i => (i.product.id === productId ? { ...i, quantity } : i))
    );
  };

  const updateCabinetQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeCabinetFromCart(itemId);
      return;
    }
    setCabinetItems(prev =>
      prev.map(i => (i.itemId === itemId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => {
    setItems([]);
    setCabinetItems([]);
  };

  const totalItems =
    items.reduce((sum, i) => sum + i.quantity, 0) +
    cabinetItems.reduce((sum, i) => sum + i.quantity, 0);

  const totalPrice =
    items.reduce((sum, i) => sum + i.product.price * i.quantity, 0) +
    cabinetItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <CartContext.Provider value={{
      items, cabinetItems,
      addToCart, addCabinetToCart,
      removeFromCart, removeCabinetFromCart,
      updateQuantity, updateCabinetQuantity,
      clearCart,
      totalItems, totalPrice,
      isOpen, openCart: () => setIsOpen(true), closeCart: () => setIsOpen(false)
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
