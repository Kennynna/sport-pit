import { Clock, Phone } from "lucide-react";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { SocialLinks } from "@/components/site-chrome";
import { siteConfig } from "@/lib/contacts";

export const metadata: Metadata = {
  title: "Контакты",
  description: `Телефон, часы работы и ссылки на мессенджеры ${siteConfig.name}.`,
};

export default function Contacts() {
  return <div className="container inner-page">
    <Breadcrumbs current="Контакты" />
    <h1>Контакты</h1>
    <div className="contact-content">
      <SocialLinks cards />
      <div className="contact-info">
        <a href={siteConfig.phoneHref}><Phone size={23} aria-hidden />{siteConfig.phone}</a>
        <p><Clock size={23} aria-hidden />{siteConfig.hours}</p>
      </div>
    </div>
  </div>;
}
