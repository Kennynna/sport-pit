"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Gender, Product } from "@/lib/products";

const stickers = {
  M: { text: "М", label: "Подходит мужчинам" },
  F: { text: "Ж", label: "Подходит женщинам" },
  U: { text: "М/Ж", label: "Подходит мужчинам и женщинам" },
};

function Sticker({ gender }: { gender: Gender }) {
  return <span className={`sticker sticker-${gender.toLowerCase()}`} aria-label={stickers[gender].label}>{stickers[gender].text}</span>;
}

function Placeholder() {
  return <div className="media-placeholder">
    <svg viewBox="0 0 170 184" aria-hidden fill="none">
      <path d="M22 131 147 90M25 150l125-41M29 168l125-41" stroke="var(--media-line)" strokeWidth="8" />
      <path d="M56 61h58l11 17c3 5 5 10 5 17v48c0 12-10 21-21 21H61c-12 0-21-9-21-21V95c0-7 2-12 6-17l10-17Z" fill="var(--media-fill)" stroke="currentColor" strokeWidth="3" />
      <rect x="51" y="46" width="68" height="19" rx="4" fill="var(--media-line)" stroke="currentColor" strokeWidth="3" />
      <path d="M62 50v11m11-11v11m12-11v11m12-11v11m11-11v11" stroke="currentColor" strokeWidth="1.5" />
      <path d="M41 94h88v43H41z" fill="var(--media-line)" stroke="currentColor" strokeWidth="2" />
      <path d="M86 100 74 119h10l-2 12 14-18H85l1-13Z" fill="currentColor" />
    </svg>
    <span>Фото отсутствует</span>
  </div>;
}

const cardSizes = "(min-width: 1280px) 285px, (min-width: 1024px) 24vw, (min-width: 650px) 31vw, 48vw";

function ProductImage({ src, alt, sizes, className = "", preload = false }: { src: string; alt: string; sizes: string; className?: string; preload?: boolean }) {
  return <Image src={src} alt={alt} fill sizes={sizes} className={`product-image ${className}`} preload={preload} unoptimized={/^https?:\/\//i.test(src)} />;
}

export function CardMedia({ product }: { product: Product }) {
  const [first, second] = product.images;
  return <div className={`product-media media-${product.category}`}>
    {first ? <ProductImage src={first} alt={product.title} sizes={cardSizes} className={second ? "first-image" : ""} /> : <Placeholder />}
    {second && <ProductImage src={second} alt="" sizes={cardSizes} className="second-image" />}
    <Sticker gender={product.gender} />
  </div>;
}

export function ProductThumb({ product }: { product: Product }) {
  return <div className={`product-media order-thumb media-${product.category}`}>
    {product.images[0] ? <ProductImage src={product.images[0]} alt="" sizes="96px" /> : <Placeholder />}
  </div>;
}

export function ProductGallery({ product }: { product: Product }) {
  const [viewport, carousel] = useEmblaCarousel();
  const [selected, setSelected] = useState(0);
  const multiple = product.images.length > 1;

  useEffect(() => {
    if (!carousel) return;
    const sync = () => setSelected(carousel.selectedScrollSnap());
    carousel.on("select", sync).on("reInit", sync);
    return () => { carousel.off("select", sync).off("reInit", sync); };
  }, [carousel]);

  return <div>
    <div className={`product-media gallery-media media-${product.category}`} aria-label="Фотографии товара">
      {multiple ? <>
        <div ref={viewport} className="gallery-viewport">
          <div className="gallery-track">
            {product.images.map((src, index) => <div key={`${src}-${index}`} className="gallery-slide" aria-hidden={selected !== index}>
              <ProductImage src={src} alt={`${product.title}, фото ${index + 1}`} sizes="(min-width: 900px) 50vw, 100vw" preload={index === 0} />
            </div>)}
          </div>
        </div>
        <div className="gallery-nav">
          <button type="button" className="icon-button" aria-label="Предыдущее фото" onClick={() => carousel?.scrollPrev()} disabled={selected === 0}><ChevronLeft aria-hidden /></button>
          <button type="button" className="icon-button" aria-label="Следующее фото" onClick={() => carousel?.scrollNext()} disabled={selected === product.images.length - 1}><ChevronRight aria-hidden /></button>
        </div>
      </> : product.images[0] ? <ProductImage src={product.images[0]} alt={product.title} sizes="(min-width: 900px) 50vw, 100vw" preload /> : <Placeholder />}
      <Sticker gender={product.gender} />
    </div>
    {multiple && <div className="thumbnails">
      {product.images.map((src, index) => <button key={`${src}-${index}`} type="button" aria-label={`Показать фото ${index + 1}`} aria-pressed={selected === index} onClick={() => carousel?.scrollTo(index)}>
        <ProductImage src={src} alt="" sizes="64px" />
      </button>)}
    </div>}
  </div>;
}
