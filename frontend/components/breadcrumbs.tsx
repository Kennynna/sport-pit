import { ChevronRight } from "lucide-react";
import Link from "next/link";

type Crumb = { label: string; href: string };

export function Breadcrumbs({ trail = [], current }: { trail?: Crumb[]; current: string }) {
  return <nav aria-label="Хлебные крошки" className="breadcrumbs">
    <ol>
      {[{ label: "Главная", href: "/" }, ...trail].map((item) => <li key={item.href}>
        <Link href={item.href}>{item.label}</Link><ChevronRight size={14} aria-hidden />
      </li>)}
      <li aria-current="page">{current}</li>
    </ol>
  </nav>;
}
