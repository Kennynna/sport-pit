import { ArrowUpRight, Send } from "lucide-react";
import Link from "next/link";
import { ShopLinks } from "./shop-chrome";
import { SiteNavigation } from "./site-navigation";
import { getCategoryTree } from "@/lib/catalog";
import { siteConfig } from "@/lib/contacts";

function Instagram({ size }: { size: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.8" r="1" fill="currentColor" stroke="none" />
  </svg>;
}

function WhatsApp({ size }: { size: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M3 21l1.5-4A9 9 0 1 1 8 20L3 21Z" strokeLinejoin="round" />
    <path d="m8.7 7.8 1.5 2.5-.8 1a7 7 0 0 0 3.2 3.2l1-.8 2.6 1.5c.3.2.3.5.2.8-.5 1-1.6 1.5-2.7 1.2-3.5-.8-6.2-3.4-7-7-.2-1 .4-2.1 1.2-2.5.3-.2.5-.2.8.1Z" fill="currentColor" stroke="none" />
  </svg>;
}

const socialIcons = { Telegram: Send, Instagram, WhatsApp };

export function Logo() {
  return (
    <Link href="/" className="wordmark" aria-label={`${siteConfig.name} — главная`}>
      {siteConfig.name.toUpperCase()}
      <span className="wordmark-stripes" aria-hidden />
    </Link>
  );
}

export function Header() {
  return (
    <header className="site-header">
      <div className="container header-row">
        <Logo />
        {/* Если каталог недоступен, меню остаётся рабочим, но без списка разделов. */}
        <SiteNavigation categories={getCategoryTree().catch(() => [])} />
        <ShopLinks />
        <Link className="header-catalog" href="/catalog">В каталог <ArrowUpRight size={18} aria-hidden /></Link>
      </div>
    </header>
  );
}

export function SocialLinks({ cards = false }: { cards?: boolean }) {
  return <div className={cards ? "social-cards" : "social-links"}>
    {siteConfig.socials.map((social) => {
      const Icon = socialIcons[social.name];
      return (
        <a key={social.name} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.name}>
          <Icon size={cards ? 29 : 19} aria-hidden />
          {cards && <><span><strong>{social.name}</strong><small>{social.label}</small></span><ArrowUpRight size={21} aria-hidden /></>}
        </a>
      );
    })}
  </div>;
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="stripe-rule" aria-hidden />
      <div className="container footer-row">
        <Logo />
        <nav aria-label="Навигация в подвале"><Link href="/catalog">Каталог</Link><Link href="/cart">Корзина</Link><Link href="/contacts">Контакты</Link></nav>
        <SocialLinks />
      </div>
    </footer>
  );
}
