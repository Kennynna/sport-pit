import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Product } from "./products.ts";

export const maxQuantity = 999;
export type CartItem = { slug: string; quantity: number };
type Toast = { id: number; text: string; tone: "ok" | "error" };

type ShopState = {
  cart: CartItem[];
  favorites: string[];
  /** Данные товаров с сервера. В браузере не сохраняются, чтобы цены и наличие всегда были свежими. */
  products: Record<string, Product>;
  /** Сохранённое состояние прочитано из браузера. */
  ready: boolean;
  syncing: boolean;
  failed: boolean;
  /** Сколько позиций убрано из корзины, потому что их больше нет в продаже. */
  removed: number;
  toast: Toast | null;
  addToCart: (...slugs: string[]) => void;
  setQuantity: (slug: string, quantity: number) => void;
  removeFromCart: (slug: string) => void;
  clearCart: () => void;
  toggleFavorite: (slug: string) => void;
  applyCatalog: (requested: string[], found: Product[]) => void;
  notify: (text: string, tone?: Toast["tone"]) => void;
};

const limit = (quantity: number) => Math.min(maxQuantity, Math.max(1, Math.trunc(quantity) || 1));

/** Содержимое localStorage может быть старым или испорченным, поэтому берём только корректные записи. */
export function restore(saved: unknown): Pick<ShopState, "cart" | "favorites"> {
  const { cart, favorites } = (saved ?? {}) as { cart?: unknown; favorites?: unknown };
  const quantities = new Map<string, number>();
  for (const item of Array.isArray(cart) ? cart as Partial<CartItem>[] : []) {
    if (typeof item?.slug === "string" && Number(item.quantity) > 0) quantities.set(item.slug, limit((quantities.get(item.slug) ?? 0) + Number(item.quantity)));
  }
  return {
    cart: [...quantities].map(([slug, quantity]) => ({ slug, quantity })),
    favorites: [...new Set((Array.isArray(favorites) ? favorites : []).filter((slug): slug is string => typeof slug === "string"))],
  };
}

export const useShop = create<ShopState>()(persist((set, get) => {
  // Клик может опередить чтение сохранённой корзины. Без этого он перезаписал бы её.
  const change = (update: (state: ShopState) => Partial<ShopState>) => { hydrateShop(); set(update); };
  return {
    cart: [],
    favorites: [],
    products: {},
    ready: false,
    syncing: false,
    failed: false,
    removed: 0,
    toast: null,
    addToCart: (...slugs) => change((state) => ({
      cart: slugs.reduce((cart, slug) => cart.some((item) => item.slug === slug)
        ? cart.map((item) => item.slug === slug ? { slug, quantity: limit(item.quantity + 1) } : item)
        : [...cart, { slug, quantity: 1 }], state.cart),
    })),
    setQuantity: (slug, quantity) => change(({ cart }) => ({ cart: cart.map((item) => item.slug === slug ? { slug, quantity: limit(quantity) } : item) })),
    removeFromCart: (slug) => change(({ cart }) => ({ cart: cart.filter((item) => item.slug !== slug) })),
    clearCart: () => change(() => ({ cart: [], removed: 0 })),
    toggleFavorite: (slug) => change(({ favorites }) => ({
      favorites: favorites.includes(slug) ? favorites.filter((item) => item !== slug) : [...favorites, slug],
    })),
    applyCatalog: (requested, found) => set((state) => {
      const available = new Set(found.map((product) => product.slug));
      const gone = new Set(requested.filter((slug) => !available.has(slug)));
      const cart = state.cart.filter((item) => !gone.has(item.slug));
      return {
        products: { ...state.products, ...Object.fromEntries(found.map((product) => [product.slug, product])) },
        cart,
        favorites: state.favorites.filter((slug) => !gone.has(slug)),
        removed: state.removed + state.cart.length - cart.length,
      };
    }),
    notify: (text, tone = "ok") => set({ toast: { id: (get().toast?.id ?? 0) + 1, text, tone } }),
  };
}, {
  name: "groz-pit-shop",
  version: 1,
  storage: createJSONStorage(() => localStorage),
  partialize: ({ cart, favorites }) => ({ cart, favorites }),
  merge: (saved, current) => ({ ...current, ...restore(saved) }),
  skipHydration: true,
}));

/** `persist` отсутствует, если браузер запретил localStorage: тогда корзина живёт до закрытия страницы. */
export function hydrateShop() {
  if (useShop.getState().ready) return;
  void useShop.persist?.rehydrate();
  useShop.setState({ ready: true });
}

/** Обновляет цены и убирает из корзины и избранного то, чего больше нет в каталоге. */
export async function syncShop() {
  hydrateShop();
  const { cart, favorites } = useShop.getState();
  const slugs = [...new Set([...cart.map((item) => item.slug), ...favorites])];
  if (!slugs.length) return;
  useShop.setState({ syncing: true });
  try {
    const found: Product[] = [];
    for (let i = 0; i < slugs.length; i += 50) {
      const response = await fetch(`/api/products?slugs=${slugs.slice(i, i + 50).map(encodeURIComponent).join(",")}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      found.push(...await response.json() as Product[]);
    }
    useShop.getState().applyCatalog(slugs, found);
    useShop.setState({ failed: false });
  } catch {
    // При ошибке сервера корзину не трогаем: отсутствие ответа не значит, что товар удалён.
    useShop.setState({ failed: true });
  } finally {
    useShop.setState({ syncing: false });
  }
}
