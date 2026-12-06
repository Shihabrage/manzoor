import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_BRAND_CONTENT,
  formatDisplayPrice,
  getBrandContent,
  getCategories,
  getProducts,
  type BrandContent,
  type Category,
  type CurrencyCode,
  type Product,
} from './store-api';

export type CartItem = {
  slug: string;
  category_slug: string;
  name: string;
  price: number;
  image: string;
  image_alt: string;
  quantity: number;
  stock: number;
};

type StoreContextValue = {
  pathname: string;
  navigate: (to: string) => void;
  brand: BrandContent;
  categories: Category[];
  products: Product[];
  loading: boolean;
  refreshCatalog: () => Promise<void>;
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  formatPrice: (bdtAmount: number) => string;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (slug: string, quantity: number) => void;
  removeFromCart: (slug: string) => void;
  clearCart: () => void;
  wishlist: string[];
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
  toggleWishlist: (slug: string) => void;
  isWishlisted: (slug: string) => boolean;
  toast: string;
  showToast: (msg: string) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'manzoor_cart_v1';
const WISHLIST_KEY = 'manzoor_wishlist_v1';
const CURRENCY_KEY = 'manzoor_currency_v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [brand, setBrand] = useState<BrandContent>(DEFAULT_BRAND_CONTENT);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY);
      if (saved === 'USD' || saved === 'GBP' || saved === 'BDT') return saved;
    } catch {
      // ignore
    }
    return 'BDT';
  });

  const [cart, setCart] = useState<CartItem[]>(() =>
    readJsonStorage<CartItem[]>(CART_KEY, []).filter(
      (item) => !['everyday-jewelry', 'jewelry', 'exclusive'].includes((item.category_slug || '').toLowerCase()),
    ),
  );
  const [wishlist, setWishlist] = useState<string[]>(() => readJsonStorage<string[]>(WISHLIST_KEY, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const formatPrice = useCallback((bdtAmount: number) => formatDisplayPrice(bdtAmount, currency), [currency]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [rawPath, hash] = to.split('#');
    const targetPath = rawPath || '/';
    if (targetPath !== window.location.pathname || (hash && window.location.hash !== `#${hash}`)) {
      window.history.pushState({}, '', hash ? `${targetPath}#${hash}` : targetPath);
      setPathname(targetPath);
    }
    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const [b, c, p] = await Promise.all([
        getBrandContent().catch(() => DEFAULT_BRAND_CONTENT),
        getCategories().catch(() => []),
        getProducts().catch(() => []),
      ]);
      setBrand(b);
      setCategories(c);
      setProducts(p);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const addToCart = useCallback(
    (product: Product, quantity = 1, openDrawer = false) => {
      if (['everyday-jewelry', 'jewelry', 'exclusive'].includes((product.category_slug || '').toLowerCase())) {
        showToast('Exclusive pieces are available by private inquiry only.');
        return;
      }
      if (product.stock <= 0) {
        showToast(`${product.name} is currently reserved.`);
        return;
      }
      setCart((prev) => {
        const existing = prev.find((item) => item.slug === product.slug);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.slug === product.slug
              ? { ...item, price: product.price, stock: product.stock, quantity: nextQty }
              : item,
          );
        }
        return [
          ...prev,
          {
            slug: product.slug,
            category_slug: product.category_slug,
            name: product.name,
            price: product.price,
            image: product.image,
            image_alt: product.image_alt,
            quantity: Math.min(product.stock, Math.max(1, quantity)),
            stock: product.stock,
          },
        ];
      });
      if (openDrawer) {
        setCartOpen(true);
      } else {
        showToast(`Added "${product.name}" to your bag`);
      }
      void import('@/lib/analytics').then(({ trackAddToCart }) => trackAddToCart(product, Math.max(1, quantity)));
    },
    [showToast],
  );

  const updateCartQty = useCallback((slug: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.slug !== slug));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.slug === slug ? { ...item, quantity: Math.min(item.stock || 20, quantity) } : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback((slug: string) => {
    setCart((prev) => prev.filter((item) => item.slug !== slug));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (slug: string) => {
      setWishlist((prev) => {
        if (prev.includes(slug)) {
          showToast('Removed from wishlist');
          return prev.filter((s) => s !== slug);
        }
        showToast('Saved to your wishlist');
        return [...prev, slug];
      });
    },
    [showToast],
  );

  const isWishlisted = useCallback((slug: string) => wishlist.includes(slug), [wishlist]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  const value: StoreContextValue = {
    pathname,
    navigate,
    brand,
    categories,
    products,
    loading,
    refreshCatalog,
    currency,
    setCurrency,
    formatPrice,
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    wishlist,
    wishlistOpen,
    setWishlistOpen,
    toggleWishlist,
    isWishlisted,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
