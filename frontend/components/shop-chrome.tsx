"use client";

import { CircleAlert, CircleCheck, Heart, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { hydrateShop, syncShop, useShop } from "@/lib/shop";

/** Ссылки со счётчиками в шапке. */
export function ShopLinks() {
  const favorites = useShop((state) => state.favorites.length);
  const units = useShop((state) => state.cart.reduce((sum, { quantity }) => sum + quantity, 0));
  return <div className="shop-links">
    <Link className="icon-button" href="/cart#favorites" aria-label={`Избранное, товаров: ${favorites}`}><Heart size={21} aria-hidden />{favorites > 0 && <span className="count-badge">{favorites}</span>}</Link>
    <Link className="icon-button" href="/cart#order" aria-label={`Корзина, товаров: ${units}`}><ShoppingCart size={21} aria-hidden />{units > 0 && <span className="count-badge">{units > 99 ? "99+" : units}</span>}</Link>
  </div>;
}

/** Читает сохранённое состояние, сверяет его с каталогом и следит за другими вкладками. */
export function ShopSync() {
  useEffect(() => {
    hydrateShop();
    void syncShop();
    const refresh = () => void syncShop();
    const follow = (event: StorageEvent) => { if (event.key === useShop.persist?.getOptions().name) void useShop.persist.rehydrate(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", follow);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", follow); };
  }, []);
  return null;
}

export function Toaster() {
  const toast = useShop((state) => state.toast);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => useShop.setState({ toast: null }), toast.tone === "error" ? 6000 : 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  return <div className="toaster" role="status">
    {toast && <p key={toast.id} className="toast" data-tone={toast.tone}>
      {toast.tone === "error" ? <CircleAlert size={20} aria-hidden /> : <CircleCheck size={20} aria-hidden />}<span>{toast.text}</span>
    </p>}
  </div>;
}
