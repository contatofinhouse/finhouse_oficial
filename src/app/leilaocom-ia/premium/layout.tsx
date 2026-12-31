import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Screener de Leilões em SP — Ranking de ROI e Lance Teto",
  description:
    "Compare centenas de imóveis em leilão em São Paulo por ROI estimado, Lance Teto, custo de reforma e semáforo jurídico. Teste 15 dias grátis.",
  alternates: {
    canonical: "/leilaocom-ia/premium",
  },
  openGraph: {
    title: "Screener de Leilões em SP — Ranking de ROI | finHouse",
    description:
      "Ranking profissional de leilões judiciais e extrajudiciais em SP com cálculo de Lance Teto e ROI líquido.",
    url: "https://www.finhousebr.com.br/leilaocom-ia/premium",
    type: "website",
  },
};

export default function PremiumLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
