import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { showMessage } from '@/core/ui/dialogs';
import { reportError } from '@/core/errors/AppError';
import { useSession } from '@/features/auth/viewmodel/useSession';
import type { Product } from '@/features/catalogue/model/types';
import { addLine, cartTotals, removeLine, setLineQuantity } from '@/features/cart/model/cartLogic';
import { loadCart, saveCart } from '@/features/cart/model/cartRepository';
import type { CartItem } from '@/features/cart/model/types';

type CartValue = {
  items: CartItem[];
  itemCount: number;
  total: number;
  loading: boolean;
  addToCart: (product: Product, size?: string, quantity?: number) => boolean;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeFromCart: (lineId: string) => void;
  isInCart: (productId: string) => boolean;
  clearCart: () => void;
};

const CartContext = createContext<CartValue | null>(null);

/**
 * Shared cart ViewModel. Updates the screen immediately (optimistic) and saves to SQLite
 * in the background; if saving fails the previous cart is restored and the user is told.
 */
export function CartProvider({ children }: PropsWithChildren) {
  const { user } = useSession();
  const userId = user?.id ?? null;
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    if (!userId) {
      setItems([]);
      return;
    }
    let active = true;
    setLoading(true);
    loadCart(userId)
      .then((saved) => active && setItems(saved))
      .catch((error) => showMessage('Cart', reportError('loadCart', error, 'Your saved cart could not be loaded.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [userId]);

  function commit(next: CartItem[]) {
    const previous = itemsRef.current;
    setItems(next);
    if (!userId) return;
    saveCart(userId, next).catch((error) => {
      setItems(previous);
      showMessage('Cart not saved', reportError('saveCart', error));
    });
  }

  function addToCart(product: Product, size?: string, quantity = 1) {
    try {
      commit(addLine(itemsRef.current, product, size, quantity));
      return true;
    } catch (error) {
      showMessage('Could not add to cart', error instanceof Error ? error.message : 'Please try again.');
      return false;
    }
  }

  const { itemCount, total } = cartTotals(items);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        total,
        loading,
        addToCart,
        updateQuantity: (lineId, quantity) => commit(setLineQuantity(itemsRef.current, lineId, quantity)),
        removeFromCart: (lineId) => commit(removeLine(itemsRef.current, lineId)),
        isInCart: (productId) => items.some((item) => item.product.id === productId),
        clearCart: () => commit([]),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be inside CartProvider');
  return value;
}
