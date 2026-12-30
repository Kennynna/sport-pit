import type { Metadata } from "next";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/roboto";
import { ShopSync, Toaster } from "@/components/shop-chrome";
import { Footer, Header } from "@/components/site-chrome";
import { siteConfig } from "@/lib/contacts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${siteConfig.name} — спортивное питание`, template: `%s — ${siteConfig.name}` },
  description: siteConfig.description,
  openGraph: { siteName: siteConfig.name, description: siteConfig.description, locale: "ru_RU", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru">
      <body>
        <a className="skip-link" href="#content">Перейти к содержимому</a>
        <Header />
        <main id="content">{children}</main>
        <Footer />
        <ShopSync />
        <Toaster />
      </body>
    </html>
  );
}
