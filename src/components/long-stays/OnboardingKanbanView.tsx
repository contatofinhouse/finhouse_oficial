"use client";

import React, { useEffect, useState } from "react";
import {
  CreditAnalysisReport,
  LeaseContract,
  LeaseDocumentRecord,
  OnboardingCard,
  OnboardingStage,
  OrganizationTenant,
  PropertyOwner,
  RentCharge,
} from "@/lib/long-stays/types";
import { formatBrPhone, formatCpfOrCnpj } from "@/lib/long-stays/br-format";
import { generateLeaseInstallments } from "@/lib/long-stays/installments";
import { JlFormLeadRecord } from "@/app/api/long-stays/jl-leads/route";
import { openPrintable13PageDossier } from "./CreditDossier13PagesModal";
import {
  openPrintableSignedContractPdf,
  PrintableEnvelopeData,
} from "./SignatureAuditPdf";
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

interface Props {
  activeOrg: OrganizationTenant;
  cards: OnboardingCard[];
  owners: PropertyOwner[];
  creditReports: CreditAnalysisReport[];
  onUpsertCards: (cards: OnboardingCard[]) => void;
  onUpdateCard: (card: OnboardingCard) => void;
  onDeleteCard: (cardId: string) => void;
  onAddCreditReport: (report: CreditAnalysisReport) => void;
  onOpenFullCreditModal: (report: CreditAnalysisReport) => void;
  onActivateLeaseInPortfolio: (
    lease: LeaseContract,
    initialCharges: RentCharge[],
    initialDoc: LeaseDocumentRecord | null,
    completedCardId: string
  ) => void;
}

const COLUMNS: { id: OnboardingStage; step: string; title: string; accent: string }[] = [
  {
    id: "ficha_recebida",
    step: "1",
    title: "Ficha Recebida",
    accent: "border-t-blue-500",
  },
  {
    id: "em_analise",
    step: "2",
    title: "Análise Cadastral",
    accent: "border-t-amber-500",
  },
  {
    id: "contrato",
    step: "3",
    title: "Contrato (PDF ou Minuta)",
    accent: "border-t-indigo-500",
  },
  {
    id: "em_assinatura",
    step: "4",
    title: "Em Assinatura",
    accent: "border-t-emerald-500",
  },
];

