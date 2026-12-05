import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return <div className="container inner-page">
    <div className="empty-state not-found">
      <p>404</p>
      <h1>Страница не найдена</h1>
      <Link className="button button-primary" href="/catalog">Открыть каталог <ArrowUpRight size={19} aria-hidden /></Link>
    </div>
  </div>;
}
