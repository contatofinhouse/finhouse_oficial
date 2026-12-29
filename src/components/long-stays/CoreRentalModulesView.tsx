"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  ApprovalItem,
  CreditAnalysisReport,
  LeaseContract,
  LeaseFilterTab,
  LongStaysWorkspaceState,
  OrganizationTenant,
  OwnerPayout,
  PropertyOwner,
  RentCharge,
  SidebarModuleId,
} from "@/lib/long-stays/types";
import {
  formatBrPhone,
  formatCpfOrCnpj,
} from "@/lib/long-stays/br-format";
import {
  ArrowUpDown,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Plus,
  QrCode,
  Search,
  X,
} from "lucide-react";

interface Props {
  activeModule: Extract<
    SidebarModuleId,
    "locacoes" | "cobrancas" | "repasses" | "proprietarios" | "aprovacoes"
  >;
  activeOrg: OrganizationTenant;
  state: LongStaysWorkspaceState;
  indices: { ipca12m: number; igpm12m: number; referenceMonth: string };
  onNavigateModule: (mod: SidebarModuleId) => void;
  onOpenCreditReportByCpf: (cpf: string, tenantName: string, rent: number) => void;
  onOpenLeaseDocuments: (lease: LeaseContract) => void;
  onCreateLease: (lease: LeaseContract, initialCharge: RentCharge) => void;
  onApproveLeaseBilling: (leaseId: string) => void;
  onAssignOwnerToLease: (leaseId: string, ownerId: string) => void;
  onArchiveLease: (leaseId: string) => void;
  onCreateAsaasCharge: (charge: RentCharge) => void;
  onMarkChargePaid: (chargeId: string) => void;
  onCreateOwner: (owner: PropertyOwner) => void;
  onUpdateOwner: (owner: PropertyOwner) => void;
  onExecuteApprovalItem: (item: ApprovalItem) => void;
}

