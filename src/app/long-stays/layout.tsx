import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gestão Long Stays — Administração Completa de Locações",
  description:
    "Gestão de aluguéis Long Stay com cobrança PIX/Boleto, repasse automático para proprietários e SPEs, assinatura eletrônica, DIMOB e análise de crédito e antecedentes.",
  alternates: {
    canonical: "/long-stays",
  },
};

export default function LongStaysLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
