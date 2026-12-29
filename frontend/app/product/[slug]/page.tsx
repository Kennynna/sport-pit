import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductActions } from "@/components/product-actions";
import { ProductGrid } from "@/components/product-card";
import { ProductGallery } from "@/components/product-media";
import { siteConfig } from "@/lib/contacts";
import { categoryHref } from "@/lib/categories";
import { formatPrice, getCategoryTree, getProductBySlug, getProducts, getRelated } from "@/lib/products";

type Props = PageProps<"/product/[slug]">;

export function generateStaticParams() {
  return getProducts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();
  const description = `${product.description ?? `${product.title}. Розничная цена и характеристики товара.`} ${siteConfig.name}.`;
  return { title: product.title, description, openGraph: { title: product.title, siteName: siteConfig.name, description, images: product.images } };
}

export default async function ProductPage({ params }: Props) {
  const product = getProductBySlug((await params).slug);
  if (!product) notFound();
  const category = getCategoryTree().find((item) => item.slug === product.category);
  const child = category?.children.find((item) => item.slug === product.subcategory);
  const trail = [{ label: "Каталог", href: "/catalog" }];
  if (category) trail.push({ label: category.name, href: categoryHref(category.slug) });
  if (category && child) trail.push({ label: child.name, href: categoryHref(category.slug, child.slug) });
  const related = getRelated(product);
  const attributes = Object.entries(product.attributes).filter(([, value]) => value);
  const structured = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    ...(product.images.length ? { image: product.images } : {}),
    ...(product.description ? { description: product.description } : {}),
    ...(product.attributes.Бренд ? { brand: { "@type": "Brand", name: product.attributes.Бренд } } : {}),
    ...(product.price === null ? {} : { offers: { "@type": "Offer", price: product.price, priceCurrency: "RUB" } }),
  };
  return <div className="container inner-page">
    <Breadcrumbs trail={trail} current={product.title} />
    <div className="product-detail">
      <ProductGallery key={product.slug} product={product} />
      <div className="product-info">
        {category && <Link className="card-category" href={categoryHref(category.slug)}>{category.name}</Link>}
        <h1>{product.title}</h1>
        <p className="detail-price">{formatPrice(product.price)}</p>
        <ProductActions />
        {attributes.length > 0 && <div className="attributes">
          <h2>Характеристики</h2>
          <table><tbody>{attributes.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody></table>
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
  </div>;
}
