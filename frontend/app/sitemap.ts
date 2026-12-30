import type { MetadataRoute } from "next";
import { categoryHref } from "@/lib/categories";
import { getCategoryTree, getProducts } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.SITE_URL ?? "http://localhost:3000";
  const [tree, products] = await Promise.all([getCategoryTree(), getProducts()]);
  const groups = tree.flatMap((category) => [
    categoryHref(category.slug),
    ...category.children.map((child) => categoryHref(category.slug, child.slug)),
  ]);
  return ["/", "/catalog", "/contacts", ...groups, ...products.map((p) => `/product/${p.slug}`)].map((path) => ({ url: new URL(path, origin).href }));
}
