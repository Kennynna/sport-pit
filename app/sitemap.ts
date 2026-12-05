import type { MetadataRoute } from "next";
import { categoryHref } from "@/lib/categories";
import { getCategoryTree, getProducts } from "@/lib/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = process.env.SITE_URL ?? "http://localhost:3000";
  const groups = getCategoryTree().flatMap((category) => [
    categoryHref(category.slug),
    ...category.children.map((child) => categoryHref(category.slug, child.slug)),
  ]);
  return ["/", "/catalog", "/contacts", ...groups, ...getProducts().map((p) => `/product/${p.slug}`)].map((path) => ({ url: new URL(path, origin).href }));
}
