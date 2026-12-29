"use client";

import React, { useState } from "react";
import {
  AnticipationSimulationRequest,
  CreditAnalysisReport,
  FinancialLedgerEntry,
  LeaseContract,
  LongStaysWorkspaceState,
  OrganizationTenant,
  OwnerPayout,
  PropertyOwner,
  RentCharge,
  RentalProperty,
  SaasUsageInvoice,
  SidebarModuleId,
} from "@/lib/long-stays/types";
import { PartnerConnectionSummary } from "@/lib/long-stays/partners";
import {
  generateDimobDecContent,
  openPrintableIncomeStatement,
  triggerDimobFileDownload,
} from "@/lib/long-stays/dimob";
import { openPrintable13PageDossier } from "./CreditDossier13PagesModal";
import NativeSignatureModule from "./NativeSignatureModule";
import JlFormLeadsPanel from "./JlFormLeadsPanel";
import ComingSoonModule from "./ComingSoonModule";
import { formatCpfOrCnpj } from "@/lib/long-stays/br-format";
import { supabase } from "@/lib/supabase";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";

interface Props {
  activeModule: SidebarModuleId;
  activeOrg: OrganizationTenant;
  state: LongStaysWorkspaceState;
  partnersStatus: PartnerConnectionSummary | null;
  indices: { ipca12m: number; igpm12m: number; referenceMonth: string };
  onOpenReportModal: (report: CreditAnalysisReport) => void;
  onAddCreditReport: (report: CreditAnalysisReport) => void;
  onAddProperty: (prop: RentalProperty) => void;
  onUpdateLeaseSignature: (leaseId: string, token: string, url: string) => void;
  onTriggerProtestAction: (
    chargeId: string,
    actionType: "serasa" | "cartorio_cenprot",
    protocol: string
  ) => void;
  onAddAnticipation: (req: AnticipationSimulationRequest) => void;
  onUpdateOrgSettings: (updated: OrganizationTenant) => void;
  onAddOrganization: (newOrg: OrganizationTenant) => void;
  onResetDemoData: () => void;
}

