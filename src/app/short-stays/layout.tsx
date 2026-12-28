import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestão Short Stay & Airbnb (12% de Taxa) | finHouse",
  description:
    "Transforme seu imóvel em renda de hotel com gestão completa no Airbnb, Booking e direto. Taxa transparente de 12%, split direto na sua conta, 79,5% de ocupação média em SP e sem fidelidade de 30 meses.",
  keywords: [
    "gestão airbnb",
    "administradora short stay",
    "administração de imóveis por temporada",
    "gestão de imóveis airbnb são paulo",
    "aluguel por temporada riviera de são lourenço",
    "gestão copan airbnb",
    "finHouse short stays",
  ],
  alternates: {
    canonical: "/short-stays",
  },
  openGraph: {
    title: "Seu imóvel rendendo até 58% mais com gestão Short Stay de 12% | finHouse",
    description:
      "Precificação dinâmica, enxoval hoteleiro, triagem rigorosa para condomínio e repasse direto na sua conta bancária. Simule seu ganho agora.",
    url: "https://www.finhousebr.com.br/short-stays",
    siteName: "finHouse",
    locale: "pt_BR",
    type: "website",
    images: [
      {
        url: "/short-stays/hero-apartment.jpg",
        width: 1200,
        height: 900,
        alt: "Apartamento gerenciado pela finHouse Short Stays",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gestão Short Stay & Airbnb com taxa de 12% | finHouse",
    description:
      "Ocupação de 79,5% no Copan e diárias de até R$ 1.200 na Riviera. Simule quanto seu imóvel pode faturar.",
    images: ["/short-stays/hero-apartment.jpg"],
  },
};

export default function ShortStaysLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