const fmtBrl = (v: number) =>
  (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function parseIncome(val: number | string | null | undefined): number {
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

export default function OnboardingKanbanView({
  activeOrg,
  cards,
  owners,
  creditReports,
  onUpsertCards,
  onUpdateCard,
  onDeleteCard,
  onAddCreditReport,
  onOpenFullCreditModal,
  onActivateLeaseInPortfolio,
}: Props) {
  const orgCards = cards.filter((c) => c.organizationId === activeOrg.id);
  const orgOwners = owners.filter((o) => o.organizationId === activeOrg.id);

  const [viewMode, setViewMode] = useState<"kanban" | "assinados">("kanban");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"ficha" | "analise" | "contrato">("ficha");
  const [syncingJl, setSyncingJl] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);

  // All signature envelopes for the audit trail / signed contracts tab
  const [allEnvelopes, setAllEnvelopes] = useState<
    (PrintableEnvelopeData & {
      signers: (PrintableEnvelopeData["signers"][number] & {
        email?: string;
        phone?: string | null;
        sign_token?: string;
      })[];
    })[]
  >([]);
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);

  // Editable signers list before sending (Locatario + Locador + Gestor)
  const [draftSigners, setDraftSigners] = useState<
    { id: string; role: "locatario" | "locador" | "fiador" | "testemunha"; name: string; cpf: string; email: string }[]
  >([]);

  // New manual lead modal
  const [newName, setNewName] = useState("");
  const [newDoc, setNewDoc] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newIncome, setNewIncome] = useState("9000");
  const [newAddress, setNewAddress] = useState("");
  const [newRent, setNewRent] = useState("2500");

  // Editable contract start date (system always generates the next 12 monthly installments)
  const [gradStartDate, setGradStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  // Direct Data query inside drawer
  const [runningDd, setRunningDd] = useState(false);
  const [ddError, setDdError] = useState<string | null>(null);

  // Signature envelope inside drawer
  const [creatingEnv, setCreatingEnv] = useState(false);
  const [activeEnvelope, setActiveEnvelope] = useState<
    (PrintableEnvelopeData & {
      signers: (PrintableEnvelopeData["signers"][number] & {
        email?: string;
        phone?: string | null;
        sign_token?: string;
      })[];
    }) | null
  >(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const selectedCard = orgCards.find((c) => c.id === selectedCardId) || null;
  const linkedReport = selectedCard
    ? creditReports.find(
        (r) =>
          r.id === selectedCard.creditReportId ||
          r.personalInfo.cpf.replace(/\D/g, "") ===
            selectedCard.candidateDoc.replace(/\D/g, "")
      ) || null
    : null;

  // Auto-sync incoming leads from /jl-form (`leads_jl`)
  const syncFromJlForm = async () => {
    setSyncingJl(true);
    try {
      const res = await fetch("/api/long-stays/jl-leads");
      const data = await res.json();
      const leads: JlFormLeadRecord[] = data?.leads || [];
      if (leads.length === 0) return;

      const existingDocs = new Set(
        cards.map((c) => c.candidateDoc.replace(/\D/g, ""))
      );
      const defaultOwner = orgOwners[0] || null;
      const newImports: OnboardingCard[] = [];

      leads.forEach((lead) => {
        const cleanDoc = (lead.cpf || "").replace(/\D/g, "");
        if (!cleanDoc || existingDocs.has(cleanDoc)) return;
        existingDocs.add(cleanDoc);
        const nowStr = new Date().toLocaleDateString("pt-BR");
        newImports.push({
          id: `onb-jl-${cleanDoc}`,
          organizationId: activeOrg.id,
          stage: "ficha_recebida",
          source: "jl_form",
          candidateName: lead.nome_completo || `Interessado CPF ${formatCpfOrCnpj(cleanDoc)}`,
          candidateDoc: formatCpfOrCnpj(cleanDoc),
          candidateEmail: lead.email || "",
          candidatePhone: formatBrPhone(lead.telefone_celular || ""),
          declaredIncome: parseIncome(lead.renda_mensal_bruta) || 0,
          propertyAddress: lead.unidade_pretendida || "",
          ownerId: defaultOwner?.id || null,
          ownerName: defaultOwner?.name || null,
          rentAmount: 2500,
          condominiumAmount: 0,
          iptuAmount: 0,
          dueDay: 10,
          guaranteeType: "Caução 3x",
          jlFormDocuments: lead.documentos || undefined,
          contractMode: "upload_pdf",
          createdAt: nowStr,
          updatedAt: nowStr,
        });
      });

      if (newImports.length > 0) {
        onUpsertCards([...newImports, ...cards]);
      }
    } catch {
      // silent
    } finally {
      setSyncingJl(false);
    }
  };

  useEffect(() => {
    syncFromJlForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeOrg.id]);

  const refreshEnvelope = async (envelopeId?: string) => {
    const targetEnvId = envelopeId || selectedCard?.envelopeId;
    try {
      const res = await fetch(
        `/api/long-stays/signatures/envelopes?organizationId=${encodeURIComponent(
          activeOrg.id
        )}`
      );
      if (res.ok) {
        const data = await res.json();
        const list = data.envelopes || [];
        setAllEnvelopes(list);
        if (targetEnvId) {
          const found = list.find((e: any) => e.id === targetEnvId);
          setActiveEnvelope(found || null);
        } else {
          setActiveEnvelope(null);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refreshEnvelope(selectedCard?.envelopeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCard?.id, selectedCard?.envelopeId, activeOrg.id]);

  // Pre-populate default signers: Locatario (/jl-form), Locador (Proprietario) e Gestor (Configuracoes)
  useEffect(() => {
    if (!selectedCard) {
      setDraftSigners([]);
      return;
    }
    const owner = orgOwners.find((o) => o.id === selectedCard.ownerId);
    setDraftSigners([
      {
        id: "sig-locatario",
        role: "locatario",
        name: selectedCard.candidateName || "",
        cpf: selectedCard.candidateDoc || "",
        email: selectedCard.candidateEmail || "",
      },
      {
        id: "sig-locador",
        role: "locador",
        name: owner?.name || selectedCard.ownerName || activeOrg.legalName,
        cpf: owner?.document || activeOrg.cnpj,
        email: owner?.email || activeOrg.email,
      },
      {
        id: "sig-gestor",
        role: "testemunha",
        name: activeOrg.signatureManagerName || activeOrg.name,
        cpf: activeOrg.signatureManagerDoc || activeOrg.cnpj,
        email: activeOrg.signatureManagerEmail || activeOrg.email,
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCard?.id, selectedCard?.ownerId]);

  const openCardDrawer = (card: OnboardingCard) => {
    setSelectedCardId(card.id);
    setDdError(null);
    if (card.stage === "ficha_recebida") setDrawerTab("ficha");
    else if (card.stage === "em_analise") setDrawerTab("analise");
    else setDrawerTab("contrato");
  };

  const handleCreateManualCard = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultOwner = orgOwners[0] || null;
    const nowStr = new Date().toLocaleDateString("pt-BR");
    const created: OnboardingCard = {
      id: `onb-${Date.now()}`,
      organizationId: activeOrg.id,
      stage: "ficha_recebida",
      source: "manual",
      candidateName: newName.trim(),
      candidateDoc: formatCpfOrCnpj(newDoc),
      candidateEmail: newEmail.trim(),
      candidatePhone: formatBrPhone(newPhone),
      declaredIncome: Number(newIncome) || 0,
      propertyAddress: newAddress.trim(),
      ownerId: defaultOwner?.id || null,
      ownerName: defaultOwner?.name || null,
      rentAmount: Number(newRent) || 2500,
      condominiumAmount: 0,
      iptuAmount: 0,
      dueDay: 10,
      guaranteeType: "Caução 3x",
      contractMode: "upload_pdf",
      createdAt: nowStr,
      updatedAt: nowStr,
    };
    onUpsertCards([created, ...cards]);
    setShowNewModal(false);
    setNewName("");
    setNewDoc("");
    setNewPhone("");
    setNewEmail("");
    setNewAddress("");
    openCardDrawer(created);
  };

  const handleRunDirectData = async () => {
    if (!selectedCard) return;
    setDdError(null);
    const digits = selectedCard.candidateDoc.replace(/\D/g, "");
    if (digits.length < 11) {
      setDdError("Informe um CPF (11 dígitos) ou CNPJ válido antes de consultar.");
      return;
    }
    setRunningDd(true);
    try {
      const res = await fetch("/api/long-stays/credit-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cpf: digits.slice(0, 11),
          candidateName: selectedCard.candidateName,
          declaredIncome: selectedCard.declaredIncome || 9000,
          targetRent: selectedCard.rentAmount || 2500,
          propertyLabel: selectedCard.propertyAddress || "Ficha em Onboarding",
          organizationId: activeOrg.id,
          issuedBy: activeOrg.name,
          tier: "completo",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao consultar Direct Data.");
      onAddCreditReport(data.report);
      onUpdateCard({
        ...selectedCard,
        stage: selectedCard.stage === "ficha_recebida" ? "em_analise" : selectedCard.stage,
        creditReportId: data.report.id,
        creditScore: data.report.financialRestrictions.score,
        creditBand: data.report.financialRestrictions.scoreBand,
        updatedAt: new Date().toLocaleDateString("pt-BR"),
      });
    } catch (err: any) {
      setDdError(err?.message || "Erro na consulta cadastral.");
    } finally {
      setRunningDd(false);
    }
  };

  const handleContractPdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedCard) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateCard({
        ...selectedCard,
        contractMode: "upload_pdf",
        uploadedPdfName: file.name,
        uploadedPdfDataUrl: String(reader.result || ""),
        updatedAt: new Date().toLocaleDateString("pt-BR"),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDispatchSignature = async () => {
    if (!selectedCard) return;
    if (
      selectedCard.contractMode === "upload_pdf" &&
      !selectedCard.uploadedPdfDataUrl
    ) {
      alert("Suba o arquivo PDF do contrato ou mude para Minuta Automática.");
      return;
    }
    if (!selectedCard.propertyAddress.trim()) {
      alert("Preencha o endereço do imóvel antes de enviar para assinatura.");
      return;
    }

    if (draftSigners.length === 0) {
      alert("Inclua ao menos um signatário antes de enviar.");
      return;
    }
    const missingEmail = draftSigners.some((s) => !s.email.trim());
    if (missingEmail) {
      alert("Preencha o e-mail de todos os signatários para envio e rastreio.");
      return;
    }

    const owner = orgOwners.find((o) => o.id === selectedCard.ownerId);
    setCreatingEnv(true);
    try {
      const res = await fetch("/api/long-stays/signatures/envelopes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.id,
          title: `Contrato de Locação - ${selectedCard.candidateName}`,
          createdByName: activeOrg.name,
          orgLegalName: activeOrg.legalName,
          orgCnpj: activeOrg.cnpj,
          orgCreci: activeOrg.creci,
          ownerName: owner?.name || selectedCard.ownerName || activeOrg.legalName,
          tenantName: selectedCard.candidateName,
          tenantCpf: selectedCard.candidateDoc,
          propertyAddress: selectedCard.propertyAddress,
          rentAmount: selectedCard.rentAmount,
          dueDay: selectedCard.dueDay,
          readjustmentIndex: "IPCA",
          startDate: new Date().toLocaleDateString("pt-BR"),
          endDate: "30 meses",
          guaranteeType: selectedCard.guaranteeType,
          contractPdfDataUrl:
            selectedCard.contractMode === "upload_pdf"
              ? selectedCard.uploadedPdfDataUrl
              : null,
          contractPdfFilename:
            selectedCard.contractMode === "upload_pdf"
              ? selectedCard.uploadedPdfName
              : null,
          signers: draftSigners.map((s) => ({
            role: s.role,
            name: s.name.trim(),
            cpf: s.cpf.trim(),
            email: s.email.trim(),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erro ao gerar links.");

      const updated: OnboardingCard = {
        ...selectedCard,
        stage: "em_assinatura",
        envelopeId: data.envelope.id,
        updatedAt: new Date().toLocaleDateString("pt-BR"),
      };
      onUpdateCard(updated);
      setActiveEnvelope(data.envelope);
    } catch (err: any) {
      alert(err?.message || "Falha ao enviar para assinatura.");
    } finally {
      setCreatingEnv(false);
    }
  };

  const handleGraduateToActiveLease = () => {
    if (!selectedCard) return;
    const owner = orgOwners.find((o) => o.id === selectedCard.ownerId) || null;
    const adminPct = owner?.adminFeePct || activeOrg.defaultAdminFeePct;
    const leaseId = `lease-${Date.now()}`;
    const rent = Number(selectedCard.rentAmount) || 0;
    const condo = Number(selectedCard.condominiumAmount) || 0;
    const iptu = Number(selectedCard.iptuAmount) || 0;
    const total = rent + condo + iptu;
    const adminFee = Number(((rent * adminPct) / 100).toFixed(2));

    const now = new Date();
    const startIso = gradStartDate || now.toISOString().slice(0, 10);
    const monthsTotal = 12;
    const startParts = startIso.split("-").map(Number);
    const startObj = new Date(
      startParts[0] || now.getFullYear(),
      (startParts[1] || now.getMonth() + 1) - 1,
      startParts[2] || now.getDate()
    );
    const nextYear = new Date(startObj);
    nextYear.setFullYear(startObj.getFullYear() + 1);
    const endDt = new Date(startObj);
    endDt.setMonth(startObj.getMonth() + monthsTotal);

    const newLease: LeaseContract = {
      id: leaseId,
      organizationId: activeOrg.id,
      propertyId: `prop-${Date.now()}`,
      ownerId: owner?.id || null,
      ownerName: owner?.name || activeOrg.legalName,
      tenantName: selectedCard.candidateName,
      tenantCpf: selectedCard.candidateDoc,
      tenantEmail: selectedCard.candidateEmail || "locatario@finhousebr.com.br",
      tenantPhone: selectedCard.candidatePhone || "(11) 99999-0000",
      propertyAddress: selectedCard.propertyAddress || "Imóvel Locado",
      neighborhood: "São Paulo",
      city: "São Paulo",
      state: "SP",
      rentAmount: rent,
      condominiumAmount: condo,
      iptuAmount: iptu,
      fireInsuranceAmount: 0,
      adminFeePct: adminPct,
      dueDay: selectedCard.dueDay || 10,
      readjustmentIndex: "IPCA",
      startDate: startIso,
      endDate: endDt.toISOString().slice(0, 10),
      monthsRemaining: monthsTotal,
      nextReadjustmentDate: nextYear.toISOString().slice(0, 10),
      readjustmentStatus: "em_dia",
      billingStatus: "em_dia",
      guaranteeType: selectedCard.guaranteeType,
      guaranteeProvider: selectedCard.guaranteeType,
      fireInsurancePolicy: "Vigente",
      fireInsuranceExpiresAt: nextYear.toISOString().slice(0, 10),
      fireInsuranceStatus: "vigente",
      signatureStatus: "assinado",
      zapsignToken: selectedCard.envelopeId,
      archived: false,
      updatedAt: startIso,
    };

    const initialCharges = generateLeaseInstallments({
      lease: newLease,
      startDateIso: startIso,
      monthsCount: monthsTotal,
      dueDay: newLease.dueDay,
      fixedPixKey: activeOrg.pixKey || activeOrg.cnpj,
    });

    const initialDoc: LeaseDocumentRecord | null = selectedCard.uploadedPdfDataUrl
      ? {
          id: `doc-${Date.now()}`,
          organizationId: activeOrg.id,
          leaseId,
          category: "contrato_locacao",
          title: `Contrato Principal - ${selectedCard.candidateName}`,
          fileName: selectedCard.uploadedPdfName || "contrato_locacao.pdf",
          fileSizeKb: Math.max(
            10,
            Math.round((selectedCard.uploadedPdfDataUrl.length * 0.75) / 1024)
          ),
          mimeType: "application/pdf",
          dataUrl: selectedCard.uploadedPdfDataUrl,
          uploadedAt: new Date().toLocaleDateString("pt-BR"),
        }
      : null;

    setSelectedCardId(null);
    onActivateLeaseInPortfolio(newLease, initialCharges, initialDoc, selectedCard.id);
  };

  const getSignUrl = (token: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://finhousebr.com.br";
    return `${origin}/long-stays/assinar/${token}`;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Novos Contratos
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Esteira de entrada: fichas do <code>/jl-form</code> → análise Direct Data → contrato
            → assinatura por e-mail com trilha de auditoria.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-200/70 p-0.5 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                viewMode === "kanban"
                  ? "bg-white text-[#0F2744] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Kanban (Esteira)
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode("assinados");
                refreshEnvelope();
              }}
              className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                viewMode === "assinados"
                  ? "bg-white text-[#0F2744] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Assinados &amp; Auditoria ({allEnvelopes.length})
            </button>
          </div>
          <button
            type="button"
            onClick={syncFromJlForm}
            disabled={syncingJl}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingJl ? "animate-spin" : ""}`} />
            Sincronizar /jl-form
          </button>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="h-9 px-4 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Interessado
          </button>
        </div>
      </div>

      {viewMode === "assinados" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Contratos Enviados, Assinados e Trilha de Auditoria
              </h2>
              <p className="text-xs text-slate-500">
                Rastreio completo por e-mail, IP, OTP, data/hora e hash SHA-256.
              </p>
            </div>
            <button
              type="button"
              onClick={() => refreshEnvelope()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Atualizar Logs
            </button>
          </div>

          {allEnvelopes.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              Nenhum contrato enviado para assinatura eletrônica ainda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allEnvelopes.map((env) => {
                const isExpanded = expandedAuditId === env.id;
                return (
                  <div key={env.id} className="p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {env.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                              env.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {env.status === "completed"
                              ? "Concluído / Assinado"
                              : "Aguardando Assinaturas"}
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          SHA-256: {env.document_sha256}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAuditId(isExpanded ? null : env.id)
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 cursor-pointer"
                        >
                          {isExpanded
                            ? "Ocultar Trilha"
                            : `Ver Trilha de Auditoria (${env.audit_logs?.length || 0})`}
                        </button>
                        <button
                          type="button"
                          onClick={() => openPrintableSignedContractPdf(env)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> Imprimir PDF
                        </button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-2">
                      {env.signers.map((s) => (
                        <div
                          key={s.id}
                          className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <strong className="text-slate-900 truncate">{s.name}</strong>
                            <span
                              className={`text-[10.5px] font-bold ${
                                s.status === "signed"
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              {s.status === "signed" ? "Assinado" : "Pendente"}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {s.role} · {s.email}
                          </div>
                          {s.signed_ip && (
                            <div className="text-[10px] font-mono text-slate-400">
                              IP: {s.signed_ip}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {isExpanded && (
                      <div className="rounded-lg border border-slate-200 overflow-hidden mt-2">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                            <tr>
                              <th className="px-3 py-2">Data / Hora</th>
                              <th className="px-3 py-2">Evento</th>
                              <th className="px-3 py-2">Ator</th>
                              <th className="px-3 py-2">IP</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(env.audit_logs || []).map((log) => (
                              <tr key={log.id}>
                                <td className="px-3 py-2 font-mono text-slate-600">
                                  {new Date(log.created_at).toLocaleString("pt-BR")}
                                </td>
                                <td className="px-3 py-2 font-semibold text-slate-800">
                                  {log.event_type}
                                </td>
                                <td className="px-3 py-2 text-slate-700">{log.actor_label}</td>
                                <td className="px-3 py-2 font-mono text-slate-500">
                                  {log.ip_address || "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {viewMode === "kanban" && (
      <>
      {/* 4-Column Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {COLUMNS.map((col) => {
          const colCards = orgCards.filter((c) => c.stage === col.id);
          return (
            <div
              key={col.id}
              className={`bg-slate-100/80 rounded-xl border border-slate-200 border-t-4 ${col.accent} p-3 min-h-[460px] flex flex-col`}
            >
              <div className="flex items-center justify-between px-1 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-white border border-slate-300 text-[11px] font-extrabold text-slate-700 flex items-center justify-center">
                    {col.step}
                  </span>
                  <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    {col.title}
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-600">
                  {colCards.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {colCards.length === 0 ? (
                  <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center text-[11px] text-slate-400">
                    Nenhum card nesta etapa
                  </div>
                ) : (
                  colCards.map((card) => {
                    const docsCount = card.jlFormDocuments
                      ? Object.keys(card.jlFormDocuments).length
                      : 0;
                    return (
                      <div
                        key={card.id}
                        onClick={() => openCardDrawer(card)}
                        className="bg-white rounded-xl border border-slate-200 hover:border-[#2563EB] hover:shadow-md p-3.5 cursor-pointer transition-all space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-xs text-slate-900 leading-snug">
                            {card.candidateName}
                          </div>
                          {card.source === "jl_form" && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[9.5px] font-bold shrink-0">
                              JL Form
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-mono text-slate-500">
                          {card.candidateDoc}
                        </div>

                        {card.propertyAddress && (
                          <div className="text-[11px] text-slate-600 truncate">
                            {card.propertyAddress}
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                          <span className="font-bold text-slate-800">
                            {fmtBrl(card.rentAmount)}/mês
                          </span>

                          {card.creditScore ? (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                              Score {card.creditScore} ({card.creditBand})
                            </span>
                          ) : docsCount > 0 ? (
                            <span className="text-slate-500 text-[10px]">
                              {docsCount} doc(s) anexos
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[10px]">Abrir ficha →</span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* SINGLE-RECORD RIGHT DRAWER (GAVETA UNICA DO CANDIDATO / CONTRATO)     */}
      {/* ===================================================================== */}
      {selectedCard && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
          <div className="bg-white w-full max-w-2xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="bg-[#0F2744] text-white px-6 py-4 flex items-start justify-between gap-3 shrink-0">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-blue-200 font-semibold">
                  <span>Etapa atual:</span>
                  <select
                    value={selectedCard.stage}
                    onChange={(e) =>
                      onUpdateCard({
                        ...selectedCard,
                        stage: e.target.value as OnboardingStage,
                      })
                    }
                    className="bg-white/15 border border-white/20 rounded px-2 py-0.5 text-white text-[11px] font-bold outline-none cursor-pointer"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id} className="text-slate-900">
                        {c.step}. {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <h2 className="text-lg font-extrabold tracking-tight mt-1">
                  {selectedCard.candidateName}
                </h2>
                <p className="text-xs text-blue-200 font-mono">{selectedCard.candidateDoc}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Remover este interessado da esteira?")) {
                      onDeleteCard(selectedCard.id);
                      setSelectedCardId(null);
                    }
                  }}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-red-300 cursor-pointer"
                  title="Remover da esteira"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCardId(null)}
                  className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 3 Clean Step Tabs inside Drawer */}
            <div className="px-6 border-b border-slate-200 bg-slate-50 flex items-center gap-5 text-xs font-bold shrink-0">
              {[
                { id: "ficha", label: "1. Ficha e Documentos" },
                { id: "analise", label: "2. Análise Direct Data" },
                { id: "contrato", label: "3. Contrato e Assinatura" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id as any)}
                  className={`py-3 border-b-2 transition-colors cursor-pointer ${
                    drawerTab === t.id
                      ? "border-[#2563EB] text-[#0F2744]"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* TAB 1: FICHA E ANEXOS /JL-FORM */}
              {drawerTab === "ficha" && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Nome ou Razão Social
                      </label>
                      <input
                        value={selectedCard.candidateName}
                        onChange={(e) =>
                          onUpdateCard({ ...selectedCard, candidateName: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        CPF ou CNPJ
                      </label>
                      <input
                        value={selectedCard.candidateDoc}
                        onChange={(e) =>
                          onUpdateCard({
                            ...selectedCard,
                            candidateDoc: formatCpfOrCnpj(e.target.value),
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        WhatsApp
                      </label>
                      <input
                        value={selectedCard.candidatePhone}
                        onChange={(e) =>
                          onUpdateCard({
                            ...selectedCard,
                            candidatePhone: formatBrPhone(e.target.value),
                          })
                        }
                        placeholder="(11) 99999-0000"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">E-mail</label>
                      <input
                        type="email"
                        value={selectedCard.candidateEmail}
                        onChange={(e) =>
                          onUpdateCard({ ...selectedCard, candidateEmail: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Renda Mensal Bruta (R$)
                      </label>
                      <input
                        type="number"
                        value={selectedCard.declaredIncome || ""}
                        onChange={(e) =>
                          onUpdateCard({
                            ...selectedCard,
                            declaredIncome: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Imóvel / Unidade Pretendida
                      </label>
                      <input
                        value={selectedCard.propertyAddress}
                        onChange={(e) =>
                          onUpdateCard({ ...selectedCard, propertyAddress: e.target.value })
                        }
                        placeholder="Ex: Rua João Lopes 191, Apto 01 - Vila Mariana, SP"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                  </div>

                  {/* Attached documents from /jl-form */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="font-bold text-slate-800">
                      Documentos enviados pelo interessado (<code>/jl-form</code>)
                    </div>
                    {selectedCard.jlFormDocuments &&
                    Object.keys(selectedCard.jlFormDocuments).length > 0 ? (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {Object.entries(selectedCard.jlFormDocuments).map(([key, url]) => (
                          <a
                            key={key}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#2563EB] flex items-center justify-between text-slate-800 font-medium"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <FileText className="w-3.5 h-3.5 text-[#0F2744] shrink-0" />
                              <span className="truncate">{key.replace(/_/g, " ")}</span>
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-500">
                        Nenhum anexo vindo do <code>/jl-form</code> neste card.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateCard({
                          ...selectedCard,
                          stage:
                            selectedCard.stage === "ficha_recebida"
                              ? "em_analise"
                              : selectedCard.stage,
                        });
                        setDrawerTab("analise");
                      }}
                      className="px-4 py-2.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Ir para Análise Cadastral <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: ANALISE DIRECT DATA */}
              {drawerTab === "analise" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div>
                      <div className="font-bold text-slate-900">
                        Análise Completa de Crédito e Antecedentes
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Receita Federal, protestos em cartório (IEPTB/CENPROT), processos judiciais
                        e vínculos societários via Direct Data.
                      </p>
                    </div>

                    {ddError && (
                      <div className="p-2.5 rounded bg-red-50 border border-red-200 text-red-700">
                        {ddError}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleRunDirectData}
                      disabled={runningDd}
                      className="w-full py-2.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {runningDd ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Consultando Direct Data...
                        </>
                      ) : (
                        <>
                          <Search className="w-4 h-4" />
                          {linkedReport ? "Atualizar Consulta Direct Data" : "Executar Consulta Agora"}
                        </>
                      )}
                    </button>
                  </div>

                  {linkedReport && (
                    <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10.5px] uppercase font-bold text-slate-400">
                            Resultado Cadastral
                          </span>
                          <div className="text-base font-black text-slate-900 mt-0.5">
                            Score {linkedReport.financialRestrictions.score} · Faixa{" "}
                            {linkedReport.financialRestrictions.scoreBand}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                          RFB: {linkedReport.personalInfo.rfbStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                        <div className="p-2.5 rounded-lg bg-slate-50">
                          <div className="text-slate-500">Protestos IEPTB</div>
                          <strong className="text-sm text-slate-900">
                            {linkedReport.protests.totalCount}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50">
                          <div className="text-slate-500">Processos CNJ</div>
                          <strong className="text-sm text-slate-900">
                            {linkedReport.judicialRecords.totalFound}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-50">
                          <div className="text-slate-500">Comprometimento</div>
                          <strong className="text-sm text-slate-900">
                            {linkedReport.financialProfile.rentCommitmentPct}%
                          </strong>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onOpenFullCreditModal(linkedReport)}
                          className="flex-1 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-800 cursor-pointer"
                        >
                          Abrir Dossiê Detalhado
                        </button>
                        <button
                          type="button"
                          onClick={() => openPrintable13PageDossier(linkedReport)}
                          className="flex-1 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> PDF 13 Páginas
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateCard({
                          ...selectedCard,
                          stage: "contrato",
                          updatedAt: new Date().toLocaleDateString("pt-BR"),
                        });
                        setDrawerTab("contrato");
                      }}
                      className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Aprovar Ficha e Ir para Contrato
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: CONTRATO (UPLOAD PDF OU MINUTA) + ASSINATURA ELETRONICA */}
              {drawerTab === "contrato" && (
                <div className="space-y-5">
                  {/* Terms */}
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Proprietário / SPE Locadora
                      </label>
                      <select
                        value={selectedCard.ownerId || ""}
                        onChange={(e) => {
                          const ow = orgOwners.find((o) => o.id === e.target.value);
                          onUpdateCard({
                            ...selectedCard,
                            ownerId: ow?.id || null,
                            ownerName: ow?.name || null,
                          });
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="">{activeOrg.legalName} (Padrão)</option>
                        {orgOwners.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name} ({o.document})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Endereço Completo do Imóvel *
                      </label>
                      <input
                        value={selectedCard.propertyAddress}
                        onChange={(e) =>
                          onUpdateCard({ ...selectedCard, propertyAddress: e.target.value })
                        }
                        placeholder="Rua, número, apto, bairro e cidade"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Aluguel Mensal (R$)
                      </label>
                      <input
                        type="number"
                        value={selectedCard.rentAmount}
                        onChange={(e) =>
                          onUpdateCard({
                            ...selectedCard,
                            rentAmount: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Condomínio (R$)
                        </label>
                        <input
                          type="number"
                          value={selectedCard.condominiumAmount}
                          onChange={(e) =>
                            onUpdateCard({
                              ...selectedCard,
                              condominiumAmount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          IPTU (R$)
                        </label>
                        <input
                          type="number"
                          value={selectedCard.iptuAmount}
                          onChange={(e) =>
                            onUpdateCard({
                              ...selectedCard,
                              iptuAmount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Dia Vencimento / Reajuste
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={1}
                          max={28}
                          value={selectedCard.dueDay}
                          onChange={(e) =>
                            onUpdateCard({
                              ...selectedCard,
                              dueDay: Number(e.target.value) || 10,
                            })
                          }
                          className="h-9 px-3 rounded-lg border border-slate-300"
                        />
                        <input
                          readOnly
                          value="IPCA"
                          className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-100 font-bold text-slate-700"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Garantia
                      </label>
                      <select
                        value={selectedCard.guaranteeType}
                        onChange={(e) =>
                          onUpdateCard({
                            ...selectedCard,
                            guaranteeType: e.target.value as any,
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="Caução 3x">Caução 3x</option>
                        <option value="Seguro Fiança">Seguro Fiança</option>
                        <option value="Fiador com Imóvel">Fiador com Imóvel</option>
                        <option value="Título Capitalização">Título Capitalização</option>
                      </select>
                    </div>
                  </div>

                  {/* Hybrid Contract Source: Upload Custom PDF vs Auto Minuta */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        Documento do Contrato
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCard({ ...selectedCard, contractMode: "upload_pdf" })
                          }
                          className={`px-2.5 py-1 rounded-md font-semibold border cursor-pointer ${
                            selectedCard.contractMode === "upload_pdf"
                              ? "bg-white border-[#2563EB] text-[#0F2744]"
                              : "border-transparent text-slate-500"
                          }`}
                        >
                          Subir PDF Próprio
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCard({ ...selectedCard, contractMode: "auto_minuta" })
                          }
                          className={`px-2.5 py-1 rounded-md font-semibold border cursor-pointer ${
                            selectedCard.contractMode === "auto_minuta"
                              ? "bg-white border-[#2563EB] text-[#0F2744]"
                              : "border-transparent text-slate-500"
                          }`}
                        >
                          Minuta Automática
                        </button>
                      </div>
                    </div>

                    {selectedCard.contractMode === "upload_pdf" ? (
                      <label className="w-full p-4 rounded-xl border-2 border-dashed border-slate-300 bg-white hover:border-[#2563EB] flex items-center justify-between gap-3 cursor-pointer">
                        <div className="flex items-center gap-2.5 truncate">
                          <UploadCloud className="w-5 h-5 text-[#0F2744] shrink-0" />
                          <div className="truncate">
                            <div className="font-bold text-slate-800 truncate">
                              {selectedCard.uploadedPdfName ||
                                "Clique para subir o PDF do contrato de locação"}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              O arquivo original receberá hash SHA-256 e links de assinatura OTP
                            </div>
                          </div>
                        </div>
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={handleContractPdfUpload}
                        />
                      </label>
                    ) : (
                      <p className="text-[11px] text-slate-600">
                        O sistema gerará automaticamente o Contrato Residencial (Lei 8.245/91) com
                        cláusula de reajuste IPCA, multa de 10% e dados preenchidos acima.
                      </p>
                    )}

                    {/* Editable Signers (Default: Locatario / Locador / Gestor) */}
                    <div className="pt-2 border-t border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800">
                          Signatários (envio e rastreio somente por e-mail)
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSigners((prev) => [
                              ...prev,
                              {
                                id: `sig-${Date.now()}`,
                                role: "testemunha",
                                name: "",
                                cpf: "",
                                email: "",
                              },
                            ])
                          }
                          className="text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                        >
                          + Incluir Signatário
                        </button>
                      </div>

                      <div className="space-y-2">
                        {draftSigners.map((sig) => (
                          <div
                            key={sig.id}
                            className="p-2.5 rounded-lg bg-white border border-slate-200 grid sm:grid-cols-12 gap-2 items-center"
                          >
                            <select
                              value={sig.role}
                              onChange={(e) =>
                                setDraftSigners((prev) =>
                                  prev.map((item) =>
                                    item.id === sig.id
                                      ? { ...item, role: e.target.value as any }
                                      : item
                                  )
                                )
                              }
                              className="sm:col-span-3 h-8 px-2 rounded border border-slate-300 bg-slate-50 text-[11px] font-semibold"
                            >
                              <option value="locatario">Locatário</option>
                              <option value="locador">Locador</option>
                              <option value="testemunha">Testemunha</option>
                              <option value="fiador">Fiador</option>
                            </select>
                            <input
                              value={sig.name}
                              onChange={(e) =>
                                setDraftSigners((prev) =>
                                  prev.map((item) =>
                                    item.id === sig.id
                                      ? { ...item, name: e.target.value }
                                      : item
                                  )
                                )
                              }
                              placeholder="Nome completo"
                              className="sm:col-span-3 h-8 px-2 rounded border border-slate-300 text-[11px]"
                            />
                            <input
                              value={sig.cpf}
                              onChange={(e) =>
                                setDraftSigners((prev) =>
                                  prev.map((item) =>
                                    item.id === sig.id
                                      ? { ...item, cpf: formatCpfOrCnpj(e.target.value) }
                                      : item
                                  )
                                )
                              }
                              placeholder="CPF/CNPJ"
                              className="sm:col-span-2 h-8 px-2 rounded border border-slate-300 font-mono text-[10.5px]"
                            />
                            <input
                              type="email"
                              value={sig.email}
                              onChange={(e) =>
                                setDraftSigners((prev) =>
                                  prev.map((item) =>
                                    item.id === sig.id
                                      ? { ...item, email: e.target.value }
                                      : item
                                  )
                                )
                              }
                              placeholder="E-mail"
                              className="sm:col-span-3 h-8 px-2 rounded border border-slate-300 text-[11px]"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDraftSigners((prev) =>
                                  prev.filter((item) => item.id !== sig.id)
                                )
                              }
                              className="sm:col-span-1 h-8 flex items-center justify-center rounded border border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer"
                              title="Excluir signatário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDispatchSignature}
                      disabled={creatingEnv}
                      className="w-full py-2.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {creatingEnv
                        ? "Enviando Convites por E-mail..."
                        : activeEnvelope
                          ? "Reemitir Envelope por E-mail"
                          : "Enviar para Assinatura por E-mail (R$ 0)"}
                    </button>
                  </div>

                  {/* Live Signature Links & Audit */}
                  {activeEnvelope && (
                    <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          <span>Coleta de Assinaturas</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => refreshEnvelope()}
                            className="px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" /> Atualizar
                          </button>
                          <button
                            type="button"
                            onClick={() => openPrintableSignedContractPdf(activeEnvelope)}
                            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-semibold text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Printer className="w-3 h-3" /> Certificado PDF
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {activeEnvelope.signers.map((s) => {
                          const url = s.sign_token ? getSignUrl(s.sign_token) : "";
                          return (
                            <div
                              key={s.id}
                              className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-bold text-slate-900">
                                  {s.name}{" "}
                                  <span className="font-normal text-slate-500">({s.role})</span>
                                </div>
                                <div className="text-[11px] text-slate-500">{s.email}</div>
                              </div>
                              {s.status === "signed" ? (
                                <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Assinado
                                </span>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1 rounded bg-white border border-slate-300 font-semibold text-slate-800"
                                  >
                                    Visualizar Link
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(url);
                                      setCopiedToken(s.sign_token || null);
                                      setTimeout(() => setCopiedToken(null), 1500);
                                    }}
                                    className="px-2.5 py-1 rounded bg-white border border-slate-300 font-semibold text-slate-800 cursor-pointer"
                                  >
                                    {copiedToken === s.sign_token ? "Copiado" : "Copiar"}
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Graduate to Active Portfolio (generates next 12 monthly installments) */}
                  <div className="pt-3 border-t border-slate-200 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Data de Início do Contrato
                        </label>
                        <input
                          type="date"
                          value={gradStartDate}
                          onChange={(e) => setGradStartDate(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">
                          Competências geradas
                        </label>
                        <input
                          readOnly
                          value="12 meses (alerta IPCA após 1 ano)"
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 font-semibold text-[11px]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-500">
                        Após 12 meses o sistema exibe alerta para reajuste pelo IPCA e novas 12 parcelas.
                      </span>
                      <button
                        type="button"
                        onClick={handleGraduateToActiveLease}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Ativar na Carteira →
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Manual Candidate Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#0F2744] text-white flex items-center justify-between">
              <strong className="text-sm">Novo Interessado na Esteira</strong>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateManualCard} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nome ou Razão Social *
                </label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    CPF ou CNPJ *
                  </label>
                  <input
                    required
                    value={newDoc}
                    onChange={(e) => setNewDoc(formatCpfOrCnpj(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input
                    value={newPhone}
                    onChange={(e) => setNewPhone(formatBrPhone(e.target.value))}
                    placeholder="(11) 99999-0000"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Renda Mensal (R$)
                  </label>
                  <input
                    type="number"
                    value={newIncome}
                    onChange={(e) => setNewIncome(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Imóvel Pretendido
                  </label>
                  <input
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Endereço / Unidade"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Aluguel (R$)
                  </label>
                  <input
                    type="number"
                    value={newRent}
                    onChange={(e) => setNewRent(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F2744] text-white font-bold cursor-pointer"
                >
                  Criar Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