const fmtBrl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function CoreRentalModulesView({
  activeModule,
  activeOrg,
  state,
  indices,
  onNavigateModule,
  onOpenCreditReportByCpf,
  onOpenLeaseDocuments,
  onCreateLease,
  onApproveLeaseBilling,
  onAssignOwnerToLease,
  onArchiveLease,
  onCreateAsaasCharge,
  onMarkChargePaid,
  onCreateOwner,
  onUpdateOwner,
  onExecuteApprovalItem,
}: Props) {
  const orgOwners = state.owners.filter((o) => o.organizationId === activeOrg.id);
  const orgProperties = state.properties.filter((p) => p.organizationId === activeOrg.id);
  const orgLeases = state.leases.filter((l) => l.organizationId === activeOrg.id);
  const orgCharges = state.charges.filter((c) => c.organizationId === activeOrg.id);
  const orgPayouts = state.payouts.filter((p) => p.organizationId === activeOrg.id);
  const orgApprovals = state.approvals.filter((a) => a.organizationId === activeOrg.id);

  // Locacoes UI state
  const [activeTab, setActiveTab] = useState<LeaseFilterTab>("todos");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchScope, setSearchScope] = useState<"locatarios" | "imoveis" | "proprietarios">(
    "locatarios"
  );
  const [billingFilter, setBillingFilter] = useState<string>("all");
  const [sortAsc, setSortAsc] = useState(false);
  const [openMenuLeaseId, setOpenMenuLeaseId] = useState<string | null>(null);
  const [showNewLeaseModal, setShowNewLeaseModal] = useState(false);

  // New Lease Modal state
  const [nlTenantName, setNlTenantName] = useState("");
  const [nlTenantCpf, setNlTenantCpf] = useState("");
  const [nlTenantEmail, setNlTenantEmail] = useState("");
  const [nlTenantPhone, setNlTenantPhone] = useState("");
  const [nlPropertyAddress, setNlPropertyAddress] = useState("");
  const [nlOwnerId, setNlOwnerId] = useState(orgOwners[0]?.id || "");
  const [nlRent, setNlRent] = useState("2400");
  const [nlCondo, setNlCondo] = useState("420");
  const [nlIptu, setNlIptu] = useState("110");
  const [nlDueDay, setNlDueDay] = useState("10");
  const [nlIndex, setNlIndex] = useState<"IPCA" | "IGP-M">("IPCA");
  const [nlGuarantee, setNlGuarantee] =
    useState<LeaseContract["guaranteeType"]>("Seguro Fiança");

  // Cobrancas Modal state
  const [selectedChargeForPix, setSelectedChargeForPix] = useState<RentCharge | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [emittingLeaseId, setEmittingLeaseId] = useState(orgLeases[0]?.id || "");
  const [emittingAsaas, setEmittingAsaas] = useState(false);

  // New / Edit Owner Modal state
  const [showOwnerForm, setShowOwnerForm] = useState(false);
  const [editingOwnerId, setEditingOwnerId] = useState<string | null>(null);
  const [owName, setOwName] = useState("");
  const [owType, setOwType] = useState<"PF" | "PJ">("PJ");
  const [owDoc, setOwDoc] = useState("");
  const [owEmail, setOwEmail] = useState("");
  const [owPhone, setOwPhone] = useState("");
  const [owPix, setOwPix] = useState("");
  const [owBank, setOwBank] = useState("");
  const [owWallet, setOwWallet] = useState("");
  const [owFee, setOwFee] = useState(String(activeOrg.defaultAdminFeePct));

  // KPI calculations
  const activeLeases = orgLeases.filter((l) => !l.archived);
  const paidThisMonth = orgCharges
    .filter((c) => c.status === "pago")
    .reduce((acc, c) => acc + c.totalAmount, 0);
  const payoutsTotal = orgPayouts
    .filter((p) => p.status === "concluido_split")
    .reduce((acc, p) => acc + p.netAmount, 0);
  const overdueLeasesCount = activeLeases.filter(
    (l) => l.billingStatus === "atrasado"
  ).length;
  const delinquencyPct =
    activeLeases.length > 0
      ? ((overdueLeasesCount / activeLeases.length) * 100).toFixed(1)
      : "0.0";

  // 1. LOCACOES (MAIN VIEW - PARIDADE ALUDE + HERO FINHOUSE LONG STAYS MANAGER)
  if (activeModule === "locacoes") {
    const counts = {
      todos: activeLeases.length,
      em_dia: activeLeases.filter(
        (l) =>
          l.billingStatus === "em_dia" ||
          l.billingStatus === "pago_pix" ||
          l.billingStatus === "pago_boleto"
      ).length,
      atrasados: activeLeases.filter((l) => l.billingStatus === "atrasado").length,
      aprovacao_pendente: activeLeases.filter(
        (l) => l.billingStatus === "aprovacao_pendente"
      ).length,
      lembretes: activeLeases.filter(
        (l) =>
          l.readjustmentStatus !== "em_dia" ||
          l.fireInsuranceStatus === "renovacao_30d"
      ).length,
      sem_proprietarios: activeLeases.filter((l) => !l.ownerId).length,
      arquivados: orgLeases.filter((l) => l.archived).length,
    };

    const filteredLeases = orgLeases
      .filter((l) => {
        if (activeTab === "arquivados") return l.archived;
        if (l.archived) return false;
        if (activeTab === "em_dia")
          return (
            l.billingStatus === "em_dia" ||
            l.billingStatus === "pago_pix" ||
            l.billingStatus === "pago_boleto"
          );
        if (activeTab === "atrasados") return l.billingStatus === "atrasado";
        if (activeTab === "aprovacao_pendente")
          return l.billingStatus === "aprovacao_pendente";
        if (activeTab === "lembretes")
          return (
            l.readjustmentStatus !== "em_dia" ||
            l.fireInsuranceStatus === "renovacao_30d"
          );
        if (activeTab === "sem_proprietarios") return !l.ownerId;
        return true;
      })
      .filter((l) => {
        if (billingFilter !== "all" && l.billingStatus !== billingFilter) return false;
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        if (searchScope === "imoveis")
          return l.propertyAddress.toLowerCase().includes(q);
        if (searchScope === "proprietarios")
          return (l.ownerName || "").toLowerCase().includes(q);
        return (
          l.tenantName.toLowerCase().includes(q) ||
          l.tenantCpf.includes(q) ||
          l.propertyAddress.toLowerCase().includes(q) ||
          (l.ownerName || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortAsc
          ? a.rentAmount - b.rentAmount
          : b.rentAmount - a.rentAmount
      );

    const exportCsvReport = () => {
      const header = "Proprietario;Locatario;CPF;Imovel;Status;Vencimento;Aluguel\n";
      const rows = filteredLeases
        .map(
          (l) =>
            `"${l.ownerName || "Sem proprietário"}";"${l.tenantName}";"${l.tenantCpf}";"${
              l.propertyAddress
            }";"${l.billingStatus}";"Dia ${l.dueDay}";"${l.rentAmount}"`
        )
        .join("\n");
      const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `relatorio_locacoes_${activeOrg.slug}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleSubmitNewLease = (e: React.FormEvent) => {
      e.preventDefault();
      const owner = orgOwners.find((o) => o.id === nlOwnerId) || null;
      const rentNum = Number(nlRent) || 2000;
      const condoNum = Number(nlCondo) || 0;
      const iptuNum = Number(nlIptu) || 0;
      const adminPct = owner?.adminFeePct || activeOrg.defaultAdminFeePct;
      const leaseId = `lease-${Date.now()}`;

      const newLease: LeaseContract = {
        id: leaseId,
        organizationId: activeOrg.id,
        propertyId: `prop-${Date.now()}`,
        ownerId: owner?.id || null,
        ownerName: owner?.name || null,
        tenantName: nlTenantName.trim(),
        tenantCpf: nlTenantCpf.trim() || "000.000.000-00",
        tenantEmail: nlTenantEmail.trim() || "locatario@email.com",
        tenantPhone: nlTenantPhone.trim() || "(11) 99999-0000",
        propertyAddress: nlPropertyAddress.trim(),
        neighborhood: "São Paulo",
        city: "São Paulo",
        state: "SP",
        rentAmount: rentNum,
        condominiumAmount: condoNum,
        iptuAmount: iptuNum,
        fireInsuranceAmount: 35,
        adminFeePct: adminPct,
        dueDay: Number(nlDueDay) || 10,
        readjustmentIndex: nlIndex,
        startDate: "2027-01-10",
        endDate: "2029-07-10",
        monthsRemaining: 30,
        nextReadjustmentDate: "2028-01-10",
        readjustmentStatus: "em_dia",
        billingStatus: "aprovacao_pendente",
        guaranteeType: nlGuarantee,
        guaranteeProvider: `${nlGuarantee} vinculada ao contrato`,
        fireInsurancePolicy: `PORTO-INC-${Math.floor(100000 + Math.random() * 900000)}`,
        fireInsuranceExpiresAt: "2028-01-10",
        fireInsuranceStatus: "vigente",
        signatureStatus: "minuta_pronta",
        archived: false,
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      const total = rentNum + condoNum + iptuNum;
      const adminFee = Number(((rentNum * adminPct) / 100).toFixed(2));
      const newCharge: RentCharge = {
        id: `chg-${Date.now()}`,
        organizationId: activeOrg.id,
        leaseId,
        tenantName: newLease.tenantName,
        tenantCpf: newLease.tenantCpf,
        ownerName: owner?.name || activeOrg.legalName,
        propertyAddress: newLease.propertyAddress,
        competence: "01/2027",
        dueDate: `${String(newLease.dueDay).padStart(2, "0")}/01/2027`,
        rentAmount: rentNum,
        condominiumAmount: condoNum,
        iptuAmount: iptuNum,
        extraAmount: 0,
        discountAmount: 0,
        fineInterestAmount: 0,
        totalAmount: total,
        adminFeeAmount: adminFee,
        netOwnerAmount: total - adminFee,
        status: "aprovacao_pendente",
        paymentChannel: "Aguardando",
        asaasPaymentId: `pay_asaas_${Math.floor(10000000 + Math.random() * 89999999)}`,
        invoiceUrl: "https://sandbox.asaas.com",
        pixCopyPaste:
          "00020126580014br.gov.bcb.pix0136489123400001825204000053039865802BR5921JL GESTAO IMOBILIARIA6009SAO PAULO62070503***6304B10E",
        daysOverdue: 0,
        serasaNegativated: false,
        notaryProtested: false,
      };

      onCreateLease(newLease, newCharge);
      setShowNewLeaseModal(false);
      setNlTenantName("");
      setNlTenantCpf("");
      setNlPropertyAddress("");
    };

    return (
      <div className="space-y-6">
        {/* Architectural App Visual Hero Banner */}
        <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-xs min-h-[178px] flex items-center">
          <Image
            src="/long-stays-hero.jpg"
            alt="finHouse Long Stays Manager"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F2744]/95 via-[#0F2744]/80 to-[#0F2744]/20" />
          <div className="relative z-10 p-6 sm:p-7 w-full flex flex-col md:flex-row md:items-center justify-between gap-4 text-white">
            <div className="max-w-xl space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-200">
                <span>finHouse Long Stays Manager</span>
                <span>·</span>
                <span>{activeOrg.name}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Contratos ativos
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                Esteira 2: gestão de contratos vigentes com reajuste anual sempre pelo IPCA, pasta
                digital de aditivos/vistorias e cobranças Boleto/PIX via Asaas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={() => onNavigateModule("analise_ficha")}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-xs border border-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Consultar CPF (13 págs)
              </button>
              <button
                onClick={() => setShowNewLeaseModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Nova locação
              </button>
            </div>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Contratos Ativos
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {counts.todos}
            </div>
            <span className="text-xs text-slate-500 mt-0.5 block">
              {counts.em_dia} em dia · {counts.aprovacao_pendente} pendente(s)
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Recebido no Mês
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {fmtBrl(paidThisMonth)}
            </div>
            <span className="text-xs text-emerald-700 font-medium mt-0.5 block">
              PIX e Boleto conciliados via Asaas
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Repasses Automáticos
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {fmtBrl(payoutsTotal)}
            </div>
            <span className="text-xs text-slate-500 mt-0.5 block">
              Split D+1 direto nas subcontas SPE
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Inadimplência / Índices BCB
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {delinquencyPct}%
            </div>
            <span className="text-xs text-slate-500 mt-0.5 block">
              IPCA 12m: {indices.ipca12m}% · IGP-M: {indices.igpm12m}%
            </span>
          </div>
        </div>

        {/* Alude-style Filter Tabs + Search + Table Container */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {/* 7 Filter Tabs */}
          <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-6 overflow-x-auto text-xs font-semibold">
            {(
              [
                { id: "todos", label: "Todos", count: counts.todos },
                { id: "em_dia", label: "Em dia", count: counts.em_dia },
                { id: "atrasados", label: "Atrasados", count: counts.atrasados },
                {
                  id: "aprovacao_pendente",
                  label: "Aprovação pendente",
                  count: counts.aprovacao_pendente,
                  alert: counts.aprovacao_pendente > 0,
                },
                { id: "lembretes", label: "Lembretes", count: counts.lembretes },
                {
                  id: "sem_proprietarios",
                  label: "Sem proprietários",
                  count: counts.sem_proprietarios,
                },
                { id: "arquivados", label: "Arquivados", count: counts.arquivados },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 whitespace-nowrap border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? "border-[#2563EB] text-[#2563EB]"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>{tab.label}</span>
                  {"alert" in tab && tab.alert ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-bold">
                      {tab.count}
                    </span>
                  ) : (
                    <span className="text-slate-400 font-normal">({tab.count})</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search & Filter Toolbar */}
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2.5">
            <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden flex-1 min-w-[260px] bg-white">
              <select
                value={searchScope}
                onChange={(e) => setSearchScope(e.target.value as any)}
                className="h-9 px-3 bg-slate-50 border-r border-slate-200 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="locatarios">Locatários</option>
                <option value="imoveis">Endereços</option>
                <option value="proprietarios">Proprietários / SPE</option>
              </select>
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por locatário, CPF, endereço ou SPE..."
                  className="w-full h-9 pl-8 pr-3 text-xs text-slate-800 outline-none"
                />
              </div>
            </div>

            <select
              value={billingFilter}
              onChange={(e) => setBillingFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
            >
              <option value="all">Situação da cobrança: Todas</option>
              <option value="aprovacao_pendente">Aprovação Pendente</option>
              <option value="pago_pix">Pago via PIX</option>
              <option value="em_dia">Em aberto (em dia)</option>
              <option value="atrasado">Atrasado</option>
            </select>

            <button
              onClick={() => setSortAsc(!sortAsc)}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Ordenar
            </button>

            <button
              onClick={exportCsvReport}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Gerar Relatório
            </button>
          </div>

          {/* 4-Column Alude-Parity Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Imóvel</th>
                  <th className="px-5 py-3.5">Situação da Cobrança</th>
                  <th className="px-5 py-3.5">Notas do Contrato</th>
                  <th className="px-5 py-3.5 text-right">Última Cobrança</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLeases.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-slate-500">
                      Nenhuma locação encontrada para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  filteredLeases.map((lease) => {
                    return (
                      <tr
                        key={lease.id}
                        className="hover:bg-slate-50/80 transition-colors group"
                      >
                        {/* Col 1: IMOVEL (Proprietario / Locatario / Endereco) */}
                        <td className="px-5 py-4 space-y-1">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              {lease.ownerName || (
                                <span className="text-amber-700">
                                  Sem proprietário vinculado
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="text-slate-900 font-semibold">
                            {lease.tenantName}{" "}
                            <span className="text-slate-400 font-mono font-normal text-[11px]">
                              ({lease.tenantCpf})
                            </span>
                          </div>
                          <div className="text-slate-500">{lease.propertyAddress}</div>
                        </td>

                        {/* Col 2: SITUACAO DA COBRANCA */}
                        <td className="px-5 py-4 space-y-1">
                          {lease.billingStatus === "aprovacao_pendente" && (
                            <div className="flex items-center gap-1.5 font-semibold text-amber-700">
                              <span className="w-2 h-2 rounded-full bg-red-500" />
                              Aprovação Pendente
                            </div>
                          )}
                          {lease.billingStatus === "pago_pix" && (
                            <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Pago via PIX · Split concluído
                            </div>
                          )}
                          {lease.billingStatus === "pago_boleto" && (
                            <div className="flex items-center gap-1.5 font-semibold text-emerald-700">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Pago via Boleto
                            </div>
                          )}
                          {lease.billingStatus === "em_dia" && (
                            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Em aberto (a vencer)
                            </div>
                          )}
                          {lease.billingStatus === "atrasado" && (
                            <div className="flex items-center gap-1.5 font-semibold text-red-600">
                              <span className="w-2 h-2 rounded-full bg-red-600" />
                              Atrasado há {lease.daysOverdue || 5} dias · Régua ativa
                            </div>
                          )}
                          <div className="text-slate-500 flex items-center gap-2 text-[11px]">
                            <Calendar className="w-3 h-3" />
                            <span>Venc. dia {lease.dueDay}</span>
                            <span>·</span>
                            <span>Taxa Adm {lease.adminFeePct}%</span>
                          </div>
                        </td>

                        {/* Col 3: NOTAS DO CONTRATO */}
                        <td className="px-5 py-4 space-y-1">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                lease.readjustmentStatus === "em_dia"
                                  ? "bg-emerald-500"
                                  : "bg-amber-500"
                              }`}
                            />
                            {lease.readjustmentStatus === "em_dia"
                              ? `Reajuste em dia (${lease.readjustmentIndex})`
                              : `Reajuste ${lease.readjustmentIndex} em 30 dias`}
                          </div>
                          <div className="text-slate-500 text-[11px]">
                            O contrato vence em {lease.monthsRemaining} meses ·{" "}
                            {lease.guaranteeType}
                          </div>
                        </td>

                        {/* Col 4: ULTIMA COBRANCA + QUICK ACTIONS */}
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2.5 relative">
                            <div>
                              <div className="text-sm font-extrabold text-slate-900">
                                {fmtBrl(lease.rentAmount)}
                              </div>
                              {(lease.condominiumAmount > 0 || lease.iptuAmount > 0) && (
                                <div className="text-[11px] text-slate-400">
                                  + {fmtBrl(lease.condominiumAmount + lease.iptuAmount)} encargos
                                </div>
                              )}
                            </div>

                            {lease.billingStatus === "aprovacao_pendente" && (
                              <button
                                onClick={() => onApproveLeaseBilling(lease.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Aprovar
                              </button>
                            )}

                            <button
                              onClick={() =>
                                setOpenMenuLeaseId(
                                  openMenuLeaseId === lease.id ? null : lease.id
                                )
                              }
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>

                            {openMenuLeaseId === lease.id && (
                              <div className="absolute right-0 top-10 z-30 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 text-left text-xs">
                                <button
                                  onClick={() => {
                                    setOpenMenuLeaseId(null);
                                    onOpenLeaseDocuments(lease);
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-blue-50 text-[#0F2744] font-semibold flex items-center justify-between cursor-pointer"
                                >
                                  <span>Documentos & Aditivos</span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {(state.documents || []).filter((d) => d.leaseId === lease.id).length}
                                  </span>
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuLeaseId(null);
                                    onOpenCreditReportByCpf(
                                      lease.tenantCpf,
                                      lease.tenantName,
                                      lease.rentAmount
                                    );
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-800 font-medium flex items-center justify-between cursor-pointer"
                                >
                                  <span>Ver Dossiê CPF (13 págs)</span>
                                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                                </button>
                                {!lease.ownerId && orgOwners[0] && (
                                  <button
                                    onClick={() => {
                                      setOpenMenuLeaseId(null);
                                      onAssignOwnerToLease(lease.id, orgOwners[0].id);
                                    }}
                                    className="w-full px-3.5 py-2 hover:bg-slate-50 text-blue-700 font-semibold cursor-pointer"
                                  >
                                    Vincular {orgOwners[0].name.slice(0, 18)}...
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setOpenMenuLeaseId(null);
                                    onNavigateModule("cobrancas");
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                                >
                                  Ver Boletos / PIX Asaas
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuLeaseId(null);
                                    onNavigateModule("assinatura");
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-slate-50 text-slate-700 cursor-pointer"
                                >
                                  Contrato & Assinatura ZapSign
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuLeaseId(null);
                                    onArchiveLease(lease.id);
                                  }}
                                  className="w-full px-3.5 py-2 hover:bg-red-50 text-red-600 cursor-pointer"
                                >
                                  {lease.archived ? "Desarquivar contrato" : "Arquivar contrato"}
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* New Lease Creation Modal */}
        {showNewLeaseModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-[#0F2744] text-white flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">Nova Locação Long Stay</h3>
                  <p className="text-xs text-blue-200">
                    Configura cobrança recorrente Asaas + regra de split para {activeOrg.name}
                  </p>
                </div>
                <button
                  onClick={() => setShowNewLeaseModal(false)}
                  className="p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmitNewLease} className="p-6 space-y-4 text-xs">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Nome do Locatário *
                    </label>
                    <input
                      required
                      value={nlTenantName}
                      onChange={(e) => setNlTenantName(e.target.value)}
                      placeholder="Nome completo"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      CPF ou CNPJ do Locatário *
                    </label>
                    <input
                      required
                      value={nlTenantCpf}
                      onChange={(e) => setNlTenantCpf(formatCpfOrCnpj(e.target.value))}
                      placeholder="000.000.000-00 ou 00.000.000/0000-00"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      E-mail para Boleto/PIX
                    </label>
                    <input
                      type="email"
                      value={nlTenantEmail}
                      onChange={(e) => setNlTenantEmail(e.target.value)}
                      placeholder="email@cliente.com.br"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      WhatsApp para Régua
                    </label>
                    <input
                      value={nlTenantPhone}
                      onChange={(e) => setNlTenantPhone(formatBrPhone(e.target.value))}
                      placeholder="(11) 99999-0000"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Endereço Completo do Imóvel *
                    </label>
                    <input
                      required
                      value={nlPropertyAddress}
                      onChange={(e) => setNlPropertyAddress(e.target.value)}
                      placeholder="Ex: Rua João Lopes 191, Apto 08, Jardim Vila Mariana - São Paulo, SP"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Proprietário / SPE Recebedora do Split
                    </label>
                    <select
                      value={nlOwnerId}
                      onChange={(e) => setNlOwnerId(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white"
                    >
                      {orgOwners.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name} (Taxa Adm {o.adminFeePct}% · {o.asaasWalletId})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Aluguel Mensal (R$) *
                    </label>
                    <input
                      required
                      type="number"
                      value={nlRent}
                      onChange={(e) => setNlRent(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Condomínio (R$)
                      </label>
                      <input
                        type="number"
                        value={nlCondo}
                        onChange={(e) => setNlCondo(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        IPTU (R$)
                      </label>
                      <input
                        type="number"
                        value={nlIptu}
                        onChange={(e) => setNlIptu(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300"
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
                        value={nlDueDay}
                        onChange={(e) => setNlDueDay(e.target.value)}
                        className="h-10 px-3 rounded-lg border border-slate-300"
                      />
                      <input
                        readOnly
                        value="IPCA (padrão)"
                        className="h-10 px-2.5 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 font-semibold text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Garantia Locatícia
                    </label>
                    <select
                      value={nlGuarantee}
                      onChange={(e) => setNlGuarantee(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="Seguro Fiança">Seguro Fiança</option>
                      <option value="Caução 3x">Caução 3x</option>
                      <option value="Fiador com Imóvel">Fiador com Imóvel</option>
                      <option value="Título Capitalização">Título Capitalização</option>
                    </select>
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowNewLeaseModal(false)}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-bold cursor-pointer"
                  >
                    Criar Locação
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. COBRANCAS (ASAAS BOLETO HIBRIDO + PIX + REGUA WHATSAPP)
  if (activeModule === "cobrancas") {
    const handleEmitNewAsaasCharge = async () => {
      const lease = orgLeases.find((l) => l.id === emittingLeaseId) || orgLeases[0];
      if (!lease) return;
      setEmittingAsaas(true);
      try {
        const owner = orgOwners.find((o) => o.id === lease.ownerId);
        const total = lease.rentAmount + lease.condominiumAmount + lease.iptuAmount;
        const adminFee = Number(((lease.rentAmount * lease.adminFeePct) / 100).toFixed(2));
        const netOwner = total - adminFee;
        const dueIso = `2027-02-${String(lease.dueDay).padStart(2, "0")}`;

        const res = await fetch("/api/long-stays/charges", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenantName: lease.tenantName,
            tenantCpf: lease.tenantCpf,
            tenantEmail: lease.tenantEmail,
            dueDateIso: dueIso,
            totalAmount: total,
            adminFeeAmount: adminFee,
            netOwnerAmount: netOwner,
            ownerAsaasWalletId: owner?.asaasWalletId,
            description: `Aluguel 02/2027 - ${lease.propertyAddress}`,
          }),
        });
        const data = await res.json();

        onCreateAsaasCharge({
          id: `chg-${Date.now()}`,
          organizationId: activeOrg.id,
          leaseId: lease.id,
          tenantName: lease.tenantName,
          tenantCpf: lease.tenantCpf,
          ownerName: lease.ownerName || activeOrg.legalName,
          propertyAddress: lease.propertyAddress,
          competence: "02/2027",
          dueDate: `${String(lease.dueDay).padStart(2, "0")}/02/2027`,
          rentAmount: lease.rentAmount,
          condominiumAmount: lease.condominiumAmount,
          iptuAmount: lease.iptuAmount,
          extraAmount: 0,
          discountAmount: 0,
          fineInterestAmount: 0,
          totalAmount: total,
          adminFeeAmount: adminFee,
          netOwnerAmount: netOwner,
          status: "a_vencer",
          paymentChannel: "Boleto Híbrido",
          asaasPaymentId: data.asaasPaymentId,
          invoiceUrl: data.invoiceUrl,
          pixCopyPaste: data.pixCopyPaste,
          daysOverdue: 0,
          serasaNegativated: false,
          notaryProtested: false,
        });
      } finally {
        setEmittingAsaas(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Cobranças (Boleto Híbrido e PIX Asaas)
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Emissão com split configurado na origem, multa automática de 10% + juros de 1% a.m. e
              envio direto no WhatsApp do locatário.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={emittingLeaseId}
              onChange={(e) => setEmittingLeaseId(e.target.value)}
              className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium"
            >
              {orgLeases.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.tenantName} ({fmtBrl(l.rentAmount)})
                </option>
              ))}
            </select>
            <button
              onClick={handleEmitNewAsaasCharge}
              disabled={emittingAsaas}
              className="h-10 px-4 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {emittingAsaas ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Emitir Fatura Asaas c/ Split
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Competência / Venc.</th>
                  <th className="px-5 py-3.5">Locatário / Imóvel</th>
                  <th className="px-5 py-3.5">Composição + Split</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgCharges.map((chg) => (
                  <tr key={chg.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{chg.competence}</div>
                      <div className="text-slate-500">Venc. {chg.dueDate}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{chg.tenantName}</div>
                      <div className="text-slate-500">{chg.propertyAddress}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{fmtBrl(chg.totalAmount)}</div>
                      <div className="text-[11px] text-slate-500">
                        Taxa JL: {fmtBrl(chg.adminFeeAmount)} · Repasse SPE:{" "}
                        {fmtBrl(chg.netOwnerAmount)}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-md font-semibold ${
                          chg.status === "pago"
                            ? "bg-emerald-50 text-emerald-700"
                            : chg.status === "atrasado"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {chg.status === "pago"
                          ? `Pago (${chg.paymentChannel})`
                          : chg.status === "atrasado"
                            ? `Atrasado (${chg.daysOverdue}d)`
                            : chg.status === "aprovacao_pendente"
                              ? "Aprovação Pendente"
                              : "Em aberto"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedChargeForPix(chg)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          PIX / Boleto
                        </button>
                        <a
                          href={`https://wa.me/${(
                            orgLeases.find((l) => l.id === chg.leaseId)?.tenantPhone ||
                            "5511955842951"
                          ).replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Olá ${chg.tenantName}, segue sua cobrança de locação (${chg.competence}) no valor de ${fmtBrl(
                              chg.totalAmount
                            )} com vencimento em ${chg.dueDate} (${activeOrg.name}). PIX Copia e Cola: ${chg.pixCopyPaste}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                        {chg.status !== "pago" && (
                          <button
                            onClick={() => onMarkChargePaid(chg.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-semibold cursor-pointer"
                          >
                            Marcar Pago
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* PIX & WhatsApp Collection Modal */}
        {selectedChargeForPix && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 bg-[#0F2744] text-white flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">
                    Fatura {selectedChargeForPix.competence} · {selectedChargeForPix.tenantName}
                  </h3>
                  <p className="text-xs text-blue-200">
                    ID Asaas: {selectedChargeForPix.asaasPaymentId}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedChargeForPix(null)}
                  className="p-1 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Aluguel Principal:</span>
                    <strong>{fmtBrl(selectedChargeForPix.rentAmount)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Condomínio + IPTU:</span>
                    <strong>
                      {fmtBrl(
                        selectedChargeForPix.condominiumAmount +
                          selectedChargeForPix.iptuAmount
                      )}
                    </strong>
                  </div>
                  {selectedChargeForPix.fineInterestAmount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Multa 10% + Juros Mora:</span>
                      <strong>{fmtBrl(selectedChargeForPix.fineInterestAmount)}</strong>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total do Título:</span>
                    <span>{fmtBrl(selectedChargeForPix.totalAmount)}</span>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Código PIX Copia e Cola (EMV Banco Central)
                  </label>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={selectedChargeForPix.pixCopyPaste}
                      className="flex-1 h-10 px-3 rounded-lg border border-slate-300 bg-slate-50 font-mono text-[11px]"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(selectedChargeForPix.pixCopyPaste);
                        setCopiedPix(true);
                        setTimeout(() => setCopiedPix(false), 2000);
                      }}
                      className="px-3.5 h-10 rounded-lg bg-[#0F2744] text-white font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPix ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedPix ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 pt-2">
                  <a
                    href={`https://wa.me/5511955842951?text=${encodeURIComponent(
                      `Olá ${selectedChargeForPix.tenantName}, segue sua fatura de locação (${selectedChargeForPix.competence}) no valor de ${fmtBrl(
                        selectedChargeForPix.totalAmount
                      )} com vencimento em ${selectedChargeForPix.dueDate} (${activeOrg.name}). PIX Copia e Cola: ${
                        selectedChargeForPix.pixCopyPaste
                      }`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Enviar Cobrança por WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. REPASSES E SPLIT AUTOMATICO
  if (activeModule === "repasses") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Repasses Automáticos e Split D+1
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Divisão instantânea na liquidação do título Asaas: retenção da taxa de administração da{" "}
            {activeOrg.name} e crédito líquido na carteira do proprietário ou SPE.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Competência</th>
                  <th className="px-5 py-3.5">Proprietário / SPE Recebedora</th>
                  <th className="px-5 py-3.5">Bruto Recebido</th>
                  <th className="px-5 py-3.5">Taxa Adm. Retida</th>
                  <th className="px-5 py-3.5">Líquido Repassado</th>
                  <th className="px-5 py-3.5">Status Split Asaas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgPayouts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-bold text-slate-900">{p.competence}</td>
                    <td className="px-5 py-4">
                      <div className="font-bold text-slate-900">{p.ownerName}</div>
                      <div className="text-slate-500">
                        Locatário: {p.tenantName} · Wallet:{" "}
                        <span className="font-mono">{p.asaasWalletId}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-700">{fmtBrl(p.grossAmount)}</td>
                    <td className="px-5 py-4 text-blue-700 font-semibold">
                      - {fmtBrl(p.adminFeeAmount)} ({p.adminFeePct}%)
                    </td>
                    <td className="px-5 py-4 font-extrabold text-emerald-700">
                      {fmtBrl(p.netAmount)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-md font-semibold ${
                          p.status === "concluido_split"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {p.status === "concluido_split"
                          ? `Liquidado (${p.paidAt})`
                          : `Agendado (${p.scheduledDate})`}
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

  // 4. PROPRIETARIOS E SPES (COM EDICAO COMPLETA)
  if (activeModule === "proprietarios") {
    const resetOwnerForm = () => {
      setEditingOwnerId(null);
      setOwName("");
      setOwType("PJ");
      setOwDoc("");
      setOwEmail("");
      setOwPhone("");
      setOwPix("");
      setOwBank("");
      setOwWallet("");
      setOwFee(String(activeOrg.defaultAdminFeePct));
    };

    const startEditOwner = (owner: PropertyOwner) => {
      setEditingOwnerId(owner.id);
      setOwName(owner.name);
      setOwType(owner.personType);
      setOwDoc(formatCpfOrCnpj(owner.document));
      setOwEmail(owner.email || "");
      setOwPhone(formatBrPhone(owner.phone || ""));
      setOwPix(owner.pixKey || "");
      setOwBank(owner.bankLabel || "");
      setOwWallet(owner.asaasWalletId || "");
      setOwFee(String(owner.adminFeePct));
      setShowOwnerForm(true);
    };

    const handleSaveOwner = (e: React.FormEvent) => {
      e.preventDefault();
      if (editingOwnerId) {
        const existing = orgOwners.find((o) => o.id === editingOwnerId);
        onUpdateOwner({
          id: editingOwnerId,
          organizationId: activeOrg.id,
          name: owName.trim(),
          personType: owType,
          document: formatCpfOrCnpj(owDoc),
          email: owEmail.trim(),
          phone: formatBrPhone(owPhone),
          pixKey: owPix.trim() || owDoc.trim(),
          bankLabel: owBank.trim() || "Subconta Digital Asaas",
          adminFeePct: Number(owFee) || activeOrg.defaultAdminFeePct,
          asaasWalletId: owWallet.trim() || existing?.asaasWalletId || "",
          asaasSubaccountStatus: existing?.asaasSubaccountStatus || "active",
          propertiesCount: existing?.propertiesCount || 0,
          monthlyGrossRent: existing?.monthlyGrossRent || 0,
        });
      } else {
        onCreateOwner({
          id: `own-${Date.now()}`,
          organizationId: activeOrg.id,
          name: owName.trim(),
          personType: owType,
          document: formatCpfOrCnpj(owDoc),
          email: owEmail.trim(),
          phone: formatBrPhone(owPhone),
          pixKey: owPix.trim() || owDoc.trim(),
          bankLabel: owBank.trim() || "Subconta Digital Asaas",
          adminFeePct: Number(owFee) || activeOrg.defaultAdminFeePct,
          asaasWalletId: owWallet.trim() || `wal_sub_${Date.now().toString().slice(-6)}`,
          asaasSubaccountStatus: "active",
          propertiesCount: 0,
          monthlyGrossRent: 0,
        });
      }
      setShowOwnerForm(false);
      resetOwnerForm();
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Proprietários e SPEs Patrimoniais
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Cadastre e edite proprietários (PF ou PJ/SPE), chave PIX, taxa de administração e
              Wallet ID do Asaas.
            </p>
          </div>
          <button
            onClick={() => {
              resetOwnerForm();
              setShowOwnerForm(!showOwnerForm);
            }}
            className="h-10 px-4 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Proprietário / SPE
          </button>
        </div>

        {showOwnerForm && (
          <form
            onSubmit={handleSaveOwner}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <strong className="text-sm text-slate-900">
                {editingOwnerId ? "Editar Proprietário / SPE" : "Cadastrar Proprietário / SPE"}
              </strong>
              <button
                type="button"
                onClick={() => {
                  setShowOwnerForm(false);
                  resetOwnerForm();
                }}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="lg:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">
                  Nome Completo ou Razão Social SPE *
                </label>
                <input
                  required
                  value={owName}
                  onChange={(e) => setOwName(e.target.value)}
                  placeholder="Ex: Jfc Empreendimentos Spe Ltda"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">CPF ou CNPJ *</label>
                <div className="flex gap-1.5">
                  <select
                    value={owType}
                    onChange={(e) => setOwType(e.target.value as any)}
                    className="h-10 px-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="PJ">PJ</option>
                    <option value="PF">PF</option>
                  </select>
                  <input
                    required
                    value={owDoc}
                    onChange={(e) => setOwDoc(formatCpfOrCnpj(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Taxa de Administração (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={owFee}
                  onChange={(e) => setOwFee(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">E-mail Financeiro</label>
                <input
                  type="email"
                  value={owEmail}
                  onChange={(e) => setOwEmail(e.target.value)}
                  placeholder="financeiro@empresa.com.br"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Telefone / WhatsApp
                </label>
                <input
                  value={owPhone}
                  onChange={(e) => setOwPhone(formatBrPhone(e.target.value))}
                  placeholder="(11) 99999-0000"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chave PIX Repasse</label>
                <input
                  value={owPix}
                  onChange={(e) => setOwPix(e.target.value)}
                  placeholder="CPF, CNPJ, e-mail ou celular"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Banco / Conta</label>
                <input
                  value={owBank}
                  onChange={(e) => setOwBank(e.target.value)}
                  placeholder="Ex: Itaú Ag 0742 CC 99124-5"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="block font-semibold text-slate-700 mb-1">
                  Asaas Wallet ID (opcional, para split automático)
                </label>
                <input
                  value={owWallet}
                  onChange={(e) => setOwWallet(e.target.value)}
                  placeholder="Ex: 5d0baa74-6d28-42da-9ab2-e5e6dabdd67f"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-semibold cursor-pointer"
                >
                  {editingOwnerId ? "Salvar Alterações" : "Cadastrar Proprietário"}
                </button>
              </div>
            </div>
          </form>
        )}

        {orgOwners.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center text-xs text-slate-500">
            Nenhum proprietário ou SPE cadastrado ainda. Clique em{" "}
            <strong>Novo Proprietário / SPE</strong> acima para começar.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {orgOwners.map((owner) => (
              <div
                key={owner.id}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold font-mono">
                    {owner.personType} · {owner.document}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditOwner(owner)}
                    className="px-2.5 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Editar
                  </button>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{owner.name}</h3>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>Taxa Adm.: <strong>{owner.adminFeePct}%</strong></div>
                  {owner.phone && <div>WhatsApp: {owner.phone}</div>}
                  <div>Banco: {owner.bankLabel}</div>
                  <div>PIX: {owner.pixKey}</div>
                  <div className="font-mono text-[11px] text-slate-500 truncate">
                    Asaas Wallet: {owner.asaasWalletId}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 5. APROVACOES OPERACIONAIS
  const pendingApprovals = orgApprovals.filter((a) => a.status === "pendente");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Central de Aprovações Operacionais
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Valide ativações de primeira cobrança, vínculos de proprietários e aplicação de reajustes
          anuais calculados pelo índice oficial do Banco Central.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        {pendingApprovals.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <div className="text-sm font-bold text-slate-900">
              Fila limpa! Todas as aprovações da {activeOrg.name} foram concluídas.
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingApprovals.map((item) => (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold uppercase">
                      {item.category}
                    </span>
                    <span className="text-xs text-slate-400">{item.requestedAt}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{item.title}</div>
                  <div className="text-xs text-slate-600">{item.subtitle}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-extrabold text-slate-900">
                    {fmtBrl(item.amount)}
                  </span>
                  <button
                    onClick={() => onExecuteApprovalItem(item)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Aprovar e Executar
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
