"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFab from "@/components/WhatsAppFab";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Building2,
  MessageCircle,
  BadgeCheck,
  Clock,
  ExternalLink,
} from "lucide-react";

const WA_NUMBER = "5511955842951";

const formatBRL = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

const OBJECTIVES = [
  "Trocar dívida cara (cartão / cheque especial)",
  "Organizar contas do mês",
  "Imóvel / reforma / mudança",
  "Outro objetivo",
];

const FAQ_ITEMS = [
  {
    q: "Meu RH ou chefe vai ficar sabendo que eu simulei?",
    a: "Não. A simulação e o atendimento têm sigilo 100% LGPD. O RH não tem acesso aos valores simulados, ao seu saldo de dívidas nem ao motivo da solicitação.",
  },
  {
    q: "Como funciona a margem consignável de até 35%?",
    a: "No Crédito do Trabalhador (Consignado Privado CLT), a parcela mensal respeita em geral o limite de até 35% do salário líquido disponível. A margem exata é confirmada durante o atendimento conforme as regras da CTPS Digital / eSocial e do banco parceiro.",
  },
  {
    q: "Preciso enviar CPF, RG ou holerite aqui no site?",
    a: "Não. Aqui você faz apenas uma estimativa rápida com salário aproximado, valor e prazo. Se fizer sentido avançar, o atendimento segue pelo WhatsApp oficial e a assinatura é feita diretamente no ambiente seguro do banco.",
  },
  {
    q: "Qual o custo ou risco para a empresa e o RH?",
    a: "Zero custo e zero risco para o CNPJ. A empresa não empresta dinheiro próprio, não é avalista e não assume nenhuma dívida do colaborador. O contrato é direto entre você e a instituição financeira parceira.",
  },
  {
    q: "Compensa usar para quitar cartão de crédito ou cheque especial?",
    a: "Na maioria dos casos, sim. Dívidas no rotativo do cartão e no cheque especial costumam ter juros muito mais altos do que o consignado. Trocar por uma parcela fixa ajuda a recuperar fôlego no orçamento mensal.",
  },
  {
    q: "A aprovação e a taxa já estão garantidas pela simulação?",
    a: "A simulação nesta página é ilustrativa para ajudar no seu planejamento. Taxas finais, CET, prazo máximo e aprovação dependem da análise dos bancos parceiros e da margem disponível no vínculo CLT.",
  },
];

function sanitizeTag(raw: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/[-_]+/g, " ")
    .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, "")
    .trim()
    .slice(0, 60);
}

