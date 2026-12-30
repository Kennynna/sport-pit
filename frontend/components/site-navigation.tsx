"use client";

import { ArrowDown, ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { Suspense, use, useEffect, useRef } from "react";
import { categoryHref, type Category } from "@/lib/categories";

type MenuProps = { categories: Promise<Category[]>; onSelect: () => void };

function MegaMenuCategories({ categories, onSelect }: MenuProps) {
  return use(categories).map((category) => (
    <div key={category.slug}>
      <Link onClick={onSelect} href={categoryHref(category.slug)} className="menu-heading">{category.name}</Link>
      {category.children.map((child) => (
        <Link key={child.slug} onClick={onSelect} href={categoryHref(category.slug, child.slug)}>{child.name}</Link>
      ))}
    </div>
  ));
}

function DrawerCategories({ categories, onSelect }: MenuProps) {
  return use(categories).map((category) => category.children.length ? (
    <details key={category.slug} name="catalog-accordion">
      <summary>{category.name} <ArrowDown size={16} aria-hidden /></summary>
      <Link href={categoryHref(category.slug)} onClick={onSelect}>Все в разделе</Link>
      {category.children.map((child) => <Link key={child.slug} href={categoryHref(category.slug, child.slug)} onClick={onSelect}>{child.name}</Link>)}
    </details>
  ) : <Link key={category.slug} href={categoryHref(category.slug)} onClick={onSelect}>{category.name}</Link>);
}

export function SiteNavigation({ categories }: { categories: Promise<Category[]> }) {
  const panel = useRef<HTMLDetailsElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);

  function closeMenus() {
    if (panel.current) panel.current.open = false;
    drawer.current?.close();
  }

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (panel.current?.open && !panel.current.contains(event.target as Node)) {
        panel.current.open = false;
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && panel.current?.open) {
        panel.current.open = false;
        panel.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    const desktop = window.matchMedia("(min-width: 860px)");
    const closeOnResize = () => {
      if (desktop.matches) drawer.current?.close();
      else if (panel.current) panel.current.open = false;
    };
    desktop.addEventListener("change", closeOnResize);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnResize);
    };
  }, []);

  return (
    <>
      <nav aria-label="Основная навигация" className="desktop-nav">
        <Link href="/">Главная</Link>
        <details ref={panel} className="catalog-panel">
          <summary>Каталог <ArrowDown size={15} aria-hidden /></summary>
          <div className="mega-menu">
            <Link href="/catalog" className="menu-all" onClick={closeMenus}>Смотреть весь каталог <ArrowUpRight size={17} aria-hidden /></Link>
            <div className="mega-grid">
              <Suspense><MegaMenuCategories categories={categories} onSelect={closeMenus} /></Suspense>
            </div>
          </div>
        </details>
        <Link href="/#recommendations">Рекомендации</Link>
        <Link href="/contacts">Контакты</Link>
      </nav>
      <button ref={mobileToggle} type="button" className="mobile-toggle icon-button" aria-label="Открыть меню" aria-haspopup="dialog" aria-controls="mobile-menu" onClick={() => drawer.current?.showModal()}>
        <Menu size={23} aria-hidden />
      </button>
      <dialog id="mobile-menu" ref={drawer} className="mobile-drawer" aria-label="Меню сайта" onClose={() => {
        if (mobileToggle.current?.getClientRects().length) mobileToggle.current.focus();
      }} onClick={(event) => {
        if (event.target === event.currentTarget) closeMenus();
      }}>
        <nav className="drawer-body" aria-label="Мобильная навигация">
          <div className="drawer-heading"><strong>Меню</strong><button type="button" aria-label="Закрыть меню" className="icon-button" onClick={closeMenus}><X size={21} aria-hidden /></button></div>
          <Link href="/" onClick={closeMenus}>Главная</Link>
          <Link className="menu-all" href="/catalog" onClick={closeMenus}>Весь каталог <ArrowUpRight size={18} aria-hidden /></Link>
          <Suspense><DrawerCategories categories={categories} onSelect={closeMenus} /></Suspense>
          <Link href="/#recommendations" onClick={closeMenus}>Рекомендации</Link>
          <Link href="/contacts" onClick={closeMenus}>Контакты</Link>
        </nav>
      </dialog>
    </>
  );
}
