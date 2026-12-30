import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductActions } from "@/components/product-actions";
import { ProductGrid } from "@/components/product-card";
import { ProductGallery } from "@/components/product-media";
import { decodeSegment, getCategoryTree, getProduct, getRelated } from "@/lib/catalog";
import { categoryHref } from "@/lib/categories";
import { siteConfig } from "@/lib/contacts";
import { formatPrice } from "@/lib/products";

type Props = PageProps<"/product/[slug]">;

async function findProduct(params: Props["params"]) {
  return await getProduct(decodeSegment((await params).slug)) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await findProduct(params);
  const description = `${product.description || `${product.title}. Розничная цена и характеристики товара.`} ${siteConfig.name}.`;
  return { title: product.title, description, openGraph: { title: product.title, siteName: siteConfig.name, description, images: product.images } };
}

function ProductSkeleton() {
  return <>
    <Breadcrumbs current="Каталог" />
    <div className="product-detail" aria-hidden>
      <div className="skeleton-block skeleton-gallery" />
      <div className="product-info">
        <div className="skeleton-block skeleton-title" />
        <div className="skeleton-block skeleton-price" />
        <div className="skeleton-block skeleton-text" />
      </div>
    </div>
    <div className="section product-grid" aria-hidden>
      {Array.from({ length: 4 }, (_, index) => <div key={index} className="skeleton-card" />)}
    </div>
  </>;
}

async function ProductDetails({ params }: Pick<Props, "params">) {
  const product = await findProduct(params);
  const [tree, related] = await Promise.all([getCategoryTree(), getRelated(product)]);
  const category = tree.find((item) => item.slug === product.category);
  const child = category?.children.find((item) => item.slug === product.subcategory);
  const trail = [{ label: "Каталог", href: "/catalog" }];
  if (category) trail.push({ label: category.name, href: categoryHref(category.slug) });
  if (category && child) trail.push({ label: child.name, href: categoryHref(category.slug, child.slug) });
  const structured = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    ...(product.images.length ? { image: product.images } : {}),
    ...(product.description ? { description: product.description } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    ...(product.price === null ? {} : { offers: { "@type": "Offer", price: product.price, priceCurrency: "RUB" } }),
  };
  return <>
    <Breadcrumbs trail={trail} current={product.title} />
    <div className="product-detail">
      <ProductGallery key={product.slug} product={product} />
      <div className="product-info">
        {category && <Link className="card-category" href={categoryHref(category.slug)}>{category.name}</Link>}
        <h1>{product.title}</h1>
        <p className="detail-price">{formatPrice(product.price)}{product.oldPrice !== null && <> <s aria-label="Цена без скидки">{formatPrice(product.oldPrice)}</s></>}</p>
        <ProductActions slug={product.slug} title={product.title} />
        {product.details.length > 0 && <div className="attributes">
          <h2>Характеристики</h2>
          <table><tbody>{product.details.map(({ label, value }) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody></table>
        </div>}
        {product.description && (product.description.length > 430 ? (
          <details className="description"><summary>Описание</summary><p>{product.description}</p></details>
        ) : <section className="description"><h2>Описание</h2><p>{product.description}</p></section>)}
      </div>
    </div>
    {related.length > 0 && <section className="section" aria-labelledby="related-title">
      <div className="section-lead"><h2 id="related-title">Похожие товары</h2></div>
      <ProductGrid products={related} />
    </section>}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
  </>;
}

export default function ProductPage({ params }: Props) {
  return <div className="container inner-page">
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={params} />
    </Suspense>
  </div>;
}