export default function CreditoCltClient() {
  const searchParams = useSearchParams();
  const empresaParam = sanitizeTag(
    searchParams.get("empresa") || searchParams.get("parceiro")
  );

  const [netSalary, setNetSalary] = useState<number>(3500);
  const [desiredAmount, setDesiredAmount] = useState<number>(8000);
  const [installments, setInstallments] = useState<number>(36);
  const [objective, setObjective] = useState<string>(OBJECTIVES[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Cálculo ilustrativo (taxa de referência intermediária de 2,49% a.m. para planejamento)
  const simulation = useMemo(() => {
    const monthlyRate = 0.0249;
    const maxMargin = Math.round(netSalary * 0.35);

    const factor =
      (monthlyRate * Math.pow(1 + monthlyRate, installments)) /
      (Math.pow(1 + monthlyRate, installments) - 1);
    const estimatedInstallment = Math.round(desiredAmount * factor);

    // Estimativa de limite compatível com a margem de 35% neste prazo
    const maxAmountByMargin = Math.round((maxMargin / factor) / 100) * 100;
    const fitsMargin = estimatedInstallment <= maxMargin;

    return {
      maxMargin,
      estimatedInstallment,
      maxAmountByMargin: Math.max(0, maxAmountByMargin),
      fitsMargin,
    };
  }, [netSalary, desiredAmount, installments]);

  const handleWhatsApp = () => {
    const lines = [
      "Olá, equipe finHouse! Quero verificar minha simulação de Crédito CLT (Consignado Privado).",
      "",
      empresaParam ? `• Empresa / Canal: ${empresaParam}` : null,
      `• Salário líquido est.: ${formatBRL(netSalary)}`,
      `• Margem est. (35%): até ${formatBRL(simulation.maxMargin)}/mês`,
      `• Valor desejado: ${formatBRL(desiredAmount)}`,
      `• Prazo desejado: ${installments}x`,
      `• Parcela ilustrativa: ~${formatBRL(simulation.estimatedInstallment)}/mês`,
      `• Objetivo: ${objective}`,
    ].filter(Boolean);

    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans antialiased">
      <Header />

      <main className="flex-1 pt-16">
        {/* HERO + SIMULADOR */}
        <section className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Coluna Esquerda: Proposta de Valor */}
              <div className="lg:col-span-6 space-y-5 lg:pt-4">
                {empresaParam && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Canal corporativo · {empresaParam}</span>
                  </div>
                )}

                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  Crédito do Trabalhador · Consignado Privado CLT
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.12]">
                  Troque dívidas caras por uma parcela que cabe no seu salário
                </h1>

                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  Simule sua margem consignável CLT (até 35% da renda líquida) em
                  30 segundos, sem enviar CPF ou holerite no site. Atendimento
                  humanizado com os principais bancos parceiros.
                </p>

                <ul className="space-y-2.5 pt-1 text-sm text-[#334155]">
                  <li className="flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Sigilo 100% LGPD:</strong> o RH da sua empresa não
                      vê sua simulação, valores ou motivo.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-[#0F3B78] shrink-0 mt-0.5" />
                    <span>
                      <strong>Zero custo para a empresa:</strong> sem aval e sem
                      risco para o CNPJ.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#0F3B78] shrink-0 mt-0.5" />
                    <span>
                      <strong>Processo digital e simples:</strong> consulta pela
                      CTPS Digital e assinatura direto no banco.
                    </span>
                  </li>
                </ul>

                <div className="pt-2">
                  <a
                    href="#para-rhs"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3B78] hover:underline"
                  >
                    <span>É de RH ou Gente &amp; Gestão? Veja como levar à sua empresa</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Coluna Direita: Simulador Rápido (30s) */}
              <div className="lg:col-span-6">
                <div className="bg-[#F8FAFC] rounded-3xl border border-[#E2E8F0] p-5 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-[#0F172A]">
                        Simulador de Crédito CLT
                      </h2>
                      <p className="text-xs text-[#64748B]">
                        Sem CPF, sem compromisso · Leva 30 segundos
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0] text-[11px] font-semibold text-emerald-700 shrink-0">
                      100% sigiloso
                    </span>
                  </div>

                  {/* Salário líquido */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="clt-salary" className="font-semibold text-[#334155]">
                        Salário líquido aproximado
                      </label>
                      <span className="font-bold text-[#0F172A] text-sm tabular-nums">
                        {formatBRL(netSalary)}
                      </span>
                    </div>
                    <input
                      id="clt-salary"
                      type="range"
                      min={1500}
                      max={15000}
                      step={250}
                      value={netSalary}
                      onChange={(e) => setNetSalary(Number(e.target.value))}
                      className="w-full accent-[#0F2744] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-[#64748B]">
                      <span>R$ 1.500</span>
                      <span>
                        Margem est. (35%):{" "}
                        <strong className="text-[#0F2744]">
                          {formatBRL(simulation.maxMargin)}/mês
                        </strong>
                      </span>
                      <span>R$ 15.000</span>
                    </div>
                  </div>

                  {/* Valor desejado */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="clt-amount" className="font-semibold text-[#334155]">
                        Quanto você precisa?
                      </label>
                      <span className="font-bold text-[#0F172A] text-sm tabular-nums">
                        {formatBRL(desiredAmount)}
                      </span>
                    </div>
                    <input
                      id="clt-amount"
                      type="range"
                      min={1000}
                      max={50000}
                      step={500}
                      value={desiredAmount}
                      onChange={(e) => setDesiredAmount(Number(e.target.value))}
                      className="w-full accent-[#0F2744] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-[#64748B]">
                      <span>R$ 1.000</span>
                      <span>R$ 50.000</span>
                    </div>
                  </div>

                  {/* Prazo */}
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-[#334155]">
                      Prazo estimado
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {[12, 24, 36, 48].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setInstallments(m)}
                          className={`py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            installments === m
                              ? "bg-[#0F2744] text-white border-[#0F2744]"
                              : "bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F2744]"
                          }`}
                        >
                          {m}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Objetivo */}
                  <div className="space-y-1.5">
                    <label htmlFor="clt-objective" className="block text-xs font-semibold text-[#334155]">
                      Objetivo principal
                    </label>
                    <select
                      id="clt-objective"
                      value={objective}
                      onChange={(e) => setObjective(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] focus:outline-none focus:border-[#0F2744]"
                    >
                      {OBJECTIVES.map((obj) => (
                        <option key={obj} value={obj}>
                          {obj}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Resultado da estimativa */}
                  <div
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      simulation.fitsMargin
                        ? "bg-white border-[#CBD5E1]"
                        : "bg-amber-50/70 border-amber-200"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs text-[#475569]">
                        Parcela mensal estimada ({installments}x)
                      </span>
                      <span className="text-xl sm:text-2xl font-bold text-[#0F172A] tabular-nums">
                        {formatBRL(simulation.estimatedInstallment)}
                      </span>
                    </div>
                    <div className="text-[11px] leading-relaxed">
                      {simulation.fitsMargin ? (
                        <span className="text-emerald-700 font-semibold">
                          Dentro da margem estimada de 35% (até{" "}
                          {formatBRL(simulation.maxMargin)}/mês).
                        </span>
                      ) : (
                        <span className="text-amber-800 font-medium">
                          Acima da margem estimada de 35% (
                          {formatBRL(simulation.maxMargin)}/mês). Neste prazo, o
                          teto aproximado seria{" "}
                          <strong>{formatBRL(simulation.maxAmountByMargin)}</strong>.
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleWhatsApp}
                    className="w-full px-5 py-3.5 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Ver minha proposta no WhatsApp</span>
                  </button>

                  <p className="text-[11px] text-[#64748B] leading-relaxed text-center">
                    Simulação meramente ilustrativa (referência de 2,49% a.m.).
                    Taxa final, CET e aprovação dependem dos bancos parceiros e
                    da margem disponível na CTPS Digital.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* COMO FUNCIONA (3 PASSOS) */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden border border-[#E2E8F0] shadow-xs bg-slate-100">
                <Image
                  src="/credito-clt-lifestyle.jpg"
                  alt="Profissional organizando o orçamento no celular com tranquilidade"
                  fill
                  sizes="(max-width: 1024px) 100vw, 460px"
                  className="object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  Simples e transparente
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F172A]">
                  Como funciona em 3 passos
                </h2>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    step: "01",
                    title: "Simule em 30 segundos",
                    desc: "Escolha seu salário aproximado, valor desejado e prazo. Nenhum documento ou CPF é exigido nesta página.",
                  },
                  {
                    step: "02",
                    title: "Conferência no WhatsApp",
                    desc: "Nossa equipe verifica as opções nos bancos parceiros e a margem real vinculada ao seu CLT (CTPS Digital / eSocial).",
                  },
                  {
                    step: "03",
                    title: "Assinatura direto no banco",
                    desc: "Se você aprovar a proposta e o CET, assina digitalmente no ambiente oficial do banco e recebe na sua conta.",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex items-start gap-4"
                  >
                    <div className="text-xs font-bold text-[#0F3B78] bg-[#F1F5F9] px-2.5 py-1 rounded-lg shrink-0">
                      {item.step}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-[#0F172A]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SEÇÃO B2B: PARA RHs & PRODUTO COMPLETO TALENTPASS */}
        <section
          id="para-rhs"
          className="bg-white border-t border-b border-[#E2E8F0]"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  <BadgeCheck className="w-4 h-4" />
                  <span>Para RHs, Gente &amp; Gestão e Diretoria</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#0F172A]">
                  Reduza pedidos de vale e turnover com saúde financeira — a custo zero
                </h2>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  Colaboradores pressionados por juros de cartão e cheque especial
                  pedem mais adiantamentos salariais e têm maior risco de
                  rotatividade. No nosso produto completo para RHs, a{" "}
                  <strong>TalentPass</strong>, conectamos educação financeira,
                  adequação à <strong>nova NR-1 (Lei 14.831/24)</strong> e acesso
                  responsável ao Crédito CLT — sem custo e sem risco para o CNPJ.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-sm text-[#334155]">
                  {[
                    "Link exclusivo para sua empresa (?empresa=)",
                    "Zero trabalho operacional para o DP",
                    "Sigilo total LGPD (sem expor colaboradores)",
                    "Alinhado à gestão psicossocial da NR-1",
                  ].map((item) => (
                    <div key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Quer ativar este benefício na sua empresa?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    Conheça nosso produto completo de bem-estar financeiro e
                    NR-1 para RHs na <strong>TalentPass</strong> ou fale direto
                    com nossa equipe para gerar o link exclusivo da sua empresa.
                  </p>
                  <div className="space-y-2.5">
                    <a
                      href="https://talentpass.com.br"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full px-4 py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>Conhecer a TalentPass</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <a
                      href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                        "Olá! Sou de RH / Gente & Gestão e quero conhecer o programa de Crédito CLT e Saúde Financeira (custo zero) para minha empresa."
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#CBD5E1] hover:border-[#0F2744] bg-white text-[#0F172A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Solicitar link exclusivo pelo WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#0F172A]">
              Perguntas frequentes
            </h2>
            <p className="text-sm text-[#64748B]">
              Respostas diretas sobre segurança, sigilo e funcionamento do Crédito CLT.
            </p>
          </div>

          <div className="space-y-2.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#0F172A]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#64748B] shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#475569] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 text-center">
            <Link
              href="/financiamento"
              className="text-xs font-semibold text-[#0F3B78] hover:underline"
            >
              Procura financiamento imobiliário? Acesse nosso simulador →
            </Link>
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppFab />
    </div>
  );
}
