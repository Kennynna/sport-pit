import data from "@/data/products.json";
import { categories } from "./categories";

export type Gender = "M" | "F" | "U";
export type Product = {
  slug: string;
  title: string;
  price: number | null;
  category: string;
  subcategory: string | null;
  gender: Gender;
  images: string[];
  attributes: Record<string, string>;
  description?: string;
};

const products = data as Product[];
const bySlug = new Map(products.map((product) => [product.slug, product]));
const currency = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 2, minimumFractionDigits: 0 });

export function getProducts(category?: string, subcategory?: string) {
  if (!category) return products;
  return products.filter((p) => p.category === category && (!subcategory || p.subcategory === subcategory));
}

export function getProductBySlug(slug: string) {
  return bySlug.get(slug);
}

export function getCategoryTree() {
  return categories;
}

export function getRelated(product: Product, limit = 4) {
  return getProducts(product.category).filter((p) => p.slug !== product.slug).slice(0, limit);
}

export function formatPrice(price: number | null) {
  return price === null ? "Цена по запросу" : currency.format(price);
}
