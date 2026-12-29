import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "finHouse Long Stays Manager | Gestão Completa de Locações",
  description:
    "Sistema multi-tenant de gestão de aluguéis Long Stay com cobrança PIX/Boleto Asaas, split automático para proprietários e SPEs, assinatura ZapSign, DIMOB e análise de crédito e antecedentes em 13 páginas.",
};

export default function LongStaysLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
