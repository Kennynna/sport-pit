"use client";

import { Heart } from "lucide-react";
import type { MouseEventHandler } from "react";

export function ProductActions({ onBuy, onFavorite }: {
  onBuy?: MouseEventHandler<HTMLButtonElement>;
  onFavorite?: MouseEventHandler<HTMLButtonElement>;
}) {
  return <div className="product-actions">
    <button className="button button-outline" type="button" aria-disabled={!onBuy} onClick={onBuy}>Купить</button>
    <button className="icon-button" type="button" aria-label="В избранное" aria-disabled={!onFavorite} onClick={onFavorite}><Heart size={20} aria-hidden /></button>
  </div>;
}
