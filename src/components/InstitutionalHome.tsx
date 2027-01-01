import React from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFab from "@/components/WhatsAppFab";
import {
  Scale,
  Building2,
  Home as HomeIcon,
  Landmark,
  KeyRound,
  Handshake,
  ArrowRight,
} from "lucide-react";

const SP_QUICK_CITIES = [
  { label: "São Paulo", slug: "sao-paulo" },
  { label: "Campinas", slug: "campinas" },
  { label: "Guarulhos", slug: "guarulhos" },
  { label: "Santos", slug: "santos" },
  { label: "Santo André", slug: "santo-andre" },
  { label: "São Bernardo do Campo", slug: "sao-bernardo-do-campo" },
  { label: "São José dos Campos", slug: "sao-jose-dos-campos" },
  { label: "Sorocaba", slug: "sorocaba" },
  { label: "Ribeirão Preto", slug: "ribeirao-preto" },
  { label: "Barueri", slug: "barueri" },
  { label: "Osasco", slug: "osasco" },
  { label: "Jundiaí", slug: "jundiai" },
];

export default function InstitutionalHome() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans antialiased">
      <Header />

      <main className="flex-1 pt-16">
        {/* HERO INSTITUCIONAL */}
        <section className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-5">
                <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.1]">
                  Inteligência e gestão imobiliária completa em São Paulo
                </h1>

                <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
                  A <strong>finHouse</strong> conecta oportunidades em{" "}
                  <strong>leilões de imóveis com IA</strong>, administração
                  profissional de <strong>Short Stays e Long Stays</strong>,
                  curadoria de imóveis e <strong>financiamento imobiliário</strong>{" "}
                  em um único ecossistema.
                </p>

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Link
                    href="/leilaocom-ia"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-sm font-bold shadow-xs transition-colors"
                  >
                    <span>Explorar Leilões em SP com IA</span>
                  </Link>
                  <Link
                    href="/short-stays"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#CBD5E1] hover:border-[#0F2744] bg-white text-[#0F172A] text-sm font-semibold transition-colors"
                  >
                    <span>Gestão Short &amp; Long Stays</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden border border-[#E2E8F0] shadow-sm bg-slate-100">
                  <Image
                    src="/short-stays/hero-apartment.jpg"
                    alt="Apartamento moderno em São Paulo sob gestão da finHouse"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 480px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Prova social com números reais da operação */}
            <div className="mt-10 pt-8 border-t border-[#E2E8F0] grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  4,92 / 5,0
                </div>
                <div className="text-xs sm:text-sm text-[#475569] mt-0.5">
                  Nota Superhost nas plataformas
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  +200
                </div>
                <div className="text-xs sm:text-sm text-[#475569] mt-0.5">
                  Avaliações reais de hóspedes
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  79,5%
                </div>
                <div className="text-xs sm:text-sm text-[#475569] mt-0.5">
                  Ocupação média no Copan (SP)
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-[#0F172A] tabular-nums">
                  500+
                </div>
                <div className="text-xs sm:text-sm text-[#475569] mt-0.5">
                  Imóveis em leilão monitorados em SP
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ECOSSISTEMA DE SOLUÇÕES */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-8">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
              Ecossistema finHouse
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F172A]">
              Soluções para quem investe, compra ou rentabiliza imóveis
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* 1. Leilões com IA */}
            <Link
              href="/leilaocom-ia"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F2744] text-white flex items-center justify-center">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                    500+ lotes em SP
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    Leilões de Imóveis com IA
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Mapa interativo dos maiores leiloeiros oficiais de SP com
                  filtro de 2ª praça, análise jurídica de edital e matrícula,
                  cálculo de Lance Teto e ROI líquido.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] group-hover:translate-x-0.5 transition-transform">
                Abrir radar de leilões
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            {/* 2. Gestão Short Stays */}
            <Link
              href="/short-stays"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F3B78] text-white flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#0F3B78] uppercase tracking-wider">
                    Taxa de 12% · Airbnb &amp; Booking
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    Gestão Short Stays
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Administração completa de temporada com precificação dinâmica,
                  enxoval hoteleiro, triagem rigorosa de hóspedes e repasse
                  direto na conta do proprietário.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] group-hover:translate-x-0.5 transition-transform">
                Simular rendimento
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            {/* 3. Gestão Long Stays */}
            <Link
              href="/long-stays"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    Locação residencial &amp; comercial
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    Gestão Long Stays
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Plataforma completa para administrar contratos de longo prazo:
                  cobrança PIX/Boleto, repasse automático, assinatura eletrônica,
                  DIMOB e análise de crédito.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] group-hover:translate-x-0.5 transition-transform">
                Conhecer Long Stays
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            {/* 4. Financiamento Imobiliário & Crédito CLT */}
            <div className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
                  <Landmark className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                    Correspondente bancário
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    Financiamento &amp; Crédito CLT
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Simule carta de crédito imobiliário (Itaú, Bradesco, Santander
                  e Caixa) ou consignado privado CLT com sigilo LGPD e canal
                  para RHs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link
                  href="/financiamento"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] hover:underline"
                >
                  Simular financiamento
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/credito-clt"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
                >
                  Crédito CLT
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* 5. Imóveis & Anúncios */}
            <Link
              href="/imoveis"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                  <HomeIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
                    Compra &amp; Venda
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    Imóveis Selecionados
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Explore nossa curadoria de imóveis prontos ou anuncie seu
                  imóvel gratuitamente para nossa base de compradores e
                  investidores.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] group-hover:translate-x-0.5 transition-transform">
                Ver imóveis disponíveis
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            {/* 6. Parcerias */}
            <Link
              href="/parcerias"
              className="group bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-700 text-white flex items-center justify-center">
                  <Handshake className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">
                    Leiloeiros &amp; Corretores
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    Parcerias Comerciais
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Integramos editais de leiloeiros oficiais a compradores
                  qualificados e oferecemos leads com 85% de comissão para
                  corretores parceiros.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2744] group-hover:translate-x-0.5 transition-transform">
                Conhecer parcerias
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </div>
        </section>

        {/* LINKS REGIONAIS DE LEILÕES EM SP */}
        <section className="bg-white border-t border-b border-[#E2E8F0]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  Radar Estadual de Leilões
                </div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0F172A] mt-0.5">
                  Leilões de Imóveis nas principais cidades de SP
                </h2>
              </div>
              <Link
                href="/leilaocom-ia"
                className="text-xs font-semibold text-[#0F3B78] hover:underline shrink-0"
              >
                Abrir mapa completo →
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              {SP_QUICK_CITIES.map((city) => (
                <Link
                  key={city.slug}
                  href={`/leilaocom-ia/sp/${city.slug}`}
                  className="px-3.5 py-2 rounded-full bg-[#F8FAFC] hover:bg-[#0F2744] text-[#334155] hover:text-white border border-[#E2E8F0] hover:border-[#0F2744] text-xs font-semibold transition-colors"
                >
                  Leilões em {city.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppFab />
    </div>
  );
}
