import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ProductCard } from "./product-card";
import { RecommendationTabs } from "./recommendation-tabs";
import { getBundle } from "@/lib/bundles";
import { categoryHref } from "@/lib/categories";
import { formatPrice } from "@/lib/products";
import { disclaimer, recommendations, sources, type Recommendation } from "@/lib/recommendations";

function RecommendationPanel({ goal }: { goal: Recommendation }) {
  const bundle = getBundle(goal);
  const href = categoryHref(goal.category);

  return (
    <>
      <div className="recommendation-intro">
        <p>{goal.intro}</p>
        <div className="recommendation-points">
          <h3>Что важно</h3>
          <ul>{goal.points.map((point) => <li key={point}>{point}</li>)}</ul>
        </div>
      </div>
      {bundle ? (
        <>
          <div className="product-grid bundle-grid">
            {bundle.entries.map(({ id, label, number, product, caffeine }) => (
              <div className="bundle-item" key={id}>
                <div className="bundle-role">
                  <span className="bundle-role-number" aria-hidden>{number}</span>
                  <span>{label}{caffeine && <small>Содержит кофеин</small>}</span>
                </div>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
          <div className="bundle-total">
            <p>Комплекс из {bundle.entries.length} товаров — <strong>{formatPrice(bundle.total)}</strong></p>
            <div className="bundle-controls">
              <button className="button button-outline" type="button" disabled>Купить комплекс</button>
              <Link className="text-link" href={href}>Смотреть все товары <ArrowUpRight size={17} aria-hidden /></Link>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state bundle-empty">
          <h3>Комплекс скоро появится</h3>
          <Link className="button button-primary" href={href}>Перейти в каталог <ArrowUpRight size={18} aria-hidden /></Link>
        </div>
      )}
      <div className="recommendation-disclaimer">
        <p>{disclaimer}</p>
        <details>
          <summary>Источники</summary>
          <ul>{sources.map(([label, url]) => (
            <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>
          ))}</ul>
        </details>
      </div>
    </>
  );
}

export function Recommendations() {
  const tabs = recommendations.map((goal) => ({
    id: goal.id,
    title: goal.title,
    panel: <RecommendationPanel goal={goal} />,
  }));

  return (
    <section className="container section recommendations" id="recommendations" aria-labelledby="recommendations-title">
      <div className="section-lead recommendation-lead">
        <h2 id="recommendations-title">Наши рекомендации</h2>
        <p>Выбери цель — мы собрали комплекс</p>
      </div>
      <RecommendationTabs tabs={tabs} />
    </section>
  );
}