const fmtBrl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function OperationsModulesView({
  activeModule,
  activeOrg,
  state,
  partnersStatus,
  indices,
  onOpenReportModal,
  onAddCreditReport,
  onAddProperty,
  onUpdateLeaseSignature,
  onTriggerProtestAction,
  onAddAnticipation,
  onUpdateOrgSettings,
  onAddOrganization,
  onResetDemoData,
}: Props) {
  // Filter by active tenant organization
  const orgOwners = state.owners.filter((o) => o.organizationId === activeOrg.id);
  const orgProperties = state.properties.filter((p) => p.organizationId === activeOrg.id);
  const orgLeases = state.leases.filter((l) => l.organizationId === activeOrg.id);
  const orgCharges = state.charges.filter((c) => c.organizationId === activeOrg.id);
  const orgPayouts = state.payouts.filter((p) => p.organizationId === activeOrg.id);
  const orgReports = state.creditReports.filter((r) => r.organizationId === activeOrg.id);
  const orgLedger = state.ledger.filter((l) => l.organizationId === activeOrg.id);
  const orgAnticipations = state.anticipations.filter((a) => a.organizationId === activeOrg.id);
  const orgInvoices = state.saasInvoices.filter((i) => i.organizationId === activeOrg.id);

  // State: Credit Analysis Form
  const [cpfInput, setCpfInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [incomeInput, setIncomeInput] = useState("10500");
  const [rentInput, setRentInput] = useState("2600");
  const [propLabelInput, setPropLabelInput] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // State: Captacao
  const [showPropForm, setShowPropForm] = useState(false);
  const [propTitle, setPropTitle] = useState("");
  const [propAddress, setPropAddress] = useState("");
  const [propNeighborhood, setPropNeighborhood] = useState("Vila Mariana");
  const [propRent, setPropRent] = useState("2800");
  const [propCondo, setPropCondo] = useState("450");
  const [propIptu, setPropIptu] = useState("120");
  const [propOwnerId, setPropOwnerId] = useState(orgOwners[0]?.id || "");
  const [importingPortal, setImportingPortal] = useState(false);

  // State: ZapSign Electronic Signature
  const [selectedLeaseForSign, setSelectedLeaseForSign] = useState(orgLeases[0]?.id || "");
  const [dispatchingSign, setDispatchingSign] = useState(false);
  const [generatedContractPreview, setGeneratedContractPreview] = useState<string | null>(null);

  // State: Protestos / Serasa
  const [protestingId, setProtestingId] = useState<string | null>(null);

  // State: Antecipacao Simulator
  const [antLeaseId, setAntLeaseId] = useState(orgLeases[0]?.id || "");
  const [antMonths, setAntMonths] = useState(6);

  // State: DIMOB
  const [dimobYear, setDimobYear] = useState(2026);

  // State: Configuracoes & Novo Tenant
  const [cfgFee, setCfgFee] = useState(String(activeOrg.defaultAdminFeePct));
  const [cfgFine, setCfgFine] = useState(String(activeOrg.lateFinePct));
  const [cfgInterest, setCfgInterest] = useState(String(activeOrg.monthlyInterestPct));
  const [cfgPixKey, setCfgPixKey] = useState(activeOrg.pixKey || activeOrg.cnpj);
  const [cfgSigManagerName, setCfgSigManagerName] = useState(
    activeOrg.signatureManagerName || activeOrg.name
  );
  const [cfgSigManagerDoc, setCfgSigManagerDoc] = useState(
    activeOrg.signatureManagerDoc || activeOrg.cnpj
  );
  const [cfgSigManagerEmail, setCfgSigManagerEmail] = useState(
    activeOrg.signatureManagerEmail || activeOrg.email
  );
  const [savedCfgToast, setSavedCfgToast] = useState(false);

  const [newTenantName, setNewTenantName] = useState("");
  const [newTenantLegal, setNewTenantLegal] = useState("");
  const [newTenantCnpj, setNewTenantCnpj] = useState("");
  const [newTenantCreci, setNewTenantCreci] = useState("");

  const formatCpfField = (val: string) => formatCpfOrCnpj(val);

  const handleRunCreditCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalysisError(null);
    const clean = cpfInput.replace(/\D/g, "");
    if (clean.length !== 11) {
      setAnalysisError("Digite os 11 números do CPF para consultar os bureaus.");
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch("/api/long-stays/credit-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cpf: clean,
          candidateName: nameInput.trim() || undefined,
          declaredIncome: Number(incomeInput) || 9500,
          targetRent: Number(rentInput) || 2500,
          propertyLabel: propLabelInput || undefined,
          organizationId: activeOrg.id,
          issuedBy: activeOrg.name,
          tier: "completo",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha na consulta.");
      onAddCreditReport(data.report);
      onOpenReportModal(data.report);
      setCpfInput("");
      setNameInput("");
    } catch (err: any) {
      setAnalysisError(err?.message || "Erro ao consultar bureaus.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleImportFromFinhouseListings = async () => {
    setImportingPortal(true);
    try {
      const { data } = await supabase
        .from("listings")
        .select("*")
        .eq("type", "aluguel")
        .limit(5);

      if (data && data.length > 0) {
        let added = 0;
        data.forEach((item: any) => {
          const exists = orgProperties.some((p) => p.title === item.title);
          if (!exists) {
            onAddProperty({
              id: `prop-imp-${item.id}`,
              organizationId: activeOrg.id,
              ownerId: orgOwners[0]?.id || null,
              ownerName: item.owner_name || orgOwners[0]?.name || null,
              title: item.title || "Imóvel Importado finHouse",
              propertyType: "Apartamento",
              address: item.address || `${item.neighborhood || "Centro"}`,
              neighborhood: item.neighborhood || "São Paulo",
              city: item.city || "São Paulo",
              state: "SP",
              cep: item.cep || "01000-000",
              areaM2: Number(item.area) || 50,
              bedrooms: Number(item.bedrooms) || 1,
              parkingSpots: Number(item.parking) || 1,
              targetRent: Number(item.price) || 2500,
              condominiumAmount: Number(item.condominium) || 0,
              iptuAmount: Number(item.iptu) || 0,
              occupancyStatus: "disponivel",
            });
            added++;
          }
        });
        alert(
          added > 0
            ? `${added} imóvel(is) de aluguel importado(s) da vitrine finHouse.`
            : "Os imóveis de aluguel do portal já estão sincronizados na carteira."
        );
      } else {
        alert("Nenhum novo anúncio de aluguel pendente de importação na tabela listings.");
      }
    } catch {
      alert("Não foi possível consultar anúncios externos neste momento.");
    } finally {
      setImportingPortal(false);
    }
  };

  // 1. ANALISE DE FICHA (CPF/CNPJ) - ESTEIRA 1: /jl-form -> Direct Data -> Contrato
  if (activeModule === "analise_ficha") {
    return (
      <div className="space-y-6">
        {/* Visual Pipeline Stepper */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="px-3 py-1.5 rounded-lg bg-[#0F2744] text-white">
            1. Ficha /jl-form &amp; Análise (Direct Data)
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600">
            2. Aprovação
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600">
            3. Contrato &amp; Assinatura Eletrônica
          </span>
          <span className="text-slate-400">→</span>
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            4. Contrato Ativo (IPCA + Cobrança WhatsApp)
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            1. Novos Interessados e Análise de Ficha
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Receba automaticamente as fichas enviadas pelo <code>/jl-form</code>, consulte o{" "}
            <strong>CPF ou CNPJ</strong> na <strong>Direct Data</strong> e aprove para gerar o
            contrato e enviar à assinatura eletrônica.
          </p>
        </div>

        {/* Query Form */}
        <form
          onSubmit={handleRunCreditCheck}
          className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Nova Consulta de Locatário ou Fiador
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Rodapé White-Label: <strong>Autor: {activeOrg.name}</strong>
            </span>
          </div>

          {analysisError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {analysisError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                CPF ou CNPJ *
              </label>
              <input
                type="text"
                value={cpfInput}
                onChange={(e) => setCpfInput(formatCpfField(e.target.value))}
                placeholder="000.000.000-00 ou CNPJ"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:border-[#0F2744]"
                required
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome Completo (conferência RFB)
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ex: José Luiz Vendruscolo Scapin"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2744]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Renda Mensal (R$)
              </label>
              <input
                type="number"
                value={incomeInput}
                onChange={(e) => setIncomeInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2744]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Aluguel Pretendido (R$)
              </label>
              <input
                type="number"
                value={rentInput}
                onChange={(e) => setRentInput(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0F2744]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <input
              type="text"
              value={propLabelInput}
              onChange={(e) => setPropLabelInput(e.target.value)}
              placeholder="Unidade / Imóvel pretendido (opcional, ex: Rua João Lopes 191, Apto 01)"
              className="flex-1 min-w-[220px] h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:bg-white focus:border-[#0F2744]"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="h-10 px-5 rounded-lg bg-[#0F2744] hover:bg-[#173861] text-white text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Consultando Direct Data...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Gerar Relatório Completo (13 págs)
                </>
              )}
            </button>
          </div>
        </form>

        {/* Real Incoming Tenant Applications from /jl-form */}
        <JlFormLeadsPanel
          onSelectLeadForAnalysis={(lead) => {
            setCpfInput(formatCpfField(lead.cpf));
            setNameInput(lead.name);
            setIncomeInput(String(Math.round(lead.income)));
            setPropLabelInput(lead.propertyLabel);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />

        {/* Saved Dossiers List */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Dossiês Emitidos ({orgReports.length})
            </h3>
            <span className="text-xs text-slate-500">
              Cache inteligente ativo para evitar tarifação duplicada de CPF
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {orgReports.map((rep) => (
              <div
                key={rep.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {rep.personalInfo.fullName}
                    </span>
                    <span className="text-xs font-mono text-slate-500">
                      CPF {rep.personalInfo.cpf}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                      Score {rep.financialRestrictions.score} ({rep.financialRestrictions.scoreBand})
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      {rep.judicialRecords.totalFound} processos CNJ ·{" "}
                      {rep.protests.totalCount} protestos
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {rep.propertyLabel || "Consulta avulsa"} · Renda:{" "}
                    <strong>{fmtBrl(rep.declaredIncome)}</strong> · Comprometimento:{" "}
                    <strong>{rep.financialProfile.rentCommitmentPct}%</strong> · Emitido em{" "}
                    {rep.issuedAt}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => onOpenReportModal(rep)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    Abrir Dossiê Web
                  </button>
                  <button
                    onClick={() => openPrintable13PageDossier(rep)}
                    className="px-3.5 py-2 rounded-lg bg-[#0F2744] hover:bg-[#16375f] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    PDF 13 Páginas
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. PROTESTOS E SERASA (ASAAS DUNNING + CENPROT)
  if (activeModule === "protestos") {
    const actionableCharges = orgCharges.filter(
      (c) => c.status === "atrasado" || c.serasaNegativated || c.notaryProtested
    );

    const runProtest = async (
      charge: RentCharge,
      actionType: "serasa" | "cartorio_cenprot"
    ) => {
      setProtestingId(`${charge.id}-${actionType}`);
      try {
        const res = await fetch("/api/long-stays/protests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            asaasPaymentId: charge.asaasPaymentId,
            actionType,
          }),
        });
        const data = await res.json();
        onTriggerProtestAction(charge.id, actionType, data.protocol || "PROT-OK");
      } finally {
        setProtestingId(null);
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Protestos Cartorários e Negativação Serasa
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Acionamento integrado via <strong>Asaas BaaS</strong> para títulos vencidos. Assim que o
            inquilino quita o boleto ou PIX, a baixa no Serasa é processada automaticamente.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          {actionableCharges.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Nenhuma cobrança em atraso elegível para negativação ou protesto no momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {actionableCharges.map((chg) => (
                <div
                  key={chg.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {chg.tenantName}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        CPF {chg.tenantCpf}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-xs font-bold">
                        Vencido há {chg.daysOverdue} dias ({chg.dueDate})
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {chg.propertyAddress} · Valor atualizado com multa 10% + juros:{" "}
                      <strong className="text-slate-900">{fmtBrl(chg.totalAmount)}</strong> · Título{" "}
                      <span className="font-mono">{chg.asaasPaymentId}</span>
                    </p>
                    {chg.protestProtocol && (
                      <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 inline-block px-2.5 py-1 rounded mt-1">
                        Protocolo registrado: {chg.protestProtocol}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      disabled={chg.serasaNegativated || protestingId !== null}
                      onClick={() => runProtest(chg, "serasa")}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        chg.serasaNegativated
                          ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
                          : "bg-amber-600 hover:bg-amber-700 text-white border-amber-600"
                      }`}
                    >
                      {chg.serasaNegativated
                        ? "Negativado no Serasa"
                        : protestingId === `${chg.id}-serasa`
                          ? "Enviando ao Serasa..."
                          : "Negativar no Serasa (Asaas)"}
                    </button>
                    <button
                      disabled={chg.notaryProtested || protestingId !== null}
                      onClick={() => runProtest(chg, "cartorio_cenprot")}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        chg.notaryProtested
                          ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
                          : "bg-red-600 hover:bg-red-700 text-white border-red-600"
                      }`}
                    >
                      {chg.notaryProtested
                        ? "Em Protesto CENPROT"
                        : protestingId === `${chg.id}-cartorio_cenprot`
                          ? "Protocolando..."
                          : "Protestar em Cartório (CENPROT)"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 3. ANTECIPACAO DE RECEBIVEIS DE ALUGUEL
  if (activeModule === "antecipacao") {
    const selectedLease =
      orgLeases.find((l) => l.id === antLeaseId) || orgLeases[0];
    const monthlyNet = selectedLease
      ? selectedLease.rentAmount * (1 - selectedLease.adminFeePct / 100)
      : 0;
    const grossTotal = monthlyNet * antMonths;
    const discountRate = 1.69;
    const totalDiscountFactor = 1 - (discountRate / 100) * (antMonths * 0.55);
    const netRelease = Math.max(0, Number((grossTotal * totalDiscountFactor).toFixed(2)));

    const handleRequestAnticipation = () => {
      if (!selectedLease) return;
      onAddAnticipation({
        id: `ant-${Date.now()}`,
        organizationId: activeOrg.id,
        leaseId: selectedLease.id,
        ownerName: selectedLease.ownerName || activeOrg.legalName,
        tenantName: selectedLease.tenantName,
        propertyAddress: selectedLease.propertyAddress,
        monthlyNetRent: monthlyNet,
        monthsAnticipated: antMonths,
        grossAnticipated: grossTotal,
        monthlyDiscountRatePct: discountRate,
        netReleasedAmount: netRelease,
        status: "em_analise",
        requestedAt: new Date().toLocaleDateString("pt-BR"),
      });
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Antecipação de Aluguéis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Antecipe de 2 a 12 meses do fluxo líquido de contratos vigentes com garantia ativa e
            liquidação direta na subconta do proprietário.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Simulador de Cessão / Antecipação
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Selecione o Contrato Vigente
                </label>
                <select
                  value={antLeaseId}
                  onChange={(e) => setAntLeaseId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {orgLeases.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.tenantName} · {l.propertyAddress} ({fmtBrl(l.rentAmount)}/mês)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Quantidade de meses a antecipar</span>
                  <span className="text-[#0F2744] font-bold">{antMonths} meses</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  value={antMonths}
                  onChange={(e) => setAntMonths(Number(e.target.value))}
                  className="w-full accent-[#0F2744]"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>2 meses</span>
                  <span>6 meses</span>
                  <span>12 meses</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#0F2744] text-white rounded-xl p-6 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
                Valor Líquido Liberado D+1
              </span>
              <div className="text-3xl font-black">{fmtBrl(netRelease)}</div>
              <div className="text-xs text-blue-100/90 space-y-1 pt-2 border-t border-white/15">
                <div className="flex justify-between">
                  <span>Fluxo nominal ({antMonths}x):</span>
                  <strong>{fmtBrl(grossTotal)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Taxa de desconto:</span>
                  <strong>{discountRate}% a.m.</strong>
                </div>
              </div>
            </div>
            <button
              onClick={handleRequestAnticipation}
              className="mt-6 w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Solicitar Antecipação
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
            Operações de Antecipação ({orgAnticipations.length})
          </div>
          <div className="divide-y divide-slate-100">
            {orgAnticipations.map((ant) => (
              <div
                key={ant.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {ant.ownerName} · {ant.monthsAnticipated} parcelas ({ant.tenantName})
                  </div>
                  <div className="text-slate-500">{ant.propertyAddress}</div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-bold text-slate-900">
                      Líquido: {fmtBrl(ant.netReleasedAmount)}
                    </div>
                    <div className="text-slate-500">Face: {fmtBrl(ant.grossAnticipated)}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 font-semibold border border-blue-200">
                    {ant.status === "em_analise" ? "Em análise mesa finHouse" : "Pré-aprovado"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. DIMOB E INFORMES DE RENDIMENTOS
  if (activeModule === "dimob") {
    const annualGross = orgLeases.reduce((acc, l) => acc + l.rentAmount * 12, 0);
    const annualCommission = orgLeases.reduce(
      (acc, l) => acc + ((l.rentAmount * l.adminFeePct) / 100) * 12,
      0
    );

    const handleDownloadDimob = () => {
      const content = generateDimobDecContent({
        year: dimobYear,
        org: activeOrg,
        leases: orgLeases,
        owners: orgOwners,
        charges: orgCharges,
      });
      triggerDimobFileDownload(
        content,
        `DIMOB_${dimobYear}_${activeOrg.slug.toUpperCase()}.DEC`
      );
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              DIMOB e Informes de Rendimentos
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Geração automática do arquivo oficial <code>.DEC</code> no layout da Receita Federal e
              Informes Anuais em PDF para proprietários e SPEs.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={dimobYear}
              onChange={(e) => setDimobYear(Number(e.target.value))}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-semibold"
            >
              <option value={2026}>Ano-Calendário 2026</option>
              <option value={2025}>Ano-Calendário 2025</option>
            </select>
            <button
              onClick={handleDownloadDimob}
              className="h-10 px-4 rounded-lg bg-[#0F2744] hover:bg-[#16375f] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Exportar Arquivo DIMOB (.DEC)
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs font-bold uppercase text-slate-500">
              Aluguéis Brutos Declarados ({dimobYear})
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {fmtBrl(annualGross)}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs font-bold uppercase text-slate-500">
              Receita de Administração ({activeOrg.name})
            </span>
            <div className="text-2xl font-black text-blue-700 mt-1">
              {fmtBrl(annualCommission)}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <span className="text-xs font-bold uppercase text-slate-500">
              Líquido Repassado aos Locadores
            </span>
            <div className="text-2xl font-black text-emerald-700 mt-1">
              {fmtBrl(annualGross - annualCommission)}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 text-sm font-bold text-slate-900">
            Informes Anuais por Proprietário / SPE
          </div>
          <div className="divide-y divide-slate-100">
            {orgOwners.map((owner) => (
              <div
                key={owner.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">{owner.name}</div>
                  <div className="text-xs text-slate-500">
                    {owner.personType} · {owner.document} · Taxa Adm. {owner.adminFeePct}%
                  </div>
                </div>
                <button
                  onClick={() =>
                    openPrintableIncomeStatement({
                      year: dimobYear,
                      org: activeOrg,
                      owner,
                      leases: orgLeases,
                      payouts: orgPayouts,
                    })
                  }
                  className="px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir Informe de Rendimentos (PDF)
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 5. CAPTACAO DE IMOVEIS
  if (activeModule === "captacao") {
    const handleCreateProperty = (e: React.FormEvent) => {
      e.preventDefault();
      const owner = orgOwners.find((o) => o.id === propOwnerId) || null;
      onAddProperty({
        id: `prop-${Date.now()}`,
        organizationId: activeOrg.id,
        ownerId: owner?.id || null,
        ownerName: owner?.name || null,
        title: propTitle,
        propertyType: "Apartamento",
        address: propAddress,
        neighborhood: propNeighborhood,
        city: "São Paulo",
        state: "SP",
        cep: "04101-000",
        areaM2: 52,
        bedrooms: 1,
        parkingSpots: 1,
        targetRent: Number(propRent) || 2500,
        condominiumAmount: Number(propCondo) || 0,
        iptuAmount: Number(propIptu) || 0,
        occupancyStatus: "disponivel",
      });
      setPropTitle("");
      setPropAddress("");
      setShowPropForm(false);
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Captação e Carteira de Imóveis Long Stay
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Unidades sob administração da {activeOrg.name} disponíveis ou já locadas.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleImportFromFinhouseListings}
              disabled={importingPortal}
              className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${importingPortal ? "animate-spin" : ""}`} />
              Importar Aluguéis do Portal finHouse
            </button>
            <button
              onClick={() => setShowPropForm(!showPropForm)}
              className="h-10 px-4 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Captar Imóvel
            </button>
          </div>
        </div>

        {showPropForm && (
          <form
            onSubmit={handleCreateProperty}
            className="bg-white rounded-xl border border-slate-200 p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Identificação da Unidade *
              </label>
              <input
                required
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                placeholder="Ex: Studio Vila Mariana - Apto 12"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Endereço Completo *
              </label>
              <input
                required
                value={propAddress}
                onChange={(e) => setPropAddress(e.target.value)}
                placeholder="Rua, Número e Complemento"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Proprietário / SPE
              </label>
              <select
                value={propOwnerId}
                onChange={(e) => setPropOwnerId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {orgOwners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Aluguel Pretendido (R$)
              </label>
              <input
                type="number"
                value={propRent}
                onChange={(e) => setPropRent(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Condomínio (R$)
              </label>
              <input
                type="number"
                value={propCondo}
                onChange={(e) => setPropCondo(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-[#0F2744] text-white text-sm font-semibold cursor-pointer"
              >
                Salvar Imóvel Captado
              </button>
            </div>
          </form>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgProperties.map((prop) => (
            <div
              key={prop.id}
              className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {prop.propertyType} · {prop.areaM2}m²
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      prop.occupancyStatus === "locado"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-blue-50 text-blue-700 border border-blue-200"
                    }`}
                  >
                    {prop.occupancyStatus === "locado" ? "Locado" : "Disponível"}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">{prop.title}</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {prop.address} · {prop.neighborhood}, {prop.city}/{prop.state}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Proprietário: <strong className="text-slate-700">{prop.ownerName || "Pendente"}</strong>
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Cond. {fmtBrl(prop.condominiumAmount)} · IPTU {fmtBrl(prop.iptuAmount)}
                </span>
                <strong className="text-sm font-extrabold text-slate-900">
                  {fmtBrl(prop.targetRent)}
                </strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 6. ASSINATURA ELETRONICA PROPRIA FINHOUSE (R$ 0/mes)
  if (activeModule === "assinatura") {
    return (
      <NativeSignatureModule
        activeOrg={activeOrg}
        leases={orgLeases}
        owners={orgOwners}
        onUpdateLeaseSignature={onUpdateLeaseSignature}
      />
    );
  }

  // 7. SEGUROS E GARANTIAS
  if (activeModule === "seguros") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Seguros e Garantias Locatícias
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitoramento de garantias principais (Art. 37 Lei 8.245/91) e vigência das apólices de
            Seguro Incêndio obrigatório.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Contrato / Locatário</th>
                  <th className="px-5 py-3.5">Modalidade de Garantia</th>
                  <th className="px-5 py-3.5">Detalhes / Custódia</th>
                  <th className="px-5 py-3.5">Seguro Incêndio</th>
                  <th className="px-5 py-3.5">Vencimento Apólice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgLeases.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{l.tenantName}</div>
                      <div className="text-slate-500">{l.propertyAddress}</div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800">{l.guaranteeType}</td>
                    <td className="px-5 py-4 text-slate-600">{l.guaranteeProvider}</td>
                    <td className="px-5 py-4 font-mono text-slate-800">{l.fireInsurancePolicy}</td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          l.fireInsuranceStatus === "vigente"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {l.fireInsuranceExpiresAt} (
                        {l.fireInsuranceStatus === "vigente" ? "Vigente" : "Renovar em 30d"})
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 8. TRANSACOES FINANCEIRAS (EXTRATO CONCILIADO)
  if (activeModule === "transacoes") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Transações Financeiras Conciliadas
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Livro-razão alimentado pelos webhooks de liquidação PIX/Boleto e split de subcontas do
            Asaas.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Data / Hora</th>
                  <th className="px-5 py-3.5">Histórico</th>
                  <th className="px-5 py-3.5">Contraparte</th>
                  <th className="px-5 py-3.5">Ref. Asaas</th>
                  <th className="px-5 py-3.5 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgLedger.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-slate-600">{entry.date}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {entry.description}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{entry.counterparty}</td>
                    <td className="px-5 py-3.5 font-mono text-slate-500">{entry.asaasRef}</td>
                    <td
                      className={`px-5 py-3.5 text-right font-bold ${
                        entry.direction === "credit" ? "text-emerald-700" : "text-slate-800"
                      }`}
                    >
                      {entry.direction === "credit" ? "+" : "-"} {fmtBrl(entry.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 9. FATURAS SAAS & CONSUMO DE BUREAUS
  if (activeModule === "faturas") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Faturas e Consumo da Plataforma
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Medição por tenant ({activeOrg.name}) de contratos ativos e consultas na{" "}
            <strong>Direct Data</strong>.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="divide-y divide-slate-100">
            {orgInvoices.map((inv) => (
              <div
                key={inv.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-slate-900">
                    Competência {inv.competence} · Vencimento {inv.dueDate}
                  </div>
                  <div className="text-slate-600">
                    {inv.activeLeasesCount} contratos ativos · {inv.creditAnalysesCount} consultas
                    de CPF · {inv.zapsignContractsCount} envelopes ZapSign · {inv.asaasSplitsCount}{" "}
                    splits liquidados
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-slate-900">
                      {fmtBrl(inv.totalAmount)}
                    </div>
                    <div className="text-slate-500">
                      Mensalidade SaaS: {fmtBrl(inv.platformFeeAmount)} (Parceiro Fundador)
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {inv.status === "isento_parceiro_jl"
                      ? "Parceiro Fundador JL"
                      : "Quitada"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 10. CONFIGURACOES, PARCEIROS DE API E MULTI-TENANCY
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Configurações, Parceiros de API e Multi-Tenancy
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Parâmetros operacionais da <strong>{activeOrg.name}</strong> e preparação para expansão
          futura a novas imobiliárias clientes.
        </p>
      </div>

      {/* API Partners Live Connection Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Integrações Oficiais do Ecossistema finHouse Long Stays
          </h2>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
            IPCA 12m (BCB): {indices.ipca12m}% · IGP-M 12m: {indices.igpm12m}%
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-3 text-xs">
          {[
            {
              title: "Direct Data (Cadastro, Protestos e Processos)",
              desc:
                partnersStatus?.directData.label ||
                "Cadastro PF Plus, Protestos IEPTB/CENPROT, Processos Judiciais e QSA (pré-pago)",
              envVars: "DIRECT_DATA_TOKEN",
              live: partnersStatus?.directData.configured,
            },
            {
              title: "Asaas BaaS (Boleto/PIX, Split D+1 & Serasa)",
              desc:
                partnersStatus?.asaas.label ||
                "Subcontas de proprietários, Split automático da taxa adm e Negativação Serasa",
              envVars: "ASAAS_API_KEY, ASAAS_WEBHOOK_TOKEN, ASAAS_ENV",
              live: partnersStatus?.asaas.configured,
            },
            {
              title: "Banco Central SGS (IPCA / IGP-M)",
              desc:
                partnersStatus?.bcbSgs.label ||
                "Séries oficiais 433 (IPCA) e 189 (IGP-M) acumuladas em 12 meses",
              envVars: "Sem chave necessária (API pública BCB)",
              live: true,
            },
            {
              title: "Assinatura de Contratos (Gov.br grátis / ZapSign opcional)",
              desc:
                partnersStatus?.contractSignature.label ||
                "Minuta Lei 8.245/91 pronta para assinatura via Gov.br (grátis) ou ZapSign opcional",
              envVars: "Opcional: ZAPSIGN_API_TOKEN",
              live: partnersStatus?.contractSignature.configured,
            },
          ].map((partner) => (
            <div
              key={partner.title}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-slate-900 text-sm">{partner.title}</strong>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                    partner.live
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-blue-100 text-blue-800"
                  }`}
                >
                  {partner.live ? "Produção Conectada" : "Pronto (Homologação)"}
                </span>
              </div>
              <p className="text-slate-600">{partner.desc}</p>
              <p className="text-[11px] font-mono text-slate-500">Env: {partner.envVars}</p>
            </div>
          ))}
        </div>

        {/* Notice about /jl-form connected */}
        <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-950 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <strong>Formulário /jl-form conectado ao painel:</strong> As fichas salvas na tabela{" "}
            <code>leads_jl</code> e os anexos do bucket <code>documentos_leads</code> já aparecem
            diretamente em <strong>Análise de ficha (CPF)</strong> para consulta em 1 clique via
            Direct Data.
          </div>
        </div>
      </div>

      {/* Organization Financial Rules */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Regras Padrão da Imobiliária ({activeOrg.name})
          </h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Taxa Adm. Padrão (%)
              </label>
              <input
                type="number"
                value={cfgFee}
                onChange={(e) => setCfgFee(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Multa Atraso (%)
              </label>
              <input
                type="number"
                value={cfgFine}
                onChange={(e) => setCfgFine(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Juros Mora (% a.m.)
              </label>
              <input
                type="number"
                value={cfgInterest}
                onChange={(e) => setCfgInterest(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Chave PIX Padrão para Recebimento dos Aluguéis
            </label>
            <input
              type="text"
              value={cfgPixKey}
              onChange={(e) => setCfgPixKey(e.target.value)}
              placeholder="CNPJ, CPF, e-mail, celular ou chave aleatória"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Testemunha Padrão para Assinatura Eletrônica
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Nome da Testemunha
                </label>
                <input
                  type="text"
                  value={cfgSigManagerName}
                  onChange={(e) => setCfgSigManagerName(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  CPF / CNPJ
                </label>
                <input
                  type="text"
                  value={cfgSigManagerDoc}
                  onChange={(e) => setCfgSigManagerDoc(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  E-mail de Assinatura
                </label>
                <input
                  type="email"
                  value={cfgSigManagerEmail}
                  onChange={(e) => setCfgSigManagerEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onResetDemoData}
              className="text-xs text-slate-500 hover:text-red-600 underline cursor-pointer"
            >
              Restaurar base demonstrativa inicial
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateOrgSettings({
                  ...activeOrg,
                  defaultAdminFeePct: Number(cfgFee) || 10,
                  lateFinePct: Number(cfgFine) || 10,
                  monthlyInterestPct: Number(cfgInterest) || 1,
                  pixKey: cfgPixKey.trim() || activeOrg.cnpj,
                  signatureManagerName: cfgSigManagerName.trim() || activeOrg.name,
                  signatureManagerDoc: cfgSigManagerDoc.trim() || activeOrg.cnpj,
                  signatureManagerEmail: cfgSigManagerEmail.trim() || activeOrg.email,
                });
                setSavedCfgToast(true);
                setTimeout(() => setSavedCfgToast(false), 2500);
              }}
              className="px-4 py-2 rounded-lg bg-[#0F2744] text-white text-xs font-semibold cursor-pointer"
            >
              {savedCfgToast ? "Parâmetros Salvos!" : "Salvar Configurações"}
            </button>
          </div>
        </div>

        {/* Multi-Tenant SaaS Expansion Onboarding */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTenantName.trim()) return;
            const slug = newTenantName
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .replace(/[^a-z0-9]+/g, "-");
            onAddOrganization({
              id: `org-${Date.now()}`,
              slug,
              name: newTenantName.trim(),
              legalName: newTenantLegal.trim() || newTenantName.trim(),
              cnpj: newTenantCnpj.trim() || "00.000.000/0001-00",
              creci: newTenantCreci.trim() || "CRECI-SP",
              email: `contato@${slug}.com.br`,
              phone: "(11) 99999-0000",
              defaultAdminFeePct: 10,
              lateFinePct: 10,
              monthlyInterestPct: 1,
              asaasWalletId: `wal_${slug}_01`,
              planTier: "saas_growth",
              activeContractsLimit: 150,
            });
            setNewTenantName("");
            setNewTenantLegal("");
            setNewTenantCnpj("");
            setNewTenantCreci("");
          }}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-3.5"
        >
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
            Expansão Multi-Tenant: Cadastrar Nova Imobiliária Cliente
          </h3>
          <p className="text-xs text-slate-500">
            Cada imobiliária possui carteira isolada por <code>organization_id</code>, subconta
            própria de split e rodapé white-label nos relatórios de 13 páginas.
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="Nome Fantasia (ex: Vila Nova Imóveis)"
              value={newTenantName}
              onChange={(e) => setNewTenantName(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 text-xs"
            />
            <input
              placeholder="Razão Social / SPE"
              value={newTenantLegal}
              onChange={(e) => setNewTenantLegal(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 text-xs"
            />
            <input
              placeholder="CNPJ"
              value={newTenantCnpj}
              onChange={(e) => setNewTenantCnpj(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 text-xs"
            />
            <input
              placeholder="CRECI Jurídico"
              value={newTenantCreci}
              onChange={(e) => setNewTenantCreci(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full h-10 rounded-lg border border-[#0F2744] text-[#0F2744] hover:bg-slate-50 text-xs font-bold cursor-pointer"
          >
            + Criar Workspace Isolado Multi-Tenant
          </button>
        </form>
      </div>
    </div>
  );
}
