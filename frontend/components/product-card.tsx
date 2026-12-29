import Link from "next/link";
import { categoryHref } from "@/lib/categories";
import { formatPrice, getCategoryTree, type Product } from "@/lib/products";
import { ProductActions } from "./product-actions";
import { CardMedia } from "./product-media";

export function ProductCard({ product }: { product: Product }) {
  const group = getCategoryTree().find((item) => item.slug === product.category);
  return (
    <article className="product-card">
      <CardMedia product={product} />
      <div className="product-card-body">
        <h3><Link className="product-card-link" href={`/product/${product.slug}`}>{product.title}</Link></h3>
        <p className="product-price">{formatPrice(product.price)}</p>
        <Link className="card-category" href={categoryHref(product.category)}>{group?.name ?? "Каталог"}</Link>
        <ProductActions />
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return <div className="product-grid">{products.map((product) => <ProductCard key={product.slug} product={product} />)}</div>;
}
