import { ArrowLeft, ArrowRight, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGrid, ProductGridSkeleton } from "@/components/product-card";
import { decodeSegment, getCategoryTree, getProducts } from "@/lib/catalog";
import { categoryHref } from "@/lib/categories";
import { siteConfig } from "@/lib/contacts";

type Props = PageProps<"/catalog/[[...section]]">;
type Query = Awaited<Props["searchParams"]>;
const genders = [
  { value: "", label: "Все" }, { value: "M", label: "М" }, { value: "F", label: "Ж" }, { value: "U", label: "М/Ж" },
] as const;
const sorts = [
  { value: "", label: "По умолчанию" }, { value: "asc", label: "Цена ↑" }, { value: "desc", label: "Цена ↓" },
] as const;
const pageSize = 24;

async function resolveSection(params: Props["params"]) {
  const [category, subcategory, ...rest] = ((await params).section ?? []).map(decodeSegment);
  const tree = await getCategoryTree();
  const group = tree.find((item) => item.slug === category);
  const child = group?.children.find((item) => item.slug === subcategory);
  if (rest.length || (category && !group) || (subcategory && !child)) notFound();
  return { tree, group, child };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { group, child } = await resolveSection(params);
  const title = child?.name ?? group?.name ?? "Каталог";
  return { title, description: `${title} — каталог спортивных добавок ${siteConfig.name} с розничными ценами.` };
}

function sortedPrice(a: number | null, b: number | null, direction: number) {
  if (a === null) return b === null ? 0 : 1;
  if (b === null) return -1;
  return (a - b) * direction;
}

function SectionSkeleton() {
  return <>
    <Breadcrumbs current="Каталог" />
    <div className="skeleton-block skeleton-title" aria-hidden />
    <div className="category-nav" aria-hidden>
      {Array.from({ length: 5 }, (_, index) => <div key={index} className="skeleton-block skeleton-chip" />)}
    </div>
    <ProductGridSkeleton label="Загрузка каталога" />
  </>;
}

async function CatalogResults({ query, section }: { query: Promise<Query>; section: Awaited<ReturnType<typeof resolveSection>> }) {
  const { group, child } = section;
  const values = await query;
  const gender = genders.find((item) => item.value === values.gender)?.value ?? "";
  const sort = sorts.find((item) => item.value === values.sort)?.value ?? "";
  const path = group ? categoryHref(group.slug, child?.slug) : "/catalog";
  const products = (await getProducts(group?.slug, child?.slug)).filter((product) => {
    if (!gender) return true;
    return product.gender === gender || (gender !== "U" && product.gender === "U");
  });
  if (sort) products.sort((a, b) => sortedPrice(a.price, b.price, sort === "asc" ? 1 : -1));
  const pages = Math.max(1, Math.ceil(products.length / pageSize));
  const requested = typeof values.page === "string" && /^\d+$/.test(values.page) ? Number(values.page) : 1;
  const page = Math.max(1, Math.min(requested, pages));

  function url(genderValue = gender, sortValue = sort, pageValue = 1) {
    const params = new URLSearchParams();
    if (genderValue) params.set("gender", genderValue);
    if (sortValue) params.set("sort", sortValue);
    if (pageValue > 1) params.set("page", String(pageValue));
    return params.size ? `${path}?${params}` : path;
  }

  return <>
    <div className="catalog-controls">
      <div className="filter-control" aria-label="Подбор по аудитории">
        <SlidersHorizontal size={18} aria-hidden />
        <div className="chips">{genders.map((item) => <Link key={item.label} href={url(item.value)} aria-current={gender === item.value ? "true" : undefined} className="chip">{item.label}</Link>)}</div>
      </div>
      <form className="sort-control" action={path} method="get">
        {gender && <input type="hidden" name="gender" value={gender} />}
        <label htmlFor="sort">Сортировка</label>
        <select id="sort" key={sort} name="sort" defaultValue={sort}>{sorts.map((item) => <option key={item.label} value={item.value}>{item.label}</option>)}</select>
        <button className="button button-outline" type="submit">Применить</button>
      </form>
    </div>
    <p className="catalog-count">Найдено: {products.length}</p>
    {products.length ? <ProductGrid products={products.slice((page - 1) * pageSize, page * pageSize)} /> : (
      <div className="empty-state">
        <h2>{group?.slug === "peptides" ? "Раздел готовится" : "Товары не найдены"}</h2>
        <p>{group?.slug === "peptides" ? "Позиции появятся после проверки ассортимента." : "Попробуйте другую категорию или сбросьте фильтр."}</p>
        <Link className="button button-primary" href={gender ? url("") : "/catalog"}>{gender ? "Сбросить фильтр" : "Весь каталог"} <ArrowRight size={18} aria-hidden /></Link>
      </div>
    )}
    {pages > 1 && <nav aria-label="Страницы каталога" className="pagination">
      {page > 1 && <Link className="icon-button" href={url(gender, sort, page - 1)} aria-label="Предыдущая страница"><ArrowLeft size={20} aria-hidden /></Link>}
      <span>Страница {page} из {pages}</span>
      {page < pages && <Link className="icon-button" href={url(gender, sort, page + 1)} aria-label="Следующая страница"><ArrowRight size={20} aria-hidden /></Link>}
    </nav>}
  </>;
}

async function CatalogSection({ params, query }: { params: Props["params"]; query: Promise<Query> }) {
  const section = await resolveSection(params);
  const { tree, group, child } = section;
  const title = child?.name ?? group?.name ?? "Каталог";
  const trail = group ? [{ label: "Каталог", href: "/catalog" }] : [];
  if (group && child) trail.push({ label: group.name, href: categoryHref(group.slug) });

  return <>
    <Breadcrumbs trail={trail} current={title} />
    <h1>{title}</h1>
    <nav className="category-nav" aria-label={group ? "Подкатегории" : "Разделы каталога"}>
      {group ? (
        <>
          <Link className="chip" href={categoryHref(group.slug)} aria-current={!child ? "page" : undefined}>Весь раздел</Link>
          {group.children.map((item) => <Link className="chip" key={item.slug} href={categoryHref(group.slug, item.slug)} aria-current={child?.slug === item.slug ? "page" : undefined}>{item.name}</Link>)}
          <Link className="chip" href="/catalog">Все категории</Link>
        </>
      ) : tree.map((item) => <Link className="chip" key={item.slug} href={categoryHref(item.slug)}>{item.name}</Link>)}
    </nav>
    <Suspense fallback={<ProductGridSkeleton label="Загрузка каталога" />}>
      <CatalogResults query={query} section={section} />
    </Suspense>
  </>;
}

export default function Catalog({ params, searchParams }: Props) {
  return <div className="container inner-page catalog-page">
    <Suspense fallback={<SectionSkeleton />}>
      <CatalogSection params={params} query={searchParams} />
    </Suspense>
  </div>;
}
