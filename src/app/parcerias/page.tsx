import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Parcerias para Leiloeiros",
  description:
    "Destaque seus lotes de imóveis em leilão para investidores qualificados em São Paulo. Integração oficial, lotes em destaque e financiamento integrado via finHouse.",
  alternates: {
    canonical: "/parcerias",
  },
};

const WA_HREF =
  "https://wa.me/5511955842951?text=" +
  encodeURIComponent(
    "Olá! Tenho interesse em conhecer as parcerias para leiloeiros e lotes em destaque na finHouse."
  );

export default function ParceriasPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header />

      <main className="flex-1 pt-16">
        {/* Hero */}
        <section className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center space-y-5">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-[#0F172A] max-w-3xl mx-auto leading-[1.12]">
              Coloque seus imóveis em destaque para investidores prontos para dar lance
            </h1>

            <p className="text-sm sm:text-base text-[#475569] max-w-2xl mx-auto leading-relaxed">
              A <strong>finHouse</strong> conecta lotes de imóveis em São Paulo a compradores que já analisaram viabilidade financeira, Lance Teto e condições de crédito, reduzindo praças desertas e elevando a liquidez dos seus editais.
            </p>

            <div className="pt-2 flex items-center justify-center">
              <a
                href={WA_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-sm font-bold shadow-xs transition-colors"
              >
                Falar via WhatsApp Comercial
              </a>
            </div>
          </div>
        </section>

        {/* Formatos de Parceria */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
              Formatos Comerciais
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F172A]">
              Como funciona a parceria para casas leiloeiras
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1: Lotes em Destaque */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col justify-between gap-5 shadow-xs">
              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  01 · Vitrine &amp; Liquidez
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Lotes em Destaque no Portal
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Posicionamento prioritário para imóveis estratégicos ou de alto ticket próximos ao encerramento da 1ª ou 2ª praça.
                </p>
                <ul className="space-y-2 pt-2 text-xs text-[#334155] list-disc pl-4 marker:text-[#94A3B8]">
                  <li>Pin diferenciado no mapa interativo de SP</li>
                  <li>Topo da lista de lotes e do carrossel de destaques</li>
                  <li>Selo visual de oportunidade verificada + link direto ao edital</li>
                  <li>Pacotes por lote avulso ou cota mensal de vitrine</li>
                </ul>
              </div>
            </div>

            {/* Card 2: Integração Oficial & Atribuição */}
            <div className="bg-white rounded-2xl border border-[#CBD5E1] ring-1 ring-[#0F2744]/10 p-6 flex flex-col justify-between gap-5 shadow-sm">
              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  02 · Tráfego Qualificado &amp; Dados
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Integração Direta (Feed / API)
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Conecte seu catálogo via API ou XML para atualização instantânea de valores, praças, fotos e PDFs oficiais.
                </p>
                <ul className="space-y-2 pt-2 text-xs text-[#334155] list-disc pl-4 marker:text-[#94A3B8]">
                  <li>Atualização em tempo real sem atraso de 1ª para 2ª praça</li>
                  <li>Tráfego rastreável via UTM (utm_source=finhousebr.com.br)</li>
                  <li>Relatório mensal de cliques, visualizações e interesse por região</li>
                  <li>Selo de Leiloeiro Oficial Integrado (JUCESP)</li>
                </ul>
              </div>
            </div>

            {/* Card 3: Co-branding de Financiamento */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 flex flex-col justify-between gap-5 shadow-xs">
              <div className="space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  03 · Conversão de Arrematantes
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Crédito Imobiliário Integrado
                </h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Para leilões extrajudiciais e venda direta que aceitam financiamento, nossa assessoria bancária destrava o crédito do comprador antes do pregão.
                </p>
                <ul className="space-y-2 pt-2 text-xs text-[#334155] list-disc pl-4 marker:text-[#94A3B8]">
                  <li>Pré-aprovação bancária (Itaú, Bradesco, Santander, Caixa)</li>
                  <li>Maior taxa de arrematação em imóveis elegíveis a crédito</li>
                  <li>Suporte documental ao comprador até o registro no CRI</li>
                  <li>Modelo sem custo fixo (parceria de originação / sucesso)</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bloco de Transparência + CTA Final */}
          <div className="rounded-2xl bg-[#0F2744] text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Transparência e Conformidade
              </div>
              <h3 className="text-lg sm:text-xl font-bold">
                Quer destacar seus próximos leilões ou integrar seu catálogo?
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Todo lote em destaque mantém identificação transparente de conteúdo patrocinado e direcionamento direto para o pregão oficial do leiloeiro. Fale com nosso time comercial enviando o site da sua casa leiloeira.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 shrink-0 w-full lg:w-auto">
              <a
                href={WA_HREF}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#0F2744] text-xs font-bold transition-colors"
              >
                Falar no WhatsApp
              </a>
              <Link
                href="/"
                className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-semibold transition-colors"
              >
                Explorar Portal
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
