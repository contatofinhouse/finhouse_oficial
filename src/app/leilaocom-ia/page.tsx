import type { Metadata } from "next";
import { Suspense } from "react";
import LeilaoComIaClient from "./LeilaoComIaClient";

export const metadata: Metadata = {
  title: "Leilão de Imóveis em SP com IA — Mapa Interativo e Análise de Edital",
  description:
    "Explore no mapa mais de 500 imóveis em leilão judicial e extrajudicial no Estado de São Paulo (Mega Leilões, Portal Zuk, Superbid e Sold). Calcule o Lance Teto e teste 15 dias grátis o Módulo Premium.",
  alternates: {
    canonical: "/leilaocom-ia",
  },
  openGraph: {
    title: "Leilão de Imóveis em SP com IA | finHouse",
    description:
      "Mapa interativo com 500+ oportunidades em leilão em SP, filtro de 2ª praça, análise jurídica de edital com IA e cálculo de Lance Teto.",
    url: "https://www.finhousebr.com.br/leilaocom-ia",
    type: "website",
  },
};

export default function LeilaoComIaPage() {
  return (
    <>
      <h1 className="sr-only">
        Leilão de Imóveis em São Paulo com IA — Mapa Interativo, 2ª Praça e
        Análise de Edital
      </h1>
      <Suspense fallback={null}>
        <LeilaoComIaClient />
      </Suspense>
    </>
  );
}
