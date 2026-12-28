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
  Camera,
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
} from "lucide-react";

const WA_NUMBER = "5511955842951";

const NAV_ITEMS = [
  { label: "Simulador", href: "#simulador" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Taxa 12%", href: "#comparativo" },
  { label: "Resultados", href: "#resultados" },
  { label: "Dúvidas", href: "#faq" },
];

const FAQ_ITEMS = [
  {
    q: "Como funciona a taxa de 12%? Existe mensalidade fixa?",
    a: "Não há mensalidade fixa nem taxa de adesão. A finHouse cobra apenas 12% sobre o valor líquido repassado pelas plataformas (Airbnb, Booking e reservas diretas). Se o imóvel não gerar reservas em determinado período, você não paga absolutamente nada.",
  },
  {
    q: "Quem paga a taxa de limpeza e a lavanderia?",
    a: "O hóspede. Em todas as reservas, a taxa de limpeza é cobrada separadamente no checkout do hóspede e repassada integralmente à equipe de governança e lavanderia parceira. Esse custo não sai do bolso do proprietário nem reduz seus ganhos.",
  },
  {
    q: "Como recebo o dinheiro das reservas?",
    a: "Com máxima transparência: no Airbnb, configuramos o split automático de pagamento — 88% cai direto na sua conta bancária em até 48h após o check-in, e 12% vai para a finHouse. No Booking e reservas diretas, fazemos o repasse mensal consolidado acompanhado de DRE completa.",
  },
  {
    q: "Meu condomínio é exigente com portaria e regras. É seguro?",
    a: "Sim. Realizamos triagem rigorosa antes de aprovar qualquer reserva, com coleta prévia de documento oficial com foto e envio antecipado à portaria dentro do prazo do condomínio. Além disso, aplicamos vistoria fotográfica a cada checkout e contamos com proteção AirCover.",
  },
  {
    q: "Fico preso a um contrato longo de 30 meses?",
    a: "Não. Diferente da locação tradicional pela Lei do Inquilinato, você tem liberdade total: pode bloquear datas para uso próprio ou encerrar a gestão quando desejar, apenas honrando as reservas já confirmadas no calendário.",
  },
  {
    q: "Meu imóvel ainda não está mobiliado ou precisa de ajustes. Vocês ajudam?",
    a: "Sim! Oferecemos consultoria de ambientação, enxoval hoteleiro e instalação de fechadura eletrônica focada em maximizar a diária média (ADR) e a taxa de clique nos anúncios.",
  },
];

export default function ShortStaysPage() {
  // Showcase tabs in Hero
  const [heroTab, setHeroTab] = useState<"editorial" | "copan" | "riviera">("editorial");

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
            <div className="flex items-baseline gap-2">
              <span className="text-[19px] font-bold tracking-tight text-[#222222]">
                finHouse
              </span>
              <span className="hidden sm:inline-block text-[11px] font-semibold tracking-wide text-[#717171] border-l border-[#DDDDDD] pl-2">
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
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#FF385C]">
                  Gestão Short Stay · Airbnb, Booking & Direto
                </p>

                <h1 className="text-[2.15rem] sm:text-[2.85rem] lg:text-[3.25rem] font-bold text-[#222222] leading-[1.1] tracking-[-0.025em]">
                  Seu imóvel rendendo como hotel. Gestão completa por{" "}
                  <span className="text-[#FF385C]">12%</span>.
                </h1>

                <p className="text-[16px] sm:text-[18px] text-[#717171] leading-[1.55] max-w-xl">
                  Cuidamos de fotos, precificação dinâmica, enxoval, limpeza e atendimento 24h. Você recebe{" "}
                  <strong className="text-[#222222] font-semibold">
                    direto na sua conta bancária
                  </strong>{" "}
                  via split automático, sem contrato de 30 meses.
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
                    Avaliação gratuita em 24h
                  </a>
                </div>

                {/* Indicadores-chave em tipografia limpa */}
                <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-5 border-t border-[#EBEBEB]">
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
                      Taxa única de gestão
                    </div>
                  </div>
                  <div>
                    <div className="text-[22px] font-bold text-[#222222] tracking-tight flex items-center gap-1">
                      <Star className="w-4 h-4 fill-[#222222] text-[#222222]" />
                      4,92
                    </div>
                    <div className="text-[12px] text-[#717171] mt-0.5">
                      Nota Superhost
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
                    <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-[#222222]">
                      <Star className="w-3.5 h-3.5 fill-[#FF385C] text-[#FF385C]" />
                      Superhost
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
                  title: "Diagnóstico & Projeção em 24h",
                  desc: "Analisamos a demanda do seu bairro, histórico de diárias e regras do condomínio para projetar seu faturamento real antes de assinar qualquer termo.",
                },
                {
                  step: "02",
                  icon: Camera,
                  title: "Setup, Fotos & Multicanal",
                  desc: "Preparamos o imóvel (enxoval, fechadura digital, fotografia editorial) e publicamos no Airbnb Superhost, Booking Genius e reservas diretas.",
                },
                {
                  step: "03",
                  icon: Wallet,
                  title: "Gestão 24/7 & Split Direto",
                  desc: "Ajustamos diárias todos os dias, coordenamos limpeza e hóspedes 24h e você recebe 88% direto na sua conta bancária, com DRE mensal aberta.",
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
                  Transparência Financeira
                </p>
                <h2 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                  Por que pagar 20% a 30% quando você pode pagar 12%?
                </h2>
                <p className="text-[16px] text-[#717171] leading-relaxed">
                  Administradoras tradicionais e franquias retêm até 30% da sua receita. Na finHouse, nosso alinhamento é direto: taxa enxuta de{" "}
                  <strong className="text-[#222222]">12%</strong>, limpeza paga pelo hóspede e zero mensalidade.
                </p>

                <div className="p-5 rounded-2xl bg-white border border-[#EBEBEB] space-y-2">
                  <div className="text-[13px] font-semibold text-[#717171]">
                    Exemplo real em R$ 120.000/ano de receita líquida de OTA:
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                    <span className="text-[14px] text-[#717171]">Economia vs. taxa de 20% a 25%</span>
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
                    finHouse Short Stay
                  </span>
                  <div className="text-[38px] font-bold text-[#222222] tracking-tight">
                    12%
                  </div>
                  <div className="text-[13px] text-[#717171] mb-6">
                    sobre o repasse líquido · zero mensalidade
                  </div>
                  <ul className="space-y-3 text-[14px] text-[#222222]">
                    {[
                      "Split direto na sua conta (88% você)",
                      "Limpeza e lavanderia pagas pelo hóspede",
                      "Airbnb, Booking.com e canal direto",
                      "Precificação dinâmica diária",
                      "Sem contrato de 30 meses",
                      "DRE mensal transparente",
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

        {/* ─── 6. SEGURANÇA, SPLIT DIRETO E LIBERDADE (QUEBRA DE OBJEÇÕES) ─── */}
        <section className="py-16 sm:py-24 bg-[#F7F7F7] border-b border-[#EBEBEB]">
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
                  title: "Sem prisão de 30 meses",
                  desc: "Bloqueie datas para uso próprio ou venda o imóvel quando quiser, honrando apenas reservas ativas.",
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
                  Diagnóstico Gratuito em 24h
                </span>

                <h2 className="text-[28px] sm:text-[34px] font-bold text-[#222222] tracking-tight leading-[1.15]">
                  Receba a projeção de receita do seu imóvel
                </h2>

                <p className="text-[15px] text-[#717171] leading-relaxed">
                  Envie o bairro ou link do seu apartamento. Nossa equipe analisa comparáveis ativos no Airbnb e Booking na sua rua e retorna com a estimativa de diária, ocupação e rendimento líquido com taxa de 12%.
                </p>

                <div className="space-y-2.5 pt-2 text-[14px] text-[#222222]">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#008A05] shrink-0" />
                    <span>Sem compromisso e sem custo de adesão</span>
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
