import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'malang-elektronik-cart';

function readStoredCart() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addToCart = useCallback((product, quantity = 1) => {
    const stock = Number(product?.stock ?? 0);
    const amount = Math.max(1, Math.floor(Number(quantity) || 1));
    if (!product?.id || stock < 1) return { success: false, message: 'Stok produk tidak tersedia.' };

    const existing = items.find((item) => item.product_id === product.id);
    const nextQuantity = (existing?.quantity || 0) + amount;
    if (nextQuantity > stock) {
      return { success: false, message: `Jumlah melebihi stok tersedia (${stock}).` };
    }

    const cartItem = {
      product_id: product.id,
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      price: Number(product.price || 0),
      stock,
      image_url: product.primary_image?.image_url || product.images?.find((image) => image.is_primary)?.image_url || product.images?.[0]?.image_url || '',
      quantity: nextQuantity,
    };
    setItems(existing
      ? items.map((item) => item.product_id === product.id ? cartItem : item)
      : [...items, cartItem]);
    return { success: true, message: 'Produk ditambahkan ke keranjang.' };
  }, [items]);

  const updateQuantity = useCallback((productId, quantity) => {
    const amount = Math.floor(Number(quantity));
    setItems((current) => current.map((item) => item.product_id === productId
      ? { ...item, quantity: Math.min(item.stock, Math.max(1, Number.isFinite(amount) ? amount : 1)) }
      : item));
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((current) => current.filter((item) => item.product_id !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const itemCount = useMemo(() => items.reduce((total, item) => total + item.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((total, item) => total + item.price * item.quantity, 0), [items]);

  const value = useMemo(() => ({ items, itemCount, subtotal, addToCart, updateQuantity, removeItem, clearCart }), [items, itemCount, subtotal, addToCart, updateQuantity, removeItem, clearCart]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart harus digunakan di dalam CartProvider.');
  return context;
}
