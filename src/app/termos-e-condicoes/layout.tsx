import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Termos e Condições de Uso",
  description:
    "Termos e condições de uso do ecossistema finHouse: leilões com IA, gestão Short e Long Stays, imóveis e correspondente bancário.",
  alternates: {
    canonical: "/termos-e-condicoes",
  },
};

export default function TermosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
