import Link from "next/link";
import { categoryHref } from "@/lib/categories";
import { formatPrice, type Product } from "@/lib/products";
import { ProductActions } from "./product-actions";
import { CardMedia } from "./product-media";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <CardMedia product={product} />
      <div className="product-card-body">
        <h3><Link className="product-card-link" href={`/product/${product.slug}`}>{product.title}</Link></h3>
        <p className="product-price">{formatPrice(product.price)}{product.oldPrice !== null && <> <s aria-label="Цена без скидки">{formatPrice(product.oldPrice)}</s></>}</p>
        <Link className="card-category" href={categoryHref(product.category)}>{product.categoryName}</Link>
        <ProductActions slug={product.slug} title={product.title} />
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ label }: { label: string }) {
  return <div className="product-grid skeleton-grid" role="status" aria-label={label}>
    {Array.from({ length: 4 }, (_, index) => <div key={index} className="skeleton-card" />)}
  </div>;
}

export function ProductGrid({ products }: { products: Product[] }) {
  return <div className="product-grid">{products.map((product) => <ProductCard key={product.slug} product={product} />)}</div>;
}
