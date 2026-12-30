import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CartView } from "@/components/cart-view";
import { SocialLinks } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Корзина",
  description: "Избранные товары, состав заказа и связь с продавцом.",
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return <div className="container inner-page">
    <Breadcrumbs current="Корзина" />
    <h1>Корзина</h1>
    <CartView />
    <section className="section" aria-labelledby="discuss-title">
      <div className="section-lead"><h2 id="discuss-title">Обсудить заказ</h2></div>
      <p className="discuss-hint">Скопируйте заказ и отправьте его нам в удобном мессенджере. Там же договоримся об оплате и получении.</p>
      <SocialLinks cards />
    </section>
  </div>;
}
