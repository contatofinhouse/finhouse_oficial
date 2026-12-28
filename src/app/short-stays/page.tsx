"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ShieldCheck,
  Star,
  Sparkles,
  KeyRound,
  LineChart,
  Headphones,
  Building2,
  Waves,
  MessageCircle,
  LockOpen,
  Wallet,
  CalendarCheck2,
  CheckCircle2,
  Menu,
  X,
  BarChart3,
  Globe,
} from "lucide-react";

const WA_NUMBER = "5511955842951";

const NAV_ITEMS = [
  { label: "Simulador", href: "#simulador" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Taxa 12%", href: "#comparativo" },
  { label: "Resultados", href: "#resultados" },
  { label: "Relatórios", href: "#relatorios" },
  { label: "Dúvidas", href: "#faq" },
];

const FAQ_ITEMS = [
  {
    q: "Como funciona a taxa de 12%? Existe mensalidade fixa?",
    a: "Não há mensalidade fixa nem taxa de adesão. A finHouse cobra apenas 12% sobre o valor líquido repassado pelas plataformas. Na prática, esse percentual é um investimento que se paga: com selo Superhost (+200 avaliações), precificação dinâmica diária e operação sem atrito, seu imóvel atrai mais hóspedes e gera mais receita líquida do que na gestão comum.",
  },
  {
    q: "Quem paga a taxa de limpeza e a lavanderia?",
    a: "O hóspede. Em todas as reservas, a taxa de limpeza é cobrada separadamente no checkout do hóspede e repassada integralmente à equipe de governança e lavanderia profissional. Esse custo não sai do bolso do proprietário nem dos seus ganhos.",
  },
  {
    q: "Como meu imóvel já nasce com destaque no Airbnb?",
    a: "Ao entrar para a carteira da finHouse, seu imóvel é vinculado à nossa operação Superhost com mais de 200 avaliações 5★. Em vez de começar do zero sem histórico, seu anúncio já nasce com credibilidade máxima e prioridade no algoritmo de busca.",
  },
  {
    q: "Como recebo o dinheiro das reservas?",
    a: "Com máxima transparência: no Airbnb, configuramos o split automático de pagamento — 88% cai direto na sua conta bancária em até 48h após o check-in, e 12% vai para a finHouse. No Booking e reservas diretas, fazemos o repasse mensal consolidado acompanhado de DRE completa.",
  },
  {
    q: "Meu condomínio é exigente com portaria e regras. É seguro?",
    a: "Sim. Realizamos triagem rigorosa antes de aprovar qualquer reserva, com coleta prévia de documento oficial com foto e envio antecipado à portaria. Além disso, aplicamos vistoria fotográfica a cada checkout e contamos com proteção AirCover.",
  },
  {
    q: "Vocês fazem diagnóstico e padronização do enxoval?",
    a: "Sim! No onboarding realizamos um diagnóstico completo do imóvel e orientamos a padronização do enxoval hoteleiro (cama, banho e amenities), fechadura eletrônica e fotografia profissional — aumentando a taxa de clique e o valor da diária média.",
  },
  {
    q: "Posso bloquear datas para usar o imóvel quando quiser?",
    a: "Sim. Você tem flexibilidade total: basta solicitar o bloqueio das datas no calendário para uso próprio ou encerrar a gestão quando desejar, apenas honrando as reservas já confirmadas.",
  },
];

export default function ShortStaysPage() {
  // Showcase tabs in Hero
  const [heroTab, setHeroTab] = useState<"editorial" | "copan" | "riviera">("editorial");

  // Live Online Reports Showcase
  const [reportTab, setReportTab] = useState<"dre" | "reservas" | "portal">("dre");
  const [reportUnit, setReportUnit] = useState<"copan" | "riviera">("copan");

  // Mobile menu
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive Revenue Simulator
  const [region, setRegion] = useState<"sp" | "litoral" | "outros">("sp");
  const [propertyType, setPropertyType] = useState<"studio" | "2d" | "3d">("studio");
  const [tradRent, setTradRent] = useState<number>(2800);

  // Lead Capture Form
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // FAQ Accordion
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Revenue calculation logic aligned with finHouse real benchmarks
  const multMap = {
    sp: {
      studio: { adr: 275, occ: 79, mult: 1.50 },
      "2d": { adr: 395, occ: 74, mult: 1.44 },
      "3d": { adr: 590, occ: 70, mult: 1.38 },
    },
    litoral: {
      studio: { adr: 380, occ: 68, mult: 1.55 },
      "2d": { adr: 540, occ: 74, mult: 1.58 },
      "3d": { adr: 890, occ: 66, mult: 1.52 },
    },
    outros: {
      studio: { adr: 230, occ: 70, mult: 1.36 },
      "2d": { adr: 340, occ: 68, mult: 1.33 },
      "3d": { adr: 490, occ: 65, mult: 1.30 },
    },
  };

  const currentParams = multMap[region][propertyType];
  const shortStayBruto = Math.round(tradRent * currentParams.mult);
  const otaComissao = Math.round(shortStayBruto * 0.15);
  const repassePlataformas = shortStayBruto - otaComissao;
  const taxaFinhouse = Math.round(repassePlataformas * 0.12);
  const shortStayLiquido = repassePlataformas - taxaFinhouse;

  // Traditional rental net (10% agency fee + 1 month vacancy/year)
  const tradLiquido = Math.round(tradRent * 0.9 * (11 / 12));
  const ganhoExtraMensal = Math.max(0, shortStayLiquido - tradLiquido);
  const ganhoExtraAnual = ganhoExtraMensal * 12;
  const percentualExtra =
    tradLiquido > 0 ? Math.round((ganhoExtraMensal / tradLiquido) * 100) : 0;

  const formatBRL = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

  const openWhatsApp = (customMessage: string) => {
    let suffix = "";
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "gclid"];
      const found = keys
        .map((k) => {
          const val = params.get(k);
          return val ? `${k}=${val}` : null;
        })
        .filter(Boolean);
      if (found.length > 0) {
        suffix = `\n\n[Origem: ${found.join(" | ")}]`;
      }
    }
    const text = encodeURIComponent(`${customMessage}${suffix}`);
    window.open(`https://wa.me/${WA_NUMBER}?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const handleSimulatorWa = () => {
    const regionLabel =
      region === "sp" ? "São Paulo Capital" : region === "litoral" ? "Litoral / Praia" : "Outras Regiões";
    const typeLabel =
      propertyType === "studio" ? "Studio / 1 Dorm" : propertyType === "2d" ? "2 Dormitórios" : "3+ Dormitórios";

    openWhatsApp(
      `Olá, equipe finHouse! Fiz a simulação na página /short-stays:\n` +
        `• Região: ${regionLabel}\n` +
        `• Tipologia: ${typeLabel}\n` +
        `• Aluguel tradicional estimado: ${formatBRL(tradRent)}/mês\n` +
        `• Projeção líquida Short Stay: ${formatBRL(shortStayLiquido)}/mês (+${formatBRL(ganhoExtraAnual)}/ano)\n\n` +
        `Quero receber o estudo completo para o meu imóvel com a taxa de 12%.`
    );
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    openWhatsApp(
      `Olá, equipe finHouse! Quero uma avaliação gratuita para gestão Short Stay (taxa de 12%).\n\n` +
        `• Nome: ${name}\n` +
        `• WhatsApp: ${phone}\n` +
        `• Cidade / Bairro: ${city}\n` +
        `• Detalhes / Link: ${details || "Não informado"}`
    );
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white text-[#222222] antialiased flex flex-col font-sans selection:bg-[#FF385C]/15 selection:text-[#FF385C] pb-20 md:pb-0">
      {/* ─── HEADER CLEAN TIPO AIRBNB (SEM VAZAMENTO DE TRÁFEGO PAGO) ─── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#EBEBEB]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-[76px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <Image
              src="/logo.png"
              alt="finHouse"
              width={34}
              height={34}
              className="rounded-lg"
            />
            <div className="flex items-center gap-2">
              <span className="text-[18px] sm:text-[19px] font-bold tracking-tight text-[#222222]">
                finHouse
              </span>
              <span className="text-[11px] font-semibold tracking-wide text-[#FF385C] bg-[#FFF1F2] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                Short Stays
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-4 py-2 rounded-full text-[14px] font-medium text-[#222222] hover:bg-[#F7F7F7] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden sm:flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                openWhatsApp(
                  "Olá! Vim pela página /short-stays e gostaria de saber como funciona a gestão de 12% da finHouse."
                )
              }
              className="px-4 py-2.5 rounded-full text-[14px] font-semibold text-[#222222] hover:bg-[#F7F7F7] transition-colors flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4 text-[#008A05]" />
              WhatsApp
            </button>
            <a
              href="#simulador"
              className="px-5 py-2.5 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white text-[14px] font-semibold shadow-sm transition-colors"
            >
              Simular ganhos
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-full hover:bg-[#F7F7F7] text-[#222222]"
            aria-label="Abrir menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#EBEBEB] bg-white px-6 py-5 space-y-3 shadow-lg">
            <div className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 px-3 rounded-xl text-[15px] font-medium text-[#222222] hover:bg-[#F7F7F7]"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-3 border-t border-[#EBEBEB] flex flex-col gap-2.5">
              <a
                href="#simulador"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3 rounded-full bg-[#FF385C] text-white text-center text-[14px] font-semibold"
              >
                Simular meu faturamento
              </a>
              <button
                type="button"
                onClick={() =>
                  openWhatsApp(
                    "Olá! Vim pela página /short-stays e quero avaliar meu imóvel."
                  )
                }
                className="w-full py-3 rounded-full border border-[#222222] text-[#222222] text-[14px] font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#008A05]" />
                Falar no WhatsApp
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ─── 1. HERO SECTION (AIRBNB CLEAN + MESSAGE MATCH PARA ADS) ─── */}
        <section className="pt-10 pb-14 sm:pt-14 sm:pb-20 border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              {/* Proposta de valor */}
              <div className="lg:col-span-6 min-w-0 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1F2] text-[#FF385C] text-[12px] font-semibold">
                  <Star className="w-3.5 h-3.5 fill-[#FF385C] text-[#FF385C]" />
                  Selo Superhost · +200 avaliações 5★
                </div>

                <h1 className="text-[2.1rem] sm:text-[2.85rem] lg:text-[3.2rem] font-bold text-[#222222] leading-[1.1] tracking-[-0.025em]">
                  Seu imóvel já nasce com{" "}
                  <span className="text-[#FF385C]">credibilidade Superhost</span> e renda de hotel.
                </h1>

                <p className="text-[16px] sm:text-[18px] text-[#717171] leading-[1.55] max-w-xl">
                  Cuidamos do diagnóstico com padronização de enxoval, fotos, precificação diária, lavanderia e suporte 24h. Os{" "}
                  <strong className="text-[#222222] font-semibold">12% de gestão</strong>{" "}
                  são um investimento que se paga: seu imóvel recebe mais hóspedes com zero atrito operacional e repasse direto na sua conta.
                </p>

                {/* CTAs principais */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <a
                    href="#simulador"
                    className="px-7 py-4 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white font-semibold text-[15px] text-center shadow-sm transition-all flex items-center justify-center gap-2"
                  >
                    Simular ganho do meu imóvel
                    <ArrowRight className="w-4 h-4" />
                  </a>
                  <a
                    href="#contato"
                    className="px-6 py-4 rounded-xl bg-white hover:bg-[#F7F7F7] text-[#222222] border border-[#222222] font-semibold text-[15px] text-center transition-colors"
                  >
                    Diagnóstico gratuito em 24h
                  </a>
                </div>

                {/* Indicadores-chave em tipografia limpa */}
                <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-5 border-t border-[#EBEBEB]">
                  <div>
                    <div className="text-[22px] font-bold text-[#222222] tracking-tight flex items-center gap-1">
                      <Star className="w-4 h-4 fill-[#FF385C] text-[#FF385C]" />
                      +200
                    </div>
                    <div className="text-[12px] text-[#717171] mt-0.5">
                      Avaliações Superhost
                    </div>
                  </div>
                  <div>
                    <div className="text-[22px] font-bold text-[#222222] tracking-tight">
                      79,5%
                    </div>
                    <div className="text-[12px] text-[#717171] mt-0.5">
                      Ocupação Copan SP
                    </div>
                  </div>
                  <div>
                    <div className="text-[22px] font-bold text-[#FF385C] tracking-tight">
                      12%
                    </div>
                    <div className="text-[12px] text-[#717171] mt-0.5">
                      Taxa sobre receita
                    </div>
                  </div>
                  <div>
                    <div className="text-[22px] font-bold text-[#008A05] tracking-tight">
                      R$ 0
                    </div>
                    <div className="text-[12px] text-[#717171] mt-0.5">
                      Mensalidade fixa
                    </div>
                  </div>
                </div>
              </div>

              {/* Showcase Visual estilo Airbnb */}
              <div className="lg:col-span-6 min-w-0">
                <div className="rounded-2xl overflow-hidden border border-[#EBEBEB] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.06)]">
                  {/* Seletor estilo Airbnb */}
                  <div className="px-4 py-3 border-b border-[#EBEBEB] flex items-center justify-between gap-2 bg-[#FAFAFA]">
                    <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                      <button
                        type="button"
                        onClick={() => setHeroTab("editorial")}
                        className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          heroTab === "editorial"
                            ? "bg-[#222222] text-white"
                            : "text-[#717171] hover:bg-[#EBEBEB]/60"
                        }`}
                      >
                        Padrão finHouse
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroTab("copan")}
                        className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          heroTab === "copan"
                            ? "bg-[#222222] text-white"
                            : "text-[#717171] hover:bg-[#EBEBEB]/60"
                        }`}
                      >
                        Copan · SP
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroTab("riviera")}
                        className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          heroTab === "riviera"
                            ? "bg-[#222222] text-white"
                            : "text-[#717171] hover:bg-[#EBEBEB]/60"
                        }`}
                      >
                        Riviera · Litoral
                      </button>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-[#222222] shrink-0">
                      <Star className="w-3.5 h-3.5 fill-[#FF385C] text-[#FF385C]" />
                      +200 avaliações
                    </span>
                  </div>

                  {/* Imagem principal */}
                  <div className="relative h-[300px] sm:h-[360px] w-full bg-[#F7F7F7]">
                    {heroTab === "editorial" && (
                      <Image
                        src="/short-stays/hero-apartment.jpg"
                        alt="Apartamento mobiliado padrão finHouse Short Stays"
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                        priority
                      />
                    )}
                    {heroTab === "copan" && (
                      <Image
                        src="/bnb/copan.jpg"
                        alt="Apartamento no Edifício Copan em São Paulo gerenciado pela finHouse"
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                        priority
                      />
                    )}
                    {heroTab === "riviera" && (
                      <Image
                        src="/bnb/riviera.jpg"
                        alt="Flats na Riviera de São Lourenço gerenciados pela finHouse"
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                        priority
                      />
                    )}
                  </div>

                  {/* Rodapé do Card com Métricas */}
                  <div className="p-5 bg-white">
                    {heroTab === "editorial" && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-[15px] font-semibold text-[#222222]">
                            Operação Completa · SP & Litoral Paulista
                          </div>
                          <div className="text-[13px] text-[#717171] mt-0.5">
                            Split direto (88% você / 12% finHouse) · Limpeza paga pelo hóspede
                          </div>
                        </div>
                        <span className="inline-flex items-center self-start sm:self-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F0FDF4] text-[#008A05] text-[12px] font-semibold border border-[#DCFCE7]">
                          +35% a +58% de renda
                        </span>
                      </div>
                    )}
                    {heroTab === "copan" && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-[15px] font-semibold text-[#222222]">
                            Edifício Copan · Centro de São Paulo
                          </div>
                          <div className="text-[13px] text-[#717171] mt-0.5">
                            Ocupação 79,5% (vs ~61% média SP) · Diária média R$ 265
                          </div>
                        </div>
                        <span className="inline-flex items-center self-start sm:self-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFF1F2] text-[#FF385C] text-[12px] font-semibold">
                          ~8 check-ins/mês
                        </span>
                      </div>
                    )}
                    {heroTab === "riviera" && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="text-[15px] font-semibold text-[#222222]">
                            Flats de Alto Padrão · Riviera de São Lourenço
                          </div>
                          <div className="text-[13px] text-[#717171] mt-0.5">
                            Ocupação 74–78% · Picos de R$ 890 a R$ 1.200/noite
                          </div>
                        </div>
                        <span className="inline-flex items-center self-start sm:self-center gap-1 px-3 py-1.5 rounded-lg bg-[#F0FDF4] text-[#008A05] text-[12px] font-semibold border border-[#DCFCE7]">
                          R$ 95k–156k/ano
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 2. SIMULADOR INTERATIVO DE RENTABILIDADE (PADRÃO EVOLVE / AIRDNA) ─── */}
        <section id="simulador" className="py-16 sm:py-24 bg-[#F7F7F7] border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C] mb-2">
                Simulador de Rentabilidade
              </p>
              <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                Descubra quanto seu imóvel pode render no Short Stay
              </h2>
              <p className="text-[16px] text-[#717171] mt-2">
                Compare sua renda líquida atual no aluguel tradicional com a projeção real da operação finHouse (já descontando taxas de plataforma e nossos 12%).
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Painel de Controles */}
              <div className="lg:col-span-7 min-w-0 bg-white rounded-2xl border border-[#EBEBEB] p-6 sm:p-8 shadow-sm space-y-7">
                {/* Região */}
                <div>
                  <label className="block text-[14px] font-semibold text-[#222222] mb-3">
                    1. Onde fica o seu imóvel?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: "sp", label: "São Paulo Capital", sub: "Copan, Jardins, Itaim, Pinheiros" },
                      { id: "litoral", label: "Litoral Paulista", sub: "Riviera, Guarujá, Ilhabela" },
                      { id: "outros", label: "Outras Regiões", sub: "Interior & Capitais" },
                    ].map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRegion(r.id as "sp" | "litoral" | "outros")}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          region === r.id
                            ? "border-[#222222] bg-[#F7F7F7] ring-1 ring-[#222222]"
                            : "border-[#DDDDDD] hover:border-[#222222]/40 bg-white"
                        }`}
                      >
                        <div className="text-[14px] font-semibold text-[#222222]">
                          {r.label}
                        </div>
                        <div className="text-[12px] text-[#717171] mt-0.5">
                          {r.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tipologia */}
                <div>
                  <label className="block text-[14px] font-semibold text-[#222222] mb-3">
                    2. Qual a tipologia?
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: "studio", label: "Studio / 1 Dorm" },
                      { id: "2d", label: "2 Dormitórios" },
                      { id: "3d", label: "3+ Dormitórios" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPropertyType(t.id as "studio" | "2d" | "3d")}
                        className={`py-3 px-3 rounded-xl border text-[13px] sm:text-[14px] font-semibold text-center transition-all ${
                          propertyType === t.id
                            ? "border-[#222222] bg-[#222222] text-white"
                            : "border-[#DDDDDD] hover:border-[#222222]/40 bg-white text-[#222222]"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Slider Aluguel Tradicional */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label
                      htmlFor="trad-rent-range"
                      className="text-[14px] font-semibold text-[#222222]"
                    >
                      3. Quanto ele alugaria no contrato tradicional?
                    </label>
                    <span className="text-[18px] font-bold text-[#222222]">
                      {formatBRL(tradRent)}/mês
                    </span>
                  </div>
                  <input
                    id="trad-rent-range"
                    type="range"
                    min={1500}
                    max={12000}
                    step={100}
                    value={tradRent}
                    onChange={(e) => setTradRent(Number(e.target.value))}
                    className="w-full accent-[#FF385C] h-2 bg-[#EBEBEB] rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[12px] text-[#717171] mt-2">
                    <span>R$ 1.500</span>
                    <span>R$ 6.500</span>
                    <span>R$ 12.000</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EBEBEB] flex flex-wrap items-center gap-4 text-[13px] text-[#717171]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-[#008A05]" />
                    Diária média referência: <strong className="text-[#222222]">{formatBRL(currentParams.adr)}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-[#008A05]" />
                    Ocupação projetada: <strong className="text-[#222222]">{currentParams.occ}%</strong>
                  </span>
                </div>
              </div>

              {/* Card de Resultado ao Vivo */}
              <div className="lg:col-span-5 min-w-0 bg-white rounded-2xl border border-[#EBEBEB] p-6 sm:p-8 shadow-[0_6px_24px_rgba(0,0,0,0.06)] space-y-6">
                <div>
                  <div className="text-[12px] font-semibold uppercase tracking-wider text-[#717171]">
                    Líquido estimado no seu bolso (Short Stay)
                  </div>
                  <div className="flex items-baseline gap-3 mt-1.5">
                    <span className="text-[36px] sm:text-[42px] font-bold text-[#222222] tracking-tight">
                      {formatBRL(shortStayLiquido)}
                    </span>
                    <span className="text-[14px] text-[#717171]">/mês</span>
                  </div>
                  <div className="mt-2 inline-block px-3 py-1.5 rounded-xl bg-[#F0FDF4] text-[#008A05] text-[13px] font-semibold">
                    +{formatBRL(ganhoExtraMensal)}/mês (+{percentualExtra}%) vs. aluguel tradicional
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#EBEBEB] text-[14px]">
                  <div className="flex justify-between text-[#717171]">
                    <span>Receita bruta estimada (OTAs)</span>
                    <span className="font-medium text-[#222222]">{formatBRL(shortStayBruto)}</span>
                  </div>
                  <div className="flex justify-between text-[#717171]">
                    <span>Comissão Airbnb / Booking (~15%)</span>
                    <span>- {formatBRL(otaComissao)}</span>
                  </div>
                  <div className="flex justify-between text-[#717171]">
                    <span>Taxa de gestão finHouse (12%)</span>
                    <span className="text-[#FF385C] font-medium">- {formatBRL(taxaFinhouse)}</span>
                  </div>
                  <div className="flex justify-between text-[#717171]">
                    <span>Limpeza e lavanderia</span>
                    <span className="text-[#008A05] font-medium">Paga pelo hóspede</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-[#EBEBEB] text-[#717171]">
                    <span>Aluguel tradicional líquido (c/ 10% + vacância)</span>
                    <span className="font-medium">{formatBRL(tradLiquido)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#222222] text-[15px]">
                    <span>Ganho extra projetado em 12 meses</span>
                    <span className="text-[#008A05]">+ {formatBRL(ganhoExtraAnual)}/ano</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSimulatorWa}
                  className="w-full py-4 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  Receber estudo gratuito no WhatsApp
                </button>
                <p className="text-[12px] text-[#717171] text-center">
                  Projeção estimada. Enviamos análise exata por CEP e prédio em até 24h.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 3. COMO FUNCIONA EM 3 PASSOS ─── */}
        <section id="como-funciona" className="py-16 sm:py-24 bg-white border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C] mb-2">
                Sem dor de cabeça
              </p>
              <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                Do imóvel vazio à renda recorrente em 3 passos
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  icon: LineChart,
                  title: "Diagnóstico & Padronização de Enxoval",
                  desc: "Avaliamos o potencial de diária do seu prédio em 24h e orientamos a padronização do enxoval hoteleiro, fechadura eletrônica e layout para converter mais reservas.",
                },
                {
                  step: "02",
                  icon: Star,
                  title: "Selo Superhost & +200 Avaliações",
                  desc: "Seu imóvel não começa do zero: ele entra no ar com nossa reputação Superhost (+200 avaliações 5★), fotos profissionais e destaque imediato no Airbnb, Booking e direto.",
                },
                {
                  step: "03",
                  icon: Wallet,
                  title: "Operação Zero Atrito & Split Direto",
                  desc: "Cuidamos de precificação diária, limpeza, lavanderia profissional (pagas pelo hóspede) e atendimento 24/7. Você recebe 88% direto na sua conta.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-7 rounded-2xl border border-[#EBEBEB] bg-white hover:shadow-[0_6px_20px_rgba(0,0,0,0.05)] transition-shadow"
                >
                  <div className="flex items-center justify-between mb-6">
                    <span className="w-11 h-11 rounded-xl bg-[#F7F7F7] flex items-center justify-center text-[#222222]">
                      <item.icon className="w-5 h-5" />
                    </span>
                    <span className="text-[13px] font-bold text-[#717171]">{item.step}</span>
                  </div>
                  <h3 className="text-[18px] font-bold text-[#222222] mb-2">{item.title}</h3>
                  <p className="text-[14px] text-[#717171] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 4. COMPARATIVO DE TAXAS (12% VS 20-30% DO MERCADO) ─── */}
        <section id="comparativo" className="py-16 sm:py-24 bg-[#F7F7F7] border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 min-w-0 space-y-5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C]">
                  Investimento que se paga
                </p>
                <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                  12% não é custo: é investimento para receber mais hóspedes sem atrito
                </h2>
                <p className="text-[16px] text-[#717171] leading-relaxed">
                  Com selo Superhost (+200 avaliações), precificação dinâmica diária e operação completa de lavanderia, limpeza e atendimento, seu imóvel gera mais reservas e diárias maiores. Enquanto concorrentes cobram{" "}
                  <strong className="text-[#222222]">20% a 30%</strong>, na finHouse você investe apenas{" "}
                  <strong className="text-[#222222]">12%</strong>.
                </p>

                <div className="p-5 rounded-2xl bg-white border border-[#EBEBEB] space-y-2">
                  <div className="text-[13px] font-semibold text-[#717171]">
                    Economia real em R$ 120.000/ano de receita líquida de OTA:
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <span className="text-[14px] text-[#717171]">Comparado a taxas de 20% a 25%</span>
                    <span className="text-[20px] font-bold text-[#008A05]">
                      + R$ 9.600 a R$ 15.600/ano
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 min-w-0 grid sm:grid-cols-2 gap-5">
                {/* Card finHouse */}
                <div className="p-7 rounded-2xl bg-white border-2 border-[#222222] shadow-sm relative">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#FF385C] text-white text-[11px] font-bold uppercase tracking-wider mb-4">
                    finHouse Short Stays
                  </span>
                  <div className="text-[38px] font-bold text-[#222222] tracking-tight">
                    12%
                  </div>
                  <div className="text-[13px] text-[#717171] mb-6">
                    sobre o repasse líquido · zero mensalidade
                  </div>
                  <ul className="space-y-3 text-[14px] text-[#222222]">
                    {[
                      "Nasce com Selo Superhost (+200 avaliações)",
                      "Split direto na sua conta (88% você)",
                      "Limpeza e lavanderia pagas pelo hóspede",
                      "Diagnóstico + padronização de enxoval",
                      "Airbnb, Booking.com e canal direto",
                      "Flexibilidade total para uso próprio",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#008A05] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card Concorrentes */}
                <div className="p-7 rounded-2xl bg-white border border-[#EBEBEB]">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#F7F7F7] text-[#717171] text-[11px] font-bold uppercase tracking-wider mb-4">
                    Mercado Tradicional
                  </span>
                  <div className="text-[38px] font-bold text-[#717171] tracking-tight">
                    20% – 30%
                  </div>
                  <div className="text-[13px] text-[#717171] mb-6">
                    retidos antes do repasse ao proprietário
                  </div>
                  <ul className="space-y-3 text-[14px] text-[#717171]">
                    {[
                      "Caixa centralizado na administradora",
                      "Taxas extras de setup ou enxoval fechado",
                      "Muitas vezes preso a 1 único canal",
                      "Tarifas estáticas ou pouco otimizadas",
                      "Multas contratuais de permanência",
                      "Relatórios resumidos sem DRE",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="w-4 h-4 rounded-full bg-[#F7F7F7] text-[#717171] flex items-center justify-center text-[11px] shrink-0 mt-0.5">
                          –
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Tabela comparativa estado da arte (Gestão própria vs finHouse) */}
            <div className="mt-14 bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden shadow-sm">
              <div className="px-6 py-5 border-b border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-[18px] font-bold text-[#222222]">
                  O que muda na prática: gerir sozinho vs. com a finHouse
                </h3>
                <span className="text-[12px] font-semibold text-[#008A05]">
                  Menos atrito · Mais ocupação
                </span>
              </div>
              <div className="divide-y divide-[#EBEBEB]">
                {[
                  {
                    topic: "Credibilidade inicial",
                    solo: "Anúncio começa do zero, sem histórico no algoritmo",
                    finhouse: "Nasce com Selo Superhost e +200 avaliações 5★",
                  },
                  {
                    topic: "Limpeza & Lavanderia",
                    solo: "Você contrata, agenda e confere cada troca de enxoval",
                    finhouse: "Zeladoria + lavanderia profissional (pagas pelo hóspede)",
                  },
                  {
                    topic: "Enxoval & Padrão",
                    solo: "Sem padrão hoteleiro, menor taxa de clique e diária",
                    finhouse: "Diagnóstico completo + padronização de enxoval finHouse",
                  },
                  {
                    topic: "Preço da diária",
                    solo: "Ajuste manual no feeling, perdendo picos de demanda",
                    finhouse: "Precificação dinâmica diária ajustada a eventos e ocupação",
                  },
                  {
                    topic: "Hóspedes & Portaria",
                    solo: "Mensagens de madrugada e envio manual de documentos",
                    finhouse: "Atendimento 24/7 + envio prévio de RG/foto à portaria",
                  },
                ].map((row) => (
                  <div
                    key={row.topic}
                    className="grid md:grid-cols-12 gap-2 md:gap-6 px-6 py-4 text-[14px] items-center"
                  >
                    <div className="md:col-span-3 font-semibold text-[#222222]">
                      {row.topic}
                    </div>
                    <div className="md:col-span-4 text-[#717171]">
                      <span className="md:hidden font-semibold text-[#717171]">Sozinho: </span>
                      {row.solo}
                    </div>
                    <div className="md:col-span-5 font-medium text-[#222222] flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#008A05] shrink-0 mt-0.5" />
                      <span>{row.finhouse}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ─── 5. TRACK RECORD REAL (COPAN + RIVIERA) ─── */}
        <section id="resultados" className="py-16 sm:py-24 bg-white border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C] mb-2">
                Resultados Comprovados
              </p>
              <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                Performance real na cidade e no litoral
              </h2>
              <p className="text-[16px] text-[#717171] mt-2">
                Números consolidados de unidades sob nossa gestão ativa — superando consistentemente a média regional do mercado.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Case 1: Copan */}
              <div className="group rounded-2xl overflow-hidden border border-[#EBEBEB] bg-white shadow-sm hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-shadow">
                <div className="relative h-[260px] w-full overflow-hidden">
                  <Image
                    src="/bnb/copan.jpg"
                    alt="Edifício Copan São Paulo Short Stay"
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/95 text-[#222222] text-[12px] font-semibold shadow-sm flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#FF385C]" />
                    Urbano · São Paulo
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[20px] font-bold text-[#222222]">
                        Edifício Copan · República, SP
                      </h3>
                      <p className="text-[14px] text-[#717171]">
                        Estúdios e apartamentos ícones com alta demanda corporativa e turística
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#222222] shrink-0">
                      <Star className="w-4 h-4 fill-[#222222] text-[#222222]" />
                      4,92
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EBEBEB]">
                    <div>
                      <div className="text-[20px] font-bold text-[#222222]">79,5%</div>
                      <div className="text-[12px] text-[#717171]">Ocupação (vs ~61% SP)</div>
                    </div>
                    <div>
                      <div className="text-[20px] font-bold text-[#222222]">R$ 265</div>
                      <div className="text-[12px] text-[#717171]">Diária média líquida</div>
                    </div>
                    <div>
                      <div className="text-[20px] font-bold text-[#008A05]">~8/mês</div>
                      <div className="text-[12px] text-[#717171]">Check-ins médios</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Case 2: Riviera */}
              <div className="group rounded-2xl overflow-hidden border border-[#EBEBEB] bg-white shadow-sm hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-shadow">
                <div className="relative h-[260px] w-full overflow-hidden">
                  <Image
                    src="/bnb/riviera.jpg"
                    alt="Flats na Riviera de São Lourenço"
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/95 text-[#222222] text-[12px] font-semibold shadow-sm flex items-center gap-1.5">
                    <Waves className="w-3.5 h-3.5 text-[#008A05]" />
                    Litoral · Riviera de São Lourenço
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[20px] font-bold text-[#222222]">
                        Flats Resort · Riviera de São Lourenço
                      </h3>
                      <p className="text-[14px] text-[#717171]">
                        Apartamentos a passos da praia com gestão dinâmica de alta temporada e feriados
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#222222] shrink-0">
                      <Star className="w-4 h-4 fill-[#222222] text-[#222222]" />
                      4,95
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EBEBEB]">
                    <div>
                      <div className="text-[20px] font-bold text-[#222222]">74–78%</div>
                      <div className="text-[12px] text-[#717171]">Ocupação anual</div>
                    </div>
                    <div>
                      <div className="text-[20px] font-bold text-[#222222]">R$ 1.200</div>
                      <div className="text-[12px] text-[#717171]">Pico diária temporada</div>
                    </div>
                    <div>
                      <div className="text-[20px] font-bold text-[#008A05]">R$ 156k</div>
                      <div className="text-[12px] text-[#717171]">Receita bruta/ano</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 5B. TELAS DOS RELATÓRIOS ONLINE EM TEMPO REAL ─── */}
        <section id="relatorios" className="py-16 sm:py-24 bg-[#F7F7F7] border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C] mb-2">
                Portal Web em Tempo Real · Gerado na Hora
              </p>
              <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                Relatórios online ao vivo. Sem esperar o fim do mês.
              </h2>
              <p className="text-[16px] text-[#717171] mt-2">
                Você recebe um link web exclusivo para acompanhar reservas, repasses de 88%, status de limpeza/lavanderia e DRE completa gerada na hora — no celular ou computador.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Janela Interativa do Portal Web */}
              <div className="lg:col-span-8 min-w-0 bg-white rounded-2xl border border-[#EBEBEB] shadow-[0_8px_30px_rgba(0,0,0,0.06)] overflow-hidden">
                {/* Barra estilo Navegador */}
                <div className="px-4 py-3 bg-[#FAFAFA] border-b border-[#EBEBEB] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="hidden sm:flex items-center gap-1.5 mr-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-[#EBEBEB] text-[12px] text-[#717171] truncate max-w-full">
                      <Globe className="w-3.5 h-3.5 text-[#008A05] shrink-0" />
                      <span className="truncate">finhousebr.com.br/portal/seu-imovel</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#008A05] bg-[#F0FDF4] px-2.5 py-1 rounded-full border border-[#DCFCE7] shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#008A05] animate-pulse" />
                    Atualizado na hora
                  </span>
                </div>

                {/* Barra de Abas + Seletor de Unidade */}
                <div className="px-4 sm:px-6 py-3 border-b border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
                  <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                    {[
                      { id: "dre", label: "DRE & Repasses" },
                      { id: "reservas", label: "Reservas & Operação" },
                      { id: "portal", label: "Tela Real do Portal" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReportTab(tab.id as "dre" | "reservas" | "portal")}
                        className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          reportTab === tab.id
                            ? "bg-[#222222] text-white"
                            : "text-[#717171] hover:bg-[#F7F7F7]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {reportTab !== "portal" && (
                    <div className="inline-flex p-1 rounded-full bg-[#F7F7F7] border border-[#EBEBEB] self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setReportUnit("copan")}
                        className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                          reportUnit === "copan"
                            ? "bg-white text-[#222222] shadow-sm"
                            : "text-[#717171]"
                        }`}
                      >
                        Copan · SP
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportUnit("riviera")}
                        className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                          reportUnit === "riviera"
                            ? "bg-white text-[#222222] shadow-sm"
                            : "text-[#717171]"
                        }`}
                      >
                        Riviera · Litoral
                      </button>
                    </div>
                  )}
                </div>

                {/* Conteúdo da Aba Selecionada */}
                {reportTab === "dre" && (
                  <div className="p-5 sm:p-6 space-y-6">
                    {/* KPIs ao vivo */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB]">
                        <div className="text-[11px] font-medium text-[#717171]">Receita Bruta (Mês)</div>
                        <div className="text-[18px] sm:text-[20px] font-bold text-[#222222] mt-1">
                          {reportUnit === "copan" ? "R$ 6.360" : "R$ 13.440"}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
                        <div className="text-[11px] font-medium text-[#008A05]">Seu Repasse (88%)</div>
                        <div className="text-[18px] sm:text-[20px] font-bold text-[#008A05] mt-1">
                          {reportUnit === "copan" ? "R$ 4.757" : "R$ 10.053"}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB]">
                        <div className="text-[11px] font-medium text-[#717171]">Ocupação</div>
                        <div className="text-[18px] sm:text-[20px] font-bold text-[#222222] mt-1">
                          {reportUnit === "copan" ? "79,5%" : "76,7%"}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB]">
                        <div className="text-[11px] font-medium text-[#717171]">Diária Média</div>
                        <div className="text-[18px] sm:text-[20px] font-bold text-[#222222] mt-1">
                          {reportUnit === "copan" ? "R$ 265" : "R$ 585"}
                        </div>
                      </div>
                    </div>

                    {/* Mix de Canais */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-[#222222]">Distribuição de receita por canal</span>
                        <span className="text-[12px] text-[#717171]">Multicanal ativo</span>
                      </div>
                      <div className="h-3 w-full rounded-full overflow-hidden flex bg-[#F7F7F7]">
                        <div className="bg-[#FF385C] h-full" style={{ width: "68%" }} title="Airbnb Superhost 68%" />
                        <div className="bg-[#222222] h-full" style={{ width: "21%" }} title="Booking.com 21%" />
                        <div className="bg-[#008A05] h-full" style={{ width: "11%" }} title="Reserva Direta 11%" />
                      </div>
                      <div className="flex flex-wrap gap-4 text-[12px] text-[#717171]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FF385C]" />
                          Airbnb Superhost (68%)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#222222]" />
                          Booking Genius (21%)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#008A05]" />
                          Direto sem taxa OTA (11%)
                        </span>
                      </div>
                    </div>

                    {/* DRE Aberta Linha a Linha */}
                    <div className="rounded-xl border border-[#EBEBEB] divide-y divide-[#EBEBEB] text-[13px]">
                      <div className="px-4 py-2.5 bg-[#FAFAFA] font-semibold text-[#222222] flex justify-between">
                        <span>Demonstrativo DRE (tempo real)</span>
                        <span>{reportUnit === "copan" ? "Copan · Studio" : "Riviera · Flat"}</span>
                      </div>
                      <div className="px-4 py-2.5 flex justify-between text-[#222222]">
                        <span>(+) Diárias vendidas ({reportUnit === "copan" ? "24 noites" : "23 noites"})</span>
                        <span className="font-semibold">{reportUnit === "copan" ? "R$ 6.360,00" : "R$ 13.440,00"}</span>
                      </div>
                      <div className="px-4 py-2.5 flex justify-between text-[#717171]">
                        <span>(–) Comissão OTAs (Airbnb / Booking)</span>
                        <span>{reportUnit === "copan" ? "- R$ 954,00" : "- R$ 2.016,00"}</span>
                      </div>
                      <div className="px-4 py-2.5 flex justify-between text-[#FF385C]">
                        <span>(–) Taxa de gestão finHouse (12% s/ repasse)</span>
                        <span className="font-medium">{reportUnit === "copan" ? "- R$ 649,00" : "- R$ 1.371,00"}</span>
                      </div>
                      <div className="px-4 py-2.5 flex justify-between text-[#008A05]">
                        <span>(•) Limpeza e lavanderia profissional</span>
                        <span className="font-medium">R$ 0,00 (pago pelo hóspede)</span>
                      </div>
                      <div className="px-4 py-3 bg-[#F0FDF4] flex justify-between font-bold text-[#008A05] text-[14px]">
                        <span>(=) Líquido direto na sua conta (88%)</span>
                        <span>{reportUnit === "copan" ? "R$ 4.757,00" : "R$ 10.053,00"}</span>
                      </div>
                    </div>
                  </div>
                )}

                {reportTab === "reservas" && (
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-[15px] font-bold text-[#222222]">
                          Fluxo de reservas & operação ao vivo
                        </div>
                        <div className="text-[12px] text-[#717171]">
                          Status atualizado de check-in, portaria, enxoval e repasse
                        </div>
                      </div>
                      <span className="text-[12px] font-semibold text-[#222222] bg-[#F7F7F7] px-3 py-1 rounded-full border border-[#EBEBEB] self-start sm:self-auto">
                        {reportUnit === "copan" ? "8 check-ins no mês" : "6 check-ins no mês"}
                      </span>
                    </div>

                    <div className="divide-y divide-[#EBEBEB] rounded-xl border border-[#EBEBEB]">
                      {(reportUnit === "copan"
                        ? [
                            {
                              guest: "Lucas M. · 4 noites",
                              dates: "12–16 Out",
                              channel: "Airbnb Superhost",
                              status: "Split 88% pago",
                              ops: "Enxoval + RG portaria OK",
                              net: "R$ 865",
                            },
                            {
                              guest: "Fernanda R. · 3 noites",
                              dates: "17–20 Out",
                              channel: "Booking Genius",
                              status: "Check-in liberado",
                              ops: "Lavanderia & vistoria OK",
                              net: "R$ 652",
                            },
                            {
                              guest: "Carlos E. · 5 noites",
                              dates: "22–27 Out",
                              channel: "Reserva Direta",
                              status: "Confirmada",
                              ops: "Documentos enviados",
                              net: "R$ 1.180",
                            },
                          ]
                        : [
                            {
                              guest: "Família Almeida · 4 noites",
                              dates: "10–14 Out",
                              channel: "Airbnb Superhost",
                              status: "Split 88% pago",
                              ops: "Enxoval + portaria OK",
                              net: "R$ 2.120",
                            },
                            {
                              guest: "Juliana P. · 3 noites",
                              dates: "16–19 Out",
                              channel: "Reserva Direta",
                              status: "Check-in liberado",
                              ops: "Lavanderia & piscina OK",
                              net: "R$ 1.790",
                            },
                            {
                              guest: "Ricardo S. · 5 noites",
                              dates: "23–28 Out",
                              channel: "Booking Genius",
                              status: "Confirmada",
                              ops: "Documentos enviados",
                              net: "R$ 2.480",
                            },
                          ]
                      ).map((res) => (
                        <div
                          key={res.guest}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]"
                        >
                          <div className="space-y-0.5">
                            <div className="font-semibold text-[#222222]">
                              {res.guest}{" "}
                              <span className="font-normal text-[#717171]">· {res.dates}</span>
                            </div>
                            <div className="text-[12px] text-[#717171]">
                              {res.channel} · {res.ops}
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#008A05] text-[11px] font-semibold border border-[#DCFCE7]">
                              {res.status}
                            </span>
                            <span className="font-bold text-[#222222] text-[14px]">{res.net}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reportTab === "portal" && (
                  <div className="p-4 sm:p-5 bg-[#FAFAFA]">
                    <div className="rounded-xl overflow-hidden border border-[#EBEBEB] bg-white">
                      <Image
                        src="/bnb/dashboard-report.png"
                        alt="Tela real do Portal do Proprietário finHouse com DRE e relatórios online"
                        width={1260}
                        height={860}
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Pilares dos Relatórios Online */}
              <div className="lg:col-span-4 min-w-0 space-y-4">
                {[
                  {
                    num: "01",
                    title: "Link web exclusivo (na hora)",
                    desc: "Não espere o fechamento do mês. Abriu o link no WhatsApp ou navegador, você já vê cada reserva que acabou de entrar.",
                  },
                  {
                    num: "02",
                    title: "DRE aberta por canal",
                    desc: "Abertura completa de diárias no Airbnb, Booking e Direto, taxas das plataformas e os 12% da finHouse sem letras miúdas.",
                  },
                  {
                    num: "03",
                    title: "Operação visível em 1 clique",
                    desc: "Acompanhe trocas de enxoval na lavanderia, vistoria fotográfica pós-checkout e autorização prévia na portaria.",
                  },
                ].map((pillar) => (
                  <div
                    key={pillar.num}
                    className="p-5 rounded-2xl bg-white border border-[#EBEBEB] space-y-1.5"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#FF385C]">
                      {pillar.num} · Portal Online
                    </div>
                    <h3 className="text-[16px] font-bold text-[#222222]">{pillar.title}</h3>
                    <p className="text-[14px] text-[#717171] leading-relaxed">{pillar.desc}</p>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    openWhatsApp(
                      "Olá! Gostaria de ver uma demonstração do portal online de relatórios e DRE da finHouse Short Stays."
                    )
                  }
                  className="w-full py-3.5 rounded-xl bg-[#222222] hover:bg-black text-white text-[14px] font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <BarChart3 className="w-4 h-4" />
                  Ver demonstração do portal
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 6. SEGURANÇA, SPLIT DIRETO E LIBERDADE (QUEBRA DE OBJEÇÕES) ─── */}
        <section className="py-16 sm:py-24 bg-white border-b border-[#EBEBEB]">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C] mb-2">
                Tranquilidade Absoluta
              </p>
              <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                Seu patrimônio protegido em cada estadia
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Wallet,
                  title: "Split direto na sua conta",
                  desc: "88% do valor das reservas no Airbnb cai direto na sua conta bancária. Zero risco de intermediação.",
                },
                {
                  icon: ShieldCheck,
                  title: "Triagem & Portaria",
                  desc: "Coleta prévia de RG e foto de todos os hóspedes com envio antecipado para o condomínio.",
                },
                {
                  icon: KeyRound,
                  title: "Vistoria & AirCover",
                  desc: "Check-in autônomo, vistoria fotográfica a cada saída e acionamento imediato de proteção contra danos.",
                },
                {
                  icon: LockOpen,
                  title: "Flexibilidade de uso e calendário",
                  desc: "Bloqueie datas para uso próprio ou encerre a gestão quando precisar, honrando apenas reservas ativas.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="p-6 rounded-2xl bg-white border border-[#EBEBEB] space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FFF1F2] text-[#FF385C] flex items-center justify-center">
                    <card.icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-[16px] font-bold text-[#222222]">{card.title}</h3>
                  <p className="text-[14px] text-[#717171] leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 7. FAQ INTELIGENTE ─── */}
        <section id="faq" className="py-16 sm:py-24 bg-white border-b border-[#EBEBEB]">
          <div className="max-w-[880px] mx-auto px-5 sm:px-8">
            <div className="text-center mb-12">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C] mb-2">
                Dúvidas Frequentes
              </p>
              <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight">
                Tudo claro antes de começar
              </h2>
            </div>

            <div className="divide-y divide-[#EBEBEB] border-y border-[#EBEBEB]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left"
                    >
                      <span className="text-[16px] sm:text-[17px] font-semibold text-[#222222]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#717171] shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#222222]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-[15px] text-[#717171] leading-relaxed pr-6">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ─── 8. CONVERSÃO FINAL (FORMULÁRIO RÁPIDO + WHATSAPP) ─── */}
        <section id="contato" className="py-16 sm:py-24 bg-[#F7F7F7]">
          <div className="max-w-[1100px] mx-auto px-5 sm:px-8">
            <div className="bg-white rounded-3xl border border-[#EBEBEB] shadow-[0_8px_30px_rgba(0,0,0,0.06)] p-6 sm:p-10 lg:p-12 grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 min-w-0 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1F2] text-[#FF385C] text-[12px] font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Diagnóstico + Padronização de Enxoval em 24h
                </span>

                <h2 className="text-[28px] sm:text-[34px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                  Receba a projeção de receita do seu imóvel
                </h2>

                <p className="text-[15px] text-[#717171] leading-relaxed">
                  Envie o bairro ou link do seu apartamento. Nossa equipe analisa comparáveis ativos no Airbnb e Booking, recomenda o padrão ideal de enxoval e retorna com a estimativa líquida já considerando o selo Superhost (+200 avaliações) e a taxa de 12%.
                </p>

                <div className="space-y-2.5 pt-2 text-[14px] text-[#222222]">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#008A05] shrink-0" />
                    <span>Diagnóstico gratuito + plano de padronização de enxoval</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CalendarCheck2 className="w-4 h-4 text-[#008A05] shrink-0" />
                    <span>Retorno rápido pelo WhatsApp em horário comercial</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Headphones className="w-4 h-4 text-[#008A05] shrink-0" />
                    <span>Atendimento direto com especialistas em Short Stay</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 min-w-0">
                {submitted ? (
                  <div className="p-8 rounded-2xl bg-[#F0FDF4] border border-[#DCFCE7] text-center space-y-4">
                    <CheckCircle2 className="w-10 h-10 text-[#008A05] mx-auto" />
                    <h3 className="text-[20px] font-bold text-[#222222]">
                      Solicitação iniciada!
                    </h3>
                    <p className="text-[14px] text-[#717171]">
                      Caso o WhatsApp não tenha aberto automaticamente, clique abaixo para enviar os dados diretamente à nossa equipe.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsApp(
                          `Olá, finHouse! Meu nome é ${name} (${city}). Quero a avaliação gratuita Short Stay para meu imóvel.`
                        )
                      }
                      className="px-6 py-3 rounded-xl bg-[#008A05] text-white text-[14px] font-semibold inline-flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Abrir WhatsApp agora
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="lead-name" className="block text-[13px] font-semibold text-[#222222] mb-1.5">
                        Seu nome
                      </label>
                      <input
                        id="lead-name"
                        type="text"
                        required
                        placeholder="Ex: Mariana Silva"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-[#DDDDDD] focus:border-[#222222] focus:outline-none text-[15px] text-[#222222]"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="lead-phone" className="block text-[13px] font-semibold text-[#222222] mb-1.5">
                          WhatsApp
                        </label>
                        <input
                          id="lead-phone"
                          type="tel"
                          required
                          placeholder="(11) 99999-9999"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-[#DDDDDD] focus:border-[#222222] focus:outline-none text-[15px] text-[#222222]"
                        />
                      </div>
                      <div>
                        <label htmlFor="lead-city" className="block text-[13px] font-semibold text-[#222222] mb-1.5">
                          Cidade / Bairro
                        </label>
                        <input
                          id="lead-city"
                          type="text"
                          required
                          placeholder="Ex: Pinheiros, SP ou Riviera"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-[#DDDDDD] focus:border-[#222222] focus:outline-none text-[15px] text-[#222222]"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="lead-details" className="block text-[13px] font-semibold text-[#222222] mb-1.5">
                        Detalhes ou link do imóvel (opcional)
                      </label>
                      <input
                        id="lead-details"
                        type="text"
                        placeholder="Ex: Studio mobiliado, 32m², já anunciado ou pronto para começar"
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-[#DDDDDD] focus:border-[#222222] focus:outline-none text-[15px] text-[#222222]"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-4 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white font-semibold text-[15px] transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      Solicitar avaliação gratuita
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* ─── STICKY MOBILE CONVERSION BAR (ESSENCIAL PARA TRÁFEGO PAGO) ─── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#EBEBEB] px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div>
          <div className="text-[14px] font-bold text-[#222222]">Taxa única de 12%</div>
          <div className="text-[11px] text-[#717171]">Sem mensalidade · Split direto</div>
        </div>
        <a
          href="#simulador"
          className="px-5 py-2.5 rounded-xl bg-[#FF385C] text-white text-[13px] font-semibold shrink-0"
        >
          Simular ganho
        </a>
      </div>
    </div>
  );
}
