"use client";

import React, { useEffect, useState } from "react";
import { LeaseContract, OrganizationTenant, PropertyOwner } from "@/lib/long-stays/types";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Printer,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  openPrintableSignedContractPdf,
  PrintableEnvelopeData,
} from "./SignatureAuditPdf";

interface Props {
  activeOrg: OrganizationTenant;
  leases: LeaseContract[];
  owners: PropertyOwner[];
  onUpdateLeaseSignature: (leaseId: string, token: string, url: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  locatario: "Locatário",
  locador: "Locador / SPE",
  fiador: "Fiador",
  testemunha: "Testemunha",
};

export default function NativeSignatureModule({
  activeOrg,
  leases,
  owners,
  onUpdateLeaseSignature,
}: Props) {
  const [selectedLeaseId, setSelectedLeaseId] = useState(leases[0]?.id || "");
  const [includeWitness, setIncludeWitness] = useState(false);
  const [witnessName, setWitnessName] = useState("");
  const [witnessCpf, setWitnessCpf] = useState("");
  const [witnessEmail, setWitnessEmail] = useState("");
  const [creating, setCreating] = useState(false);
  const [envelopes, setEnvelopes] = useState<
    (PrintableEnvelopeData & { storage_mode?: string })[]
  >([]);
  const [loadingList, setLoadingList] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const fetchEnvelopes = async () => {
    setLoadingList(true);
    try {
      const res = await fetch(
        `/api/long-stays/signatures/envelopes?organizationId=${encodeURIComponent(
          activeOrg.id
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        setEnvelopes(data.envelopes || []);
      }
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchEnvelopes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrg.id]);

  const handleCreateEnvelope = async () => {
    const lease = leases.find((l) => l.id === selectedLeaseId) || leases[0];
    if (!lease) return;
    const owner = owners.find((o) => o.id === lease.ownerId);

    const signers = [
      {
        role: "locatario",
        name: lease.tenantName,
        cpf: lease.tenantCpf,
        email: lease.tenantEmail || "locatario@finhousebr.com.br",
        phone: lease.tenantPhone,
      },
      {
        role: "locador",
        name: owner?.name || lease.ownerName || activeOrg.legalName,
        cpf: owner?.document || activeOrg.cnpj,
        email: owner?.email || activeOrg.email,
        phone: owner?.phone || activeOrg.phone,
      },
    ];

    if (includeWitness && witnessName.trim() && witnessEmail.trim()) {
      signers.push({
        role: "testemunha",
        name: witnessName.trim(),
        cpf: witnessCpf.trim() || "000.000.000-00",
        email: witnessEmail.trim(),
        phone: "",
      });
    }

    setCreating(true);
    try {
      const res = await fetch("/api/long-stays/signatures/envelopes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.id,
          leaseId: lease.id,
          createdByName: activeOrg.name,
          orgLegalName: activeOrg.legalName,
          orgCnpj: activeOrg.cnpj,
          orgCreci: activeOrg.creci,
          ownerName: owner?.name || lease.ownerName || activeOrg.legalName,
          tenantName: lease.tenantName,
          tenantCpf: lease.tenantCpf,
          propertyAddress: lease.propertyAddress,
          rentAmount: lease.rentAmount,
          dueDay: lease.dueDay,
          readjustmentIndex: lease.readjustmentIndex,
          startDate: lease.startDate,
          endDate: lease.endDate,
          guaranteeType: lease.guaranteeType,
          signers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao criar envelope.");

      const firstToken = data.envelope?.signers?.[0]?.sign_token || "";
      const firstUrl = firstToken
        ? `/long-stays/assinar/${firstToken}`
        : "/long-stays";
      onUpdateLeaseSignature(lease.id, data.envelope.id, firstUrl);
      setWitnessName("");
      setWitnessCpf("");
      setWitnessEmail("");
      setIncludeWitness(false);
      await fetchEnvelopes();
    } catch (err: any) {
      alert(err?.message || "Não foi possível criar o envelope.");
    } finally {
      setCreating(false);
    }
  };

  const getSignUrl = (token: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://finhousebr.com.br";
    return `${origin}/long-stays/assinar/${token}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Assinatura Eletrônica Própria finHouse
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Validade jurídica no Brasil (<strong>MP nº 2.200-2/2001</strong> e{" "}
            <strong>Lei nº 14.063/2020</strong>) com código OTP por e-mail, assinatura desenhada ou
            digitada, hash SHA-256 e trilha de auditoria. <strong>Custo: R$ 0/mês.</strong>
          </p>
        </div>
        <button
          onClick={fetchEnvelopes}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`} />
          Atualizar Status
        </button>
      </div>

      {/* Create Envelope Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Selecionar Contrato para Enviar à Assinatura
            </label>
            <select
              value={selectedLeaseId}
              onChange={(e) => setSelectedLeaseId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {leases.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.tenantName} · {l.propertyAddress}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleCreateEnvelope}
            disabled={creating}
            className="h-10 px-5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            {creating ? "Criando Envelope..." : "Gerar Envelope e Links de Assinatura"}
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={includeWitness}
              onChange={(e) => setIncludeWitness(e.target.checked)}
              className="w-4 h-4 accent-[#0F2744]"
            />
            Adicionar testemunha (opcional)
          </label>
          {includeWitness && (
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <input
                value={witnessName}
                onChange={(e) => setWitnessName(e.target.value)}
                placeholder="Nome completo da testemunha"
                className="h-9 px-3 rounded-lg border border-slate-300"
              />
              <input
                value={witnessCpf}
                onChange={(e) => setWitnessCpf(e.target.value)}
                placeholder="CPF da testemunha"
                className="h-9 px-3 rounded-lg border border-slate-300 font-mono"
              />
              <input
                type="email"
                value={witnessEmail}
                onChange={(e) => setWitnessEmail(e.target.value)}
                placeholder="E-mail da testemunha"
                className="h-9 px-3 rounded-lg border border-slate-300"
              />
            </div>
          )}
        </div>
      </div>

      {/* Envelopes List */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-sm font-bold text-slate-900">
            Envelopes Emitidos ({envelopes.length})
          </span>
          <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Hash SHA-256 + OTP + Trilha de Auditoria
          </span>
        </div>

        {envelopes.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhum envelope gerado ainda. Clique em{" "}
            <strong>Gerar Envelope e Links de Assinatura</strong> acima para criar o primeiro
            contrato assinável.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {envelopes.map((env) => (
              <div key={env.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{env.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                          env.status === "completed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {env.status === "completed" ? "Concluído" : "Aguardando Assinaturas"}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      SHA-256: {env.document_sha256.slice(0, 32)}...
                    </div>
                  </div>
                  <button
                    onClick={() => openPrintableSignedContractPdf(env)}
                    className="px-3.5 py-2 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF + Trilha de Auditoria
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  {env.signers.map((s) => {
                    const url = s.sign_token ? getSignUrl(s.sign_token) : "";
                    const waText = encodeURIComponent(
                      `Olá ${s.name}, segue o link seguro para assinar eletronicamente o documento "${env.title}": ${url}`
                    );
                    return (
                      <div
                        key={s.id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <strong className="text-slate-900">{s.name}</strong>
                            <span className="text-slate-500 ml-1.5">
                              ({ROLE_LABELS[s.role] || s.role})
                            </span>
                          </div>
                          {s.status === "signed" ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Assinado
                            </span>
                          ) : (
                            <span className="text-amber-700 font-semibold">Pendente</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          CPF {s.cpf} · {s.email}
                        </div>
                        {s.sign_token && s.status !== "signed" && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold inline-flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" /> Abrir
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(url);
                                setCopiedToken(s.sign_token || null);
                                setTimeout(() => setCopiedToken(null), 1800);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedToken === s.sign_token ? "Copiado!" : "Copiar Link"}
                            </button>
                            <a
                              href={`https://wa.me/${(s.phone || "").replace(/\D/g, "")}?text=${waText}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1"
                            >
                              <MessageCircle className="w-3 h-3" /> WhatsApp
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
