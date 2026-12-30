import { ArrowDown, ArrowRight, ArrowUpRight, BadgeRussianRuble, Beaker, BicepsFlexed, Dumbbell, Layers3, MessageCircle, Pill, Sparkles, Zap } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Recommendations } from "@/components/recommendations";
import { ProductGrid, ProductGridSkeleton } from "@/components/product-card";
import { SocialLinks } from "@/components/site-chrome";
import { getCategoryTree, getProducts } from "@/lib/catalog";
import { categoryHref } from "@/lib/categories";
import { siteConfig } from "@/lib/contacts";
import { heroTitle } from "@/lib/content";

const tiles = [
  { slug: "protein", icon: Dumbbell, tone: "rose" },
  { slug: "creatine", icon: Zap, tone: "mustard" },
  { slug: "amino", icon: Sparkles, tone: "teal" },
  { slug: "peptides", icon: Beaker, tone: "paper" },
] as const;
const featuredGroups = ["protein", "creatine", "amino", "vitamins", "gainers", "preworkout", "joints", "carnitine"];

function HeroArt() {
  return (
    <div className="hero-art" aria-hidden>
      <svg className="poster-stripes" viewBox="0 0 640 490" preserveAspectRatio="xMidYMid slice">
        <path d="M-65 555 713 63" stroke="#1e1a16" strokeWidth="150" />
        <path d="M-65 500 713 8" stroke="#f4ebdc" strokeWidth="43" />
        <path d="M-65 548 713 56" stroke="#e6a532" strokeWidth="44" />
        <path d="M-65 596 713 104" stroke="#1f6f6b" strokeWidth="44" />
      </svg>
      <svg className="poster-emblem" viewBox="0 0 350 350" fill="none">
        <defs>
          <path id="stamp-top" d="M53 175a122 122 0 1 1 244 0" />
          <path id="stamp-bottom" d="M56 185a119 119 0 0 0 238 0" />
        </defs>
        <circle cx="181" cy="183" r="151" fill="#1e1a16" />
        <circle cx="175" cy="175" r="151" fill="#f4ebdc" stroke="#1e1a16" strokeWidth="4" />
        <circle cx="175" cy="175" r="140" stroke="#1e1a16" strokeWidth="1.5" />
        <circle cx="175" cy="175" r="94" fill="#e6a532" stroke="#1e1a16" strokeWidth="2" />
        <circle cx="175" cy="175" r="81" stroke="#1e1a16" strokeWidth="1.5" />
        <path d="M93 175h164M175 93v164M117 117l116 116m0-116L117 233" stroke="#1e1a16" strokeWidth="1" opacity=".22" />
        <g transform="rotate(-35 175 175)" stroke="#1e1a16" strokeWidth="5" strokeLinejoin="round">
          <rect x="113" y="165" width="124" height="20" rx="8" fill="#1e1a16" />
          <rect x="105" y="153" width="23" height="44" rx="5" fill="#dc5038" />
          <rect x="125" y="142" width="24" height="66" rx="5" fill="#dc5038" />
          <rect x="222" y="153" width="23" height="44" rx="5" fill="#1f6f6b" />
          <rect x="201" y="142" width="24" height="66" rx="5" fill="#1f6f6b" />
        </g>
        <path d="m52 174 5 5-5 5-5-5 5-5Zm246 0 5 5-5 5-5-5 5-5Z" fill="#1e1a16" />
        <g fill="#1e1a16" fontSize="18" fontWeight="800" textAnchor="middle" letterSpacing="3">
          <text><textPath href="#stamp-top" startOffset="50%">ДЛЯ НЕГО</textPath></text>
          <text><textPath href="#stamp-bottom" startOffset="50%">ДЛЯ НЕЁ</textPath></text>
        </g>
      </svg>
    </div>
  );
}

async function CategoryTiles() {
  const groups = await getCategoryTree();
  return <div className="tile-grid">
    {tiles.map(({ slug, icon: Icon, tone }) => {
      const group = groups.find((item) => item.slug === slug);
      return group && <Link key={slug} href={categoryHref(slug)} className={`category-tile tile-${tone}`}>
        <Icon size={34} strokeWidth={1.85} aria-hidden />
        <span>{group.name}</span>
        <ArrowUpRight className="tile-arrow" size={23} aria-hidden />
      </Link>;
    })}
  </div>;
}

async function FeaturedProducts() {
  const groups = await Promise.all(featuredGroups.map((group) => getProducts(group)));
  return <ProductGrid products={groups.flatMap((products) => products.slice(0, 1))} />;
}

export default function Home() {
  return (
    <>
      <section className="container hero">
        <div className="hero-copy">
          <h1>{heroTitle[0]} <span>{heroTitle[1]}</span></h1>
          <p>{siteConfig.tagline}.</p>
          <Link className="button button-primary hero-cta" href="/catalog">Смотреть каталог <ArrowUpRight size={22} aria-hidden /></Link>
          <div className="hero-links">
            <a href="#recommendations">Подобрать комплекс <ArrowDown size={17} aria-hidden /></a>
            <Link href="/catalog?gender=M">Для него <ArrowRight size={17} aria-hidden /></Link>
            <Link href="/catalog?gender=F">Для неё <ArrowRight size={17} aria-hidden /></Link>
          </div>
        </div>
        <HeroArt />
      </section>

      <Recommendations />

      <section className="container section" aria-labelledby="category-title">
        <div className="section-lead">
          <h2 id="category-title">Категории</h2>
          <Link href="/catalog" className="text-link">Весь каталог <ArrowUpRight size={19} aria-hidden /></Link>
        </div>
        <Suspense fallback={<div className="tile-grid" aria-hidden>{tiles.map(({ slug, tone }) => <div key={slug} className={`category-tile tile-${tone}`} />)}</div>}>
          <CategoryTiles />
        </Suspense>
      </section>

      <section className="container audience" aria-label="Подборки для него и для неё">
        <Link href="/catalog?gender=M" className="audience-men"><BicepsFlexed size={30} aria-hidden /><span>Для него</span><ArrowUpRight size={24} aria-hidden /></Link>
        <Link href="/catalog?gender=F" className="audience-women"><Pill size={30} aria-hidden /><span>Для неё</span><ArrowUpRight size={24} aria-hidden /></Link>
      </section>

      <section className="container section" aria-labelledby="featured-title">
        <div className="section-lead"><h2 id="featured-title">Из каталога</h2><ArrowDown size={25} aria-hidden /></div>
        <Suspense fallback={<ProductGridSkeleton label="Загрузка товаров" />}>
          <FeaturedProducts />
        </Suspense>
      </section>

      <section className="container benefits" aria-label="О витрине">
        <div><BadgeRussianRuble size={24} aria-hidden /><span>Розничные цены в каталоге</span></div>
        <div><Layers3 size={24} aria-hidden /><span>Подбор по категориям</span></div>
        <div><MessageCircle size={24} aria-hidden /><span>Связь в мессенджерах</span></div>
      </section>

      <section className="container section social-section" aria-labelledby="social-title">
        <div className="section-lead"><h2 id="social-title">На связи</h2><Link href="/contacts" className="text-link">Контакты <ArrowUpRight size={19} aria-hidden /></Link></div>
        <SocialLinks cards />
      </section>
    </>
  );
}
