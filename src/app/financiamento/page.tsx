"use client";

import React, { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const WA_NUMBER = "5511955842951";

const formatBRL = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

function FinanciamentoContent() {
  const searchParams = useSearchParams();
  const initialValor = Number(searchParams.get("valor")) || 450000;
  const initialOrigem = searchParams.get("origem") === "leilao" ? "leilao" : "tradicional";
  const initialLote = searchParams.get("lote") || "";

  const [origem, setOrigem] = useState<"leilao" | "tradicional">(initialOrigem);
  const [propertyValue, setPropertyValue] = useState<number>(
    Math.min(3000000, Math.max(100000, initialValor))
  );
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [years, setYears] = useState<number>(30);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const simulation = useMemo(() => {
    const downPayment = Math.round(propertyValue * (downPaymentPct / 100));
    const financedAmount = Math.max(0, propertyValue - downPayment);
    const months = years * 12;
    const annualRate = 0.1099; // Referência média SFH/SFI (10,99% a.a.)
    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;

    // Primeira parcela SAC (amortização constante + juros)
    const amortization = financedAmount / months;
    const firstInstallmentSac = Math.round(
      amortization + financedAmount * monthlyRate
    );
    const lastInstallmentSac = Math.round(
      amortization + amortization * monthlyRate
    );
    const requiredIncome = Math.round(firstInstallmentSac / 0.3);

    return {
      downPayment,
      financedAmount,
      firstInstallmentSac,
      lastInstallmentSac,
      requiredIncome,
    };
  }, [propertyValue, downPaymentPct, years]);

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = `Olá, equipe finHouse! Quero simular aprovação de financiamento imobiliário.\n\n• Modalidade: ${
      origem === "leilao"
        ? `Leilão Extrajudicial / Venda Direta${initialLote ? ` (Lote ${initialLote})` : ""}`
        : "Compra de Imóvel Tradicional"
    }\n• Valor do imóvel: ${formatBRL(propertyValue)}\n• Entrada prevista: ${formatBRL(
      simulation.downPayment
    )} (${downPaymentPct}%)\n• Prazo: ${years} anos\n• Valor financiado: ${formatBRL(
      simulation.financedAmount
    )}${name ? `\n• Nome: ${name}` : ""}${phone ? `\n• WhatsApp: ${phone}` : ""}`;

    window.open(
      `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header />

      <main className="flex-1 pt-16">
        <section className="bg-white border-b border-[#E2E8F0]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="max-w-2xl space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                Assessoria de Crédito Imobiliário
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0F172A] leading-[1.12]">
                Simule seu financiamento nos principais bancos em um só lugar
              </h1>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                Atuamos como correspondente bancário para aprovar sua carta de crédito no Itaú, Bradesco, Santander e Caixa, tanto para compra de imóveis prontos quanto para leilões extrajudiciais financiáveis.
              </p>
            </div>
          </div>
        </section>

        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Simulador */}
            <form
              onSubmit={handleWhatsAppSubmit}
              className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-6 shadow-xs"
            >
              {/* Seletor de finalidade */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#0F172A]">
                  Finalidade do financiamento
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrigem("leilao")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      origem === "leilao"
                        ? "bg-[#0F2744] text-white border-[#0F2744]"
                        : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                  >
                    Leilão Extrajudicial / Bancário
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrigem("tradicional")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      origem === "tradicional"
                        ? "bg-[#0F2744] text-white border-[#0F2744]"
                        : "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                  >
                    Imóvel Tradicional
                  </button>
                </div>
              </div>

              {/* Valor do imóvel */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#0F172A]">
                    Valor do imóvel
                  </label>
                  <span className="text-sm font-bold text-[#0F2744]">
                    {formatBRL(propertyValue)}
                  </span>
                </div>
                <input
                  type="range"
                  min={100000}
                  max={2500000}
                  step={10000}
                  value={propertyValue}
                  onChange={(e) => setPropertyValue(Number(e.target.value))}
                  className="w-full accent-[#0F2744] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#64748B]">
                  <span>R$ 100 mil</span>
                  <span>R$ 2,5 milhões</span>
                </div>
              </div>

              {/* Entrada */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#0F172A]">
                    Entrada ({downPaymentPct}%)
                  </label>
                  <span className="text-sm font-bold text-[#0F2744]">
                    {formatBRL(simulation.downPayment)}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={70}
                  step={5}
                  value={downPaymentPct}
                  onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                  className="w-full accent-[#0F2744] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#64748B]">
                  <span>20% (mínimo)</span>
                  <span>70%</span>
                </div>
              </div>

              {/* Prazo */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#0F172A]">
                    Prazo do financiamento
                  </label>
                  <span className="text-sm font-bold text-[#0F2744]">
                    {years} anos ({years * 12} meses)
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={35}
                  step={5}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="w-full accent-[#0F2744] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#64748B]">
                  <span>5 anos</span>
                  <span>35 anos</span>
                </div>
              </div>

              {/* Dados opcionais */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F1F5F9]">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome (opcional)"
                  className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#0F3B78]"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="WhatsApp (opcional)"
                  className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#0F3B78]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                Receber simulação nos 4 bancos via WhatsApp
              </button>
            </form>

            {/* Resumo Estimado */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white rounded-2xl border border-[#CBD5E1] p-6 space-y-4 shadow-xs">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  Estimativa Referencial (Tabela SAC)
                </div>

                <div className="space-y-3 divide-y divide-[#F1F5F9]">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-[#64748B]">Valor financiado</span>
                    <span className="text-base font-bold text-[#0F172A]">
                      {formatBRL(simulation.financedAmount)}
                    </span>
                  </div>
                  <div className="pt-3 flex justify-between items-baseline">
                    <span className="text-xs text-[#64748B]">1ª parcela estimada</span>
                    <span className="text-lg font-bold text-emerald-700">
                      {formatBRL(simulation.firstInstallmentSac)}/mês
                    </span>
                  </div>
                  <div className="pt-3 flex justify-between items-baseline">
                    <span className="text-xs text-[#64748B]">Última parcela estimada</span>
                    <span className="text-sm font-semibold text-[#0F172A]">
                      {formatBRL(simulation.lastInstallmentSac)}/mês
                    </span>
                  </div>
                  <div className="pt-3 flex justify-between items-baseline">
                    <span className="text-xs text-[#64748B]">Renda familiar sugerida</span>
                    <span className="text-sm font-semibold text-[#0F172A]">
                      {formatBRL(simulation.requiredIncome)}/mês
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[#64748B] leading-relaxed pt-1">
                  Simulação ilustrativa baseada em taxa média de 10,99% a.a. + TR. As condições finais (taxa, CET, uso de FGTS e aprovação) dependem da análise de crédito de cada banco.
                </p>
              </div>

              <div className="bg-[#0F2744] text-white rounded-2xl p-5 space-y-2.5">
                <h2 className="text-sm font-bold">
                  Vai arrematar um imóvel de leilão financiado?
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Em leilões extrajudiciais de bancos, o ideal é aprovar sua carta de crédito antes do encerramento da praça para dar lance com segurança.
                </p>
                <div className="pt-1">
                  <Link
                    href="/"
                    className="inline-block text-xs font-bold text-emerald-300 hover:underline"
                  >
                    Ver imóveis de leilão financiáveis em SP →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function FinanciamentoPage() {
  return (
    <Suspense fallback={null}>
      <FinanciamentoContent />
    </Suspense>
  );
}
