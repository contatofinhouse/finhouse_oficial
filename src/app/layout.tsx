import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/Providers";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.finhousebr.com.br"),
  title: {
    default: "finHouse | Leilões de Imóveis, Gestão Short & Long Stays e Crédito",
    template: "%s | finHouse",
  },
  description:
    "Ecossistema imobiliário em São Paulo: Leilões de imóveis com IA, gestão Short Stays (Airbnb) e Long Stays, imóveis selecionados e financiamento imobiliário.",
  keywords: [
    "finHouse",
    "leilão de imóveis SP",
    "gestão short stay São Paulo",
    "gestão airbnb SP",
    "gestão long stay aluguel",
    "financiamento imobiliário",
    "análise de edital com IA",
    "imóveis São Paulo",
  ],
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "finHouse | Leilões com IA, Gestão Short & Long Stays e Crédito",
    description:
      "Ecossistema completo de imóveis em São Paulo: leilões com análise jurídica por IA, gestão Short e Long Stays e assessoria de financiamento imobiliário.",
    url: "https://www.finhousebr.com.br",
    siteName: "finHouse",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "finHouse" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "finHouse | Leilões com IA, Gestão Short & Long Stays e Crédito",
    description:
      "Leilões de imóveis em SP com IA, gestão Short & Long Stays e financiamento imobiliário.",
    images: ["/logo.png"],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.finhousebr.com.br/#organization",
      name: "finHouse",
      legalName:
        "FINHOUSE FINHERO SERVICOS FINANCEIROS, CORRETAGEM DE SEGUROS E IMOVEIS LTDA",
      taxID: "60.806.192/0001-50",
      url: "https://www.finhousebr.com.br",
      logo: "https://www.finhousebr.com.br/logo.png",
      telephone: "+55-11-95584-2951",
      email: "contatofinhouse@gmail.com",
      address: {
        "@type": "PostalAddress",
        streetAddress: "Av. Brigadeiro Faria Lima, 1811 - Sala 1119",
        addressLocality: "São Paulo",
        addressRegion: "SP",
        addressCountry: "BR",
      },
      sameAs: ["https://www.instagram.com/finhouse_oficial/"],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.finhousebr.com.br/#website",
      url: "https://www.finhousebr.com.br",
      name: "finHouse — Ecossistema Imobiliário e Financeiro",
      inLanguage: "pt-BR",
      publisher: { "@id": "https://www.finhousebr.com.br/#organization" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased font-sans`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
