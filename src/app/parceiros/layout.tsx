import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Programa de Corretores Parceiros (85% de Comissão)",
  description:
    "Receba leads qualificados de imóveis captados pela finHouse em São Paulo. Faça visitas, feche vendas e fique com 85% da comissão, sem custo fixo.",
  alternates: {
    canonical: "/parceiros",
  },
  openGraph: {
    title: "Programa de Corretores Parceiros | finHouse",
    description:
      "Receba demanda qualificada e feche vendas com divisão 85/15 na finHouse.",
    url: "https://www.finhousebr.com.br/parceiros",
    type: "website",
  },
};

export default function ParceirosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
