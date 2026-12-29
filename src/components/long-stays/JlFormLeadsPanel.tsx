"use client";

import React, { useEffect, useState } from "react";
import { JlFormLeadRecord } from "@/app/api/long-stays/jl-leads/route";
import { ExternalLink, FileText, RefreshCw, Search } from "lucide-react";

interface Props {
  onSelectLeadForAnalysis: (lead: {
    cpf: string;
    name: string;
    income: number;
    propertyLabel: string;
  }) => void;
}

function parseIncomeValue(val: number | string | null | undefined): number {
  if (typeof val === "number") return val;
  if (!val) return 0;
  const cleaned = String(val)
    .replace("R$", "")
    .replace(/\./g, "")
    .replace(",", ".")
    .trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export default function JlFormLeadsPanel({ onSelectLeadForAnalysis }: Props) {
  const [leads, setLeads] = useState<JlFormLeadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLeads = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/long-stays/jl-leads");
      const data = await res.json();
      setLeads(data.leads || []);
      if (data.error) setErrorMsg(data.error);
    } catch {
      setErrorMsg("Erro ao carregar fichas do /jl-form.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Fichas Recebidas do Formulário /jl-form ({leads.length})
          </h3>
          <p className="text-xs text-slate-500">
            Leitura direta da tabela <code>leads_jl</code> e dos anexos do bucket{" "}
            <code>documentos_leads</code> no Supabase.
          </p>
        </div>
        <button
          type="button"
          onClick={loadLeads}
          className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Atualizar
        </button>
      </div>

      {errorMsg && (
        <div className="m-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Aviso Supabase (<code>leads_jl</code>): {errorMsg}
        </div>
      )}

      {!loading && leads.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">
          Nenhuma ficha encontrada em <code>leads_jl</code> ainda (ou aguardando{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> caso a tabela tenha RLS restrito).
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {leads.map((lead) => {
            const incomeNum = parseIncomeValue(lead.renda_mensal_bruta);
            const docsEntries = lead.documentos ? Object.entries(lead.documentos) : [];
            const isDone = lead.status === "finalizado";

            return (
              <div
                key={lead.cpf}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {lead.nome_completo || "Cadastro em preenchimento"}
                    </span>
                    <span className="text-xs font-mono text-slate-500">CPF {lead.cpf}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                        isDone
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {isDone ? "Finalizada" : "Em preenchimento"}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {lead.unidade_pretendida ? `Unidade: ${lead.unidade_pretendida} · ` : ""}
                    Renda declarada:{" "}
                    <strong>
                      {incomeNum > 0
                        ? incomeNum.toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })
                        : "Não informada"}
                    </strong>
                    {lead.telefone_celular ? ` · ${lead.telefone_celular}` : ""}
                    {lead.email ? ` · ${lead.email}` : ""}
                  </div>
                  {docsEntries.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {docsEntries.map(([key, url]) => (
                        <a
                          key={key}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-blue-50 text-[11px] font-medium text-slate-700 hover:text-[#0F2744] border border-slate-200"
                        >
                          <FileText className="w-3 h-3" />
                          {key.replace(/_/g, " ").slice(0, 22)}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onSelectLeadForAnalysis({
                      cpf: lead.cpf,
                      name: lead.nome_completo || "",
                      income: incomeNum || 9500,
                      propertyLabel: lead.unidade_pretendida || "Ficha /jl-form",
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  Puxar para Análise Direct Data
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
