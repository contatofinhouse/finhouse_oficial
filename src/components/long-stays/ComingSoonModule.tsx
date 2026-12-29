"use client";

import React from "react";
import { SidebarModuleId } from "@/lib/long-stays/types";

const COMING_SOON_INFO: Record<string, { title: string; description: string }> = {
  captacao: {
    title: "Captação de Imóveis (Em breve)",
    description:
      "Em breve este módulo fará raspagem automática de novos imóveis anunciados para locação em portais como OLX, Viva Real e Zap Imóveis, centralizando oportunidades de captação na mesma tela.",
  },
  repasses: {
    title: "Repasses Automáticos (Em breve)",
    description:
      "Em breve você terá o extrato detalhado de repasses líquidos e split D+1 por proprietário e SPE.",
  },
  aprovacoes: {
    title: "Central de Aprovações (Em breve)",
    description:
      "Em breve esta fila consolidará aprovações extras de despesas, descontos e reajustes anuais pelo IPCA.",
  },
  antecipacao: {
    title: "Antecipação de Aluguéis (Em breve)",
    description:
      "Em breve proprietários poderão simular e antecipar parcelas líquidas de contratos ativos direto pela plataforma.",
  },
  protestos: {
    title: "Protestos e Serasa (Em breve)",
    description:
      "Em breve será possível acionar negativação Serasa e protesto em cartório (CENPROT) em 1 clique para faturas em atraso.",
  },
  dimob: {
    title: "DIMOB e Informes de Rendimentos (Em breve)",
    description:
      "Em breve este módulo consolidará o ano-calendário completo para download do arquivo .DEC da Receita Federal e Informes anuais em PDF.",
  },
  transacoes: {
    title: "Transações Financeiras (Em breve)",
    description:
      "Em breve você acompanhará o livro-razão conciliado de todas as entradas e saídas via webhook do Asaas.",
  },
  seguros: {
    title: "Seguros e Garantias (Em breve)",
    description:
      "Em breve centralizaremos apólices de Seguro Incêndio, Seguro Fiança, caução e vencimentos de garantias.",
  },
  faturas: {
    title: "Faturas da Plataforma (Em breve)",
    description:
      "Em breve ficará disponível aqui o extrato mensal de consumo de consultas e contratos por imobiliária cliente.",
  },
};

export default function ComingSoonModule({ moduleId }: { moduleId: SidebarModuleId }) {
  const info = COMING_SOON_INFO[moduleId] || {
    title: "Módulo em breve",
    description: "Esta funcionalidade será liberada na próxima fase do finHouse Long Stays Manager.",
  };

  return (
    <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 sm:p-14 text-center max-w-2xl mx-auto mt-6 space-y-3">
      <span className="inline-block px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider">
        Em breve
      </span>
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{info.title}</h1>
      <p className="text-sm text-slate-600 leading-relaxed">{info.description}</p>
    </div>
  );
}
