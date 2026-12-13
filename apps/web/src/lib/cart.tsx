'use client';

import {
  cartLineKey,
  priceCart,
  type CartLine,
  type CartTotals,
  type DeliveryZoneId,
  type Product,
} from '@boldstone/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';

// v2: Australian shop (AUD, beans or ground). Carts saved before the switch are dropped.
const STORAGE_KEY = 'boldstone.cart.v2';

type Action =
  | { type: 'add'; line: Omit<CartLine, 'key'> }
  | { type: 'set-qty'; key: string; quantity: number }
  | { type: 'remove'; key: string }
  | { type: 'clear' }
  | { type: 'hydrate'; lines: CartLine[] };

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case 'hydrate':
      return action.lines;
    case 'add': {
      const key = cartLineKey(action.line);
      const existing = state.find((l) => l.key === key);
      if (existing) {
        return state.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, l.quantity + action.line.quantity) } : l));
      }
      return [...state, { ...action.line, key }];
    }
    case 'set-qty':
      if (action.quantity <= 0) return state.filter((l) => l.key !== action.key);
      return state.map((l) => (l.key === action.key ? { ...l, quantity: Math.min(20, action.quantity) } : l));
    case 'remove':
      return state.filter((l) => l.key !== action.key);
    case 'clear':
      return [];
  }
}

interface CartContextValue {
  lines: CartLine[];
  products: Product[];
  count: number;
  totals: (zone?: DeliveryZoneId) => CartTotals;
  add: (line: Omit<CartLine, 'key'>) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  /** Last line added — drives the "added to bag" confirmation. */
  lastAdded: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ products, children }: { products: Product[]; children: ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  // Restore the cart from this device. Storage can be unavailable (private mode) — the cart still works.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartLine[];
        if (Array.isArray(parsed)) dispatch({ type: 'hydrate', lines: parsed });
      }
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, hydrated]);

  const add = useCallback((line: Omit<CartLine, 'key'>) => {
    dispatch({ type: 'add', line });
    setLastAdded(cartLineKey(line));
    setOpen(true);
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      products,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      totals: (zone) => priceCart(lines, products, zone),
      add,
      setQuantity: (key, quantity) => dispatch({ type: 'set-qty', key, quantity }),
      remove: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      lastAdded,
    }),
    [lines, products, add, isOpen, lastAdded],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
