import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Anuncie seu Imóvel Grátis",
  description: "Venda ou alugue seu imóvel mais rápido. Anúncio 100% grátis com visibilidade nos maiores portais do Brasil.",
  alternates: {
    canonical: "/anunciar",
  },
  openGraph: {
    title: "Anuncie seu Imóvel Grátis | finHouse",
    description: "Venda ou alugue seu imóvel mais rápido. Anúncio 100% grátis com visibilidade nos maiores portais do Brasil.",
    url: "https://www.finhousebr.com.br/anunciar",
    siteName: "finHouse",
    images: [
      {
        url: "https://www.finhousebr.com.br/anunciar-hero.png?v=2",
        width: 1200,
        height: 630,
        alt: "Anuncie seu imóvel na finHouse",
      },
    ],
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Anuncie seu Imóvel Grátis | finHouse",
    description: "Venda ou alugue seu imóvel mais rápido. Anúncio 100% grátis com visibilidade nos maiores portais do Brasil.",
    images: ["https://www.finhousebr.com.br/anunciar-hero.png?v=2"],
  },
};

export default function AnunciarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
