"use client";

import { Heart } from "lucide-react";
import { useShop } from "@/lib/shop";

export function BuyBundle({ slugs }: { slugs: string[] }) {
  const { addToCart, notify } = useShop.getState();

  return <button className="button button-outline" type="button" onClick={() => { addToCart(...slugs); notify(`Комплекс добавлен в корзину, товаров: ${slugs.length}`); }}>Купить комплекс</button>;
}

export function ProductActions({ slug, title }: { slug: string; title: string }) {
  const favorite = useShop((state) => state.favorites.includes(slug));
  const { addToCart, toggleFavorite, notify } = useShop.getState();

  return <div className="product-actions">
    <button className="button button-outline" type="button" onClick={() => { addToCart(slug); notify(`Добавлено в корзину: ${title}`); }}>В корзину</button>
    <button className="icon-button favorite-button" type="button" aria-label="В избранное" aria-pressed={favorite} onClick={() => toggleFavorite(slug)}><Heart size={20} aria-hidden /></button>
  </div>;
}
