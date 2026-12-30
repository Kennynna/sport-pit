"use client";

import { ArrowUpRight, Copy, HeartOff, Minus, Plus, RotateCw, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import { ProductThumb } from "./product-media";
import { copyText } from "@/lib/clipboard";
import { lineTotal, orderText, orderTotals } from "@/lib/order";
import { formatPrice, type Product } from "@/lib/products";
import { maxQuantity, syncShop, useShop } from "@/lib/shop";

function Row({ product, children }: { product: Product; children: ReactNode }) {
  return <li className="order-row">
    <ProductThumb product={product} />
    <div className="order-info">
      <Link href={`/product/${product.slug}`}>{product.title}</Link>
      <span>{formatPrice(product.price)}{product.oldPrice !== null && <> <s aria-label="Цена без скидки">{formatPrice(product.oldPrice)}</s></>}</span>
    </div>
    {children}
  </li>;
}

function LoadingRows({ label }: { label: string }) {
  return <div className="order-list" role="status" aria-label={label}>{[0, 1].map((key) => <div key={key} className="skeleton-block order-skeleton" />)}</div>;
}

export function CartView() {
  const { cart, favorites, products, ready, syncing, failed, removed, addToCart, setQuantity, removeFromCart, clearCart, toggleFavorite, notify } = useShop();
  const [confirming, setConfirming] = useState<{ title: string; slug?: string } | null>(null);
  const [manualCopy, setManualCopy] = useState(false);

  useEffect(() => { void syncShop(); }, []);

  const lines = cart.flatMap(({ slug, quantity }) => products[slug] ? [{ product: products[slug], quantity }] : []);
  const liked = favorites.flatMap((slug) => products[slug] ?? []);
  const missing = lines.length < cart.length || liked.length < favorites.length;
  const { units, total, unpriced } = orderTotals(lines);

  async function copyOrder() {
    const copied = await copyText(orderText(lines));
    setManualCopy(!copied);
    if (copied) notify("Заказ скопирован");
    else notify("Не удалось скопировать. Выделите текст заказа и скопируйте его вручную.", "error");
  }

  function confirmRemoval() {
    if (confirming?.slug) removeFromCart(confirming.slug);
    else clearCart();
    setConfirming(null);
  }

  if (failed && missing) return <div className="empty-state cart-error" role="alert">
    <h2>Не удалось загрузить товары</h2>
    <p>Корзина и избранное сохранены. Проверьте соединение и попробуйте ещё раз.</p>
    <button className="button button-primary" type="button" disabled={syncing} onClick={() => void syncShop()}><RotateCw size={18} aria-hidden /> Повторить</button>
  </div>;

  const loading = !ready || missing;
  return <>
    {failed && <p className="cart-notice" role="alert">Не удалось обновить цены. <button type="button" disabled={syncing} onClick={() => void syncShop()}>Повторить</button></p>}
    {removed > 0 && <p className="cart-notice" role="status">Убрали из корзины товары, которых больше нет в продаже: {removed}. <button type="button" onClick={() => useShop.setState({ removed: 0 })}>Понятно</button></p>}

    <section className="section cart-section" id="favorites" aria-labelledby="favorites-title">
      <div className="section-lead"><h2 id="favorites-title">Избранное</h2></div>
      {loading ? <LoadingRows label="Загрузка избранного" /> : liked.length ? <ul className="order-list">
        {liked.map((product) => <Row key={product.slug} product={product}>
          <div className="order-actions">
            <button className="button button-outline" type="button" onClick={() => { addToCart(product.slug); notify(`Добавлено в корзину: ${product.title}`); }}><ShoppingCart size={18} aria-hidden /> Добавить в корзину</button>
            <button className="icon-button" type="button" aria-label={`Удалить из избранного: ${product.title}`} title="Удалить из избранного" onClick={() => toggleFavorite(product.slug)}><HeartOff size={20} aria-hidden /></button>
          </div>
        </Row>)}
      </ul> : <p className="cart-empty">Здесь появятся товары, которые вы отметите сердцем.</p>}
    </section>

    <section className="section cart-section" id="order" aria-labelledby="order-title">
      <div className="section-lead">
        <h2 id="order-title">Товары в корзине</h2>
        {!loading && lines.length > 0 && <button className="button button-outline" type="button" onClick={() => setConfirming({ title: "Очистить корзину?" })}><Trash2 size={18} aria-hidden /> Очистить корзину</button>}
      </div>
      {loading ? <LoadingRows label="Загрузка корзины" /> : lines.length ? <ul className="order-list">
        {lines.map(({ product, quantity }) => <Row key={product.slug} product={product}>
          <div className="order-actions">
            <div className="stepper" role="group" aria-label={`Количество: ${product.title}`}>
              <button className="icon-button" type="button" aria-label="Уменьшить количество" disabled={quantity <= 1} onClick={() => setQuantity(product.slug, quantity - 1)}><Minus size={18} aria-hidden /></button>
              <output aria-live="polite">{quantity}</output>
              <button className="icon-button" type="button" aria-label="Увеличить количество" disabled={quantity >= maxQuantity} onClick={() => setQuantity(product.slug, quantity + 1)}><Plus size={18} aria-hidden /></button>
            </div>
            <strong className="order-sum">{formatPrice(lineTotal({ product, quantity }))}</strong>
            <button className="icon-button" type="button" aria-label={`Удалить из корзины: ${product.title}`} title="Удалить из корзины" onClick={() => setConfirming({ title: "Удалить товар из корзины?", slug: product.slug })}><Trash2 size={19} aria-hidden /></button>
          </div>
        </Row>)}
      </ul> : <div className="empty-state">
        <h3>Корзина пуста</h3>
        <p>Добавьте товары из каталога или из избранного.</p>
        <Link className="button button-primary" href="/catalog">Открыть каталог <ArrowUpRight size={19} aria-hidden /></Link>
      </div>}

      <div className="order-summary">
        <dl>
          <div><dt>Товаров</dt><dd>{loading ? "…" : `${units} шт.`}</dd></div>
          <div className="order-total"><dt>Итого</dt><dd>{loading ? "…" : formatPrice(total)}</dd></div>
        </dl>
        {unpriced && <p>Цену товаров без цены уточнит продавец.</p>}
        <button className="button button-primary" type="button" disabled={loading || !lines.length} onClick={() => void copyOrder()}><Copy size={19} aria-hidden /> Скопировать заказ</button>
      </div>
      {manualCopy && lines.length > 0 && <label className="manual-copy">Текст заказа
        <textarea readOnly rows={lines.length + 5} value={orderText(lines)} onFocus={(event) => event.currentTarget.select()} />
      </label>}
    </section>

    <ConfirmDialog open={confirming !== null} title={confirming?.title ?? ""} confirmLabel={confirming?.slug ? "Удалить" : "Очистить корзину"} onConfirm={confirmRemoval} onCancel={() => setConfirming(null)}>
      <p>{confirming?.slug ? products[confirming.slug]?.title : `Из корзины будут удалены все товары: ${units} шт. Избранное останется.`}</p>
    </ConfirmDialog>
  </>;
}
