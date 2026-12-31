import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Simulador de Financiamento Imobiliário",
  description:
    "Simule seu financiamento imobiliário no Itaú, Bradesco, Santander e Caixa para compra tradicional ou leilão extrajudicial financiável. Correspondente bancário finHouse em São Paulo.",
  alternates: {
    canonical: "/financiamento",
  },
  openGraph: {
    title: "Simulador de Financiamento Imobiliário | finHouse",
    description:
      "Compare parcelas SAC, renda mínima e aprovação de carta de crédito para imóveis prontos e leilões extrajudiciais.",
    url: "https://www.finhousebr.com.br/financiamento",
    type: "website",
  },
};

export default function FinanciamentoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
