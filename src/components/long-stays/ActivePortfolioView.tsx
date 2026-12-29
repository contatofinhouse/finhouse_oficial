"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  LeaseContract,
  LeaseDocumentCategory,
  LeaseDocumentRecord,
  OrganizationTenant,
  PropertyOwner,
  RentCharge,
} from "@/lib/long-stays/types";
import {
  formatBrPhone,
  formatCpfOrCnpj,
  formatIsoToBrDate,
} from "@/lib/long-stays/br-format";
import { generateLeaseInstallments } from "@/lib/long-stays/installments";
import {
  openPrintableSignedContractPdf,
  PrintableEnvelopeData,
} from "./SignatureAuditPdf";
import {
  Calendar,
  Check,
  Copy,
  Download,
  FolderOpen,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Receipt,
  Search,
  Send,
  Trash2,
  TrendingUp,
  UploadCloud,
  X,
} from "lucide-react";

interface Props {
  activeOrg: OrganizationTenant;
  leases: LeaseContract[];
  charges: RentCharge[];
  owners: PropertyOwner[];
  documents: LeaseDocumentRecord[];
  ipca12m: number;
  onCreateDirectLease: (lease: LeaseContract, initialCharges: RentCharge[]) => void;
  onUpdateLease: (lease: LeaseContract) => void;
  onAddCharge: (charge: RentCharge) => void;
  onUpdateCharge: (charge: RentCharge) => void;
  onDeleteCharge: (chargeId: string) => void;
  onMarkChargePaid: (chargeId: string) => void;
  onAddDocument: (doc: LeaseDocumentRecord) => void;
  onDeleteDocument: (docId: string) => void;
}

const DOC_CATEGORY_LABELS: Record<LeaseDocumentCategory, string> = {
  contrato_locacao: "Contrato Principal",
  aditivo: "Aditivo Contratual",
  vistoria_entrada: "Vistoria de Entrada",
  vistoria_saida: "Vistoria de Saída",
  seguro_incendio: "Apólice Seguro Incêndio",
  garantia_fianca: "Garantia / Fiador",
  entrega_chaves: "Entrega de Chaves",
  distrato: "Distrato / Rescisão",
  outro: "Outro Anexo",
};

const fmtBrl = (v: number) =>
  (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function isIpcaAlertDue(nextReadjustmentDate?: string | null): boolean {
  if (!nextReadjustmentDate) return false;
  const parts = nextReadjustmentDate.split("-").map(Number);
  if (parts.length !== 3) return false;
  const target = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
  const in30Days = Date.now() + 30 * 24 * 60 * 60 * 1000;
  return target <= in30Days;
}

export default function ActivePortfolioView({
  activeOrg,
  leases,
  charges,
  owners,
  documents,
  ipca12m,
  onCreateDirectLease,
  onUpdateLease,
  onAddCharge,
  onUpdateCharge,
  onDeleteCharge,
  onMarkChargePaid,
  onAddDocument,
  onDeleteDocument,
}: Props) {
  const orgLeases = leases.filter((l) => l.organizationId === activeOrg.id);
  const orgCharges = charges.filter((c) => c.organizationId === activeOrg.id);
  const orgOwners = owners.filter((o) => o.organizationId === activeOrg.id);
  const fixedPixKey = activeOrg.pixKey || activeOrg.cnpj;

  const [filterTab, setFilterTab] = useState<
    "ativos" | "pagos" | "a_vencer" | "atrasados" | "arquivados"
  >("ativos");
  const [search, setSearch] = useState("");

  // Selected lease for Single-Record Right Drawer
  const [selectedLeaseId, setSelectedLeaseId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"cobrancas" | "documentos" | "contrato">(
    "cobrancas"
  );

  // Charge actions feedback
  const [copiedChargeId, setCopiedChargeId] = useState<string | null>(null);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [emailSentId, setEmailSentId] = useState<string | null>(null);

  // Add manual installment
  const [newComp, setNewComp] = useState("01/2027");
  const [newDueDate, setNewDueDate] = useState("10/01/2027");
  const [newAmount, setNewAmount] = useState("");

  // Edit installment inline
  const [editingChargeId, setEditingChargeId] = useState<string | null>(null);
  const [edComp, setEdComp] = useState("");
  const [edDueDate, setEdDueDate] = useState("");
  const [edRent, setEdRent] = useState("0");
  const [edCondo, setEdCondo] = useState("0");
  const [edIptu, setEdIptu] = useState("0");
  const [edExtra, setEdExtra] = useState("0");
  const [edDiscount, setEdDiscount] = useState("0");
  const [edStatus, setEdStatus] = useState<RentCharge["status"]>("a_vencer");

  // Documents & Inline Aditivo inside Drawer
  const [docCat, setDocCat] = useState<LeaseDocumentCategory>("aditivo");
  const [docTitle, setDocTitle] = useState("");
  const [docNotes, setDocNotes] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [aditivoPdfFile, setAditivoPdfFile] = useState<{
    name: string;
    dataUrl: string;
  } | null>(null);
  const [creatingAditivo, setCreatingAditivo] = useState(false);
  const [aditivoEnvelope, setAditivoEnvelope] = useState<
    (PrintableEnvelopeData & {
      signers: (PrintableEnvelopeData["signers"][number] & {
        email?: string;
        phone?: string | null;
        sign_token?: string;
      })[];
    }) | null
  >(null);

  // Direct New Lease Modal (auto-generates all installments)
  const [showDirectModal, setShowDirectModal] = useState(false);
  const [dlName, setDlName] = useState("");
  const [dlDoc, setDlDoc] = useState("");
  const [dlPhone, setDlPhone] = useState("");
  const [dlEmail, setDlEmail] = useState("");
  const [dlAddress, setDlAddress] = useState("");
  const [dlOwnerId, setDlOwnerId] = useState(orgOwners[0]?.id || "");
  const [dlRent, setDlRent] = useState("2500");
  const [dlCondo, setDlCondo] = useState("0");
  const [dlIptu, setDlIptu] = useState("0");
  const [dlDueDay, setDlDueDay] = useState("10");
  const [dlStartDate, setDlStartDate] = useState(new Date().toISOString().slice(0, 10));

  const selectedLease = orgLeases.find((l) => l.id === selectedLeaseId) || null;
  const activeLeases = orgLeases.filter((l) => !l.archived);

  const getLeaseCharges = (leaseId: string): RentCharge[] =>
    orgCharges.filter((c) => c.leaseId === leaseId);

  const getNextOpenCharge = (leaseId: string): RentCharge | undefined => {
    const list = getLeaseCharges(leaseId);
    return (
      list.find((c) => c.status === "atrasado") ||
      list.find((c) => c.status === "a_vencer" || c.status === "aprovacao_pendente") ||
      list[0]
    );
  };

  // KPIs
  const receivedTotal = orgCharges
    .filter((c) => c.status === "pago")
    .reduce((acc, c) => acc + c.totalAmount, 0);
  const openTotal = orgCharges
    .filter((c) => c.status === "a_vencer" || c.status === "aprovacao_pendente")
    .reduce((acc, c) => acc + c.totalAmount, 0);
  const overdueCount = activeLeases.filter((l) =>
    getLeaseCharges(l.id).some((c) => c.status === "atrasado")
  ).length;

  const filteredLeases = orgLeases
    .filter((l) => {
      if (filterTab === "arquivados") return l.archived;
      if (l.archived) return false;
      const chg = getNextOpenCharge(l.id);
      if (filterTab === "pagos")
        return getLeaseCharges(l.id).some((c) => c.status === "pago");
      if (filterTab === "atrasados")
        return getLeaseCharges(l.id).some((c) => c.status === "atrasado");
      if (filterTab === "a_vencer")
        return !chg || chg.status === "a_vencer" || chg.status === "aprovacao_pendente";
      return true;
    })
    .filter((l) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        l.tenantName.toLowerCase().includes(q) ||
        l.tenantCpf.toLowerCase().includes(q) ||
        l.propertyAddress.toLowerCase().includes(q) ||
        (l.ownerName || "").toLowerCase().includes(q)
      );
    });

  const buildWhatsAppChargeUrl = (lease: LeaseContract, chg?: RentCharge) => {
    const rawPhone = (lease.tenantPhone || "").replace(/\D/g, "");
    const phoneWithCountry = rawPhone
      ? rawPhone.startsWith("55")
        ? rawPhone
        : `55${rawPhone}`
      : "";
    const val = chg
      ? chg.totalAmount
      : lease.rentAmount + lease.condominiumAmount + lease.iptuAmount;
    const due = chg ? chg.dueDate : `dia ${lease.dueDay}`;
    const comp = chg?.competence || "mês vigente";
    const lines = [
      `Olá ${lease.tenantName}, tudo bem?`,
      `Segue a cobrança de locação (${comp}) referente a ${lease.propertyAddress}:`,
      `Valor: *${fmtBrl(val)}* · Vencimento: *${due}*`,
      `Chave PIX para pagamento: *${fixedPixKey}*`,
      `Após pagar, envie o comprovante por aqui.`,
      `Atenciosamente, ${activeOrg.name}.`,
    ].join("\n");
    return `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(lines)}`;
  };

  const handleSendChargeEmail = async (lease: LeaseContract, chg: RentCharge) => {
    setSendingEmailId(chg.id);
    try {
      const res = await fetch("/api/long-stays/charges/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toEmail: lease.tenantEmail,
          tenantName: lease.tenantName,
          propertyAddress: lease.propertyAddress,
          competence: chg.competence,
          dueDate: chg.dueDate,
          totalAmount: chg.totalAmount,
          pixKey: fixedPixKey,
          orgName: activeOrg.name,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Erro ao enviar e-mail");
      }
      setEmailSentId(chg.id);
      setTimeout(() => setEmailSentId(null), 2500);
    } catch (err: any) {
      alert(err?.message || "Falha ao enviar cobrança por e-mail.");
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleAddManualCharge = () => {
    if (!selectedLease) return;
    const baseTotal =
      selectedLease.rentAmount +
      selectedLease.condominiumAmount +
      selectedLease.iptuAmount;
    const total =
      newAmount.trim() !== ""
        ? Math.max(0, Number(newAmount.replace(",", ".")) || 0)
        : baseTotal;
    const adminFee = Number(
      ((total * selectedLease.adminFeePct) / 100).toFixed(2)
    );

    onAddCharge({
      id: `chg-${Date.now()}`,
      organizationId: activeOrg.id,
      leaseId: selectedLease.id,
      tenantName: selectedLease.tenantName,
      tenantCpf: selectedLease.tenantCpf,
      ownerName: selectedLease.ownerName || activeOrg.legalName,
      propertyAddress: selectedLease.propertyAddress,
      competence: newComp.trim() || "01/2027",
      dueDate: newDueDate.trim() || "10/01/2027",
      rentAmount: total,
      condominiumAmount: 0,
      iptuAmount: 0,
      extraAmount: 0,
      discountAmount: 0,
      fineInterestAmount: 0,
      totalAmount: total,
      adminFeeAmount: adminFee,
      netOwnerAmount: Math.max(0, total - adminFee),
      status: "a_vencer",
      paymentChannel: "PIX",
      asaasPaymentId: "manual",
      invoiceUrl: "",
      pixCopyPaste: fixedPixKey,
      daysOverdue: 0,
      serasaNegativated: false,
      notaryProtested: false,
    });
    setNewAmount("");
  };

  const startEditCharge = (chg: RentCharge) => {
    setEditingChargeId(chg.id);
    setEdComp(chg.competence);
    setEdDueDate(chg.dueDate);
    setEdRent(String(chg.rentAmount));
    setEdCondo(String(chg.condominiumAmount));
    setEdIptu(String(chg.iptuAmount));
    setEdExtra(String(chg.extraAmount));
    setEdDiscount(String(chg.discountAmount));
    setEdStatus(chg.status);
  };

  const saveEditCharge = (chg: RentCharge) => {
    const r = Number(edRent) || 0;
    const c = Number(edCondo) || 0;
    const i = Number(edIptu) || 0;
    const e = Number(edExtra) || 0;
    const d = Number(edDiscount) || 0;
    const total = Math.max(0, r + c + i + e - d);
    const adminFee = selectedLease
      ? Number(((r * selectedLease.adminFeePct) / 100).toFixed(2))
      : chg.adminFeeAmount;

    onUpdateCharge({
      ...chg,
      competence: edComp.trim() || chg.competence,
      dueDate: edDueDate.trim() || chg.dueDate,
      rentAmount: r,
      condominiumAmount: c,
      iptuAmount: i,
      extraAmount: e,
      discountAmount: d,
      totalAmount: total,
      adminFeeAmount: adminFee,
      netOwnerAmount: Math.max(0, total - adminFee),
      status: edStatus,
      paidAt:
        edStatus === "pago"
          ? chg.paidAt || new Date().toLocaleDateString("pt-BR")
          : undefined,
    });
    setEditingChargeId(null);
  };

  const handleUploadDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLease || !docFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      onAddDocument({
        id: `doc-${Date.now()}`,
        organizationId: activeOrg.id,
        leaseId: selectedLease.id,
        category: docCat,
        title: docTitle.trim() || `${DOC_CATEGORY_LABELS[docCat]} - ${docFile.name}`,
        fileName: docFile.name,
        fileSizeKb: Math.max(1, Math.round(docFile.size / 1024)),
        mimeType: docFile.type || "application/octet-stream",
        dataUrl: String(reader.result || ""),
        notes: docNotes.trim() || undefined,
        uploadedAt: new Date().toLocaleDateString("pt-BR"),
      });
      setDocTitle("");
      setDocNotes("");
      setDocFile(null);
    };
    reader.readAsDataURL(docFile);
  };

  const handleEmitAditivoSignature = async () => {
    if (!selectedLease) return;
    setCreatingAditivo(true);
    try {
      const aditivoText = [
        "TERMO ADITIVO AO CONTRATO DE LOCAÇÃO",
        "",
        `ADMINISTRADORA: ${activeOrg.legalName} (${activeOrg.cnpj}).`,
        `LOCADOR(A): ${selectedLease.ownerName || activeOrg.legalName}.`,
        `LOCATÁRIO(A): ${selectedLease.tenantName}, CPF/CNPJ ${selectedLease.tenantCpf}.`,
        `IMÓVEL: ${selectedLease.propertyAddress}.`,
        "",
        `CLÁUSULA 1ª - OBJETO DO ADITIVO: ${
          docNotes.trim() ||
          `Atualização contratual pelo índice oficial IPCA (${ipca12m}% acumulado 12m), passando o aluguel vigente a ${fmtBrl(
            selectedLease.rentAmount
          )}.`
        }`,
        "",
        "CLÁUSULA 2ª - RATIFICAÇÃO: Permanecem ratificadas todas as demais cláusulas do contrato principal.",
      ].join("\n");

      const owner = orgOwners.find((o) => o.id === selectedLease.ownerId);
      const res = await fetch("/api/long-stays/signatures/envelopes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.id,
          leaseId: selectedLease.id,
          title: `Termo Aditivo - ${selectedLease.tenantName}`,
          contractText: aditivoText,
          contractPdfDataUrl: aditivoPdfFile?.dataUrl || null,
          contractPdfFilename: aditivoPdfFile?.name || null,
          createdByName: activeOrg.name,
          signers: [
            {
              role: "locatario",
              name: selectedLease.tenantName,
              cpf: selectedLease.tenantCpf,
              email: selectedLease.tenantEmail,
            },
            {
              role: "locador",
              name: owner?.name || selectedLease.ownerName || activeOrg.legalName,
              cpf: owner?.document || activeOrg.cnpj,
              email: owner?.email || activeOrg.email,
            },
            {
              role: "testemunha",
              name: activeOrg.signatureManagerName || activeOrg.name,
              cpf: activeOrg.signatureManagerDoc || activeOrg.cnpj,
              email: activeOrg.signatureManagerEmail || activeOrg.email,
            },
          ],
        }),
      });
      const data = await res.json();
      if (res.ok && data.envelope) {
        setAditivoEnvelope(data.envelope);
      }
    } finally {
      setCreatingAditivo(false);
    }
  };

  const handleCreateDirect = (e: React.FormEvent) => {
    e.preventDefault();
    const owner = orgOwners.find((o) => o.id === dlOwnerId) || null;
    const adminPct = owner?.adminFeePct || activeOrg.defaultAdminFeePct;
    const rent = Number(dlRent) || 0;
    const condo = Number(dlCondo) || 0;
    const iptu = Number(dlIptu) || 0;
    const monthsTotal = 12;
    const dueDayNum = Math.max(1, Math.min(28, Number(dlDueDay) || 10));
    const id = `lease-${Date.now()}`;

    const startParts = (dlStartDate || new Date().toISOString().slice(0, 10))
      .split("-")
      .map(Number);
    const startObj = new Date(startParts[0], (startParts[1] || 1) - 1, startParts[2] || 1);
    const nextYear = new Date(startObj);
    nextYear.setFullYear(startObj.getFullYear() + 1);
    const endObj = new Date(startObj);
    endObj.setMonth(startObj.getMonth() + monthsTotal);

    const lease: LeaseContract = {
      id,
      organizationId: activeOrg.id,
      propertyId: `prop-${Date.now()}`,
      ownerId: owner?.id || null,
      ownerName: owner?.name || activeOrg.legalName,
      tenantName: dlName.trim(),
      tenantCpf: formatCpfOrCnpj(dlDoc),
      tenantEmail: dlEmail.trim() || "locatario@finhousebr.com.br",
      tenantPhone: formatBrPhone(dlPhone),
      propertyAddress: dlAddress.trim(),
      neighborhood: "São Paulo",
      city: "São Paulo",
      state: "SP",
      rentAmount: rent,
      condominiumAmount: condo,
      iptuAmount: iptu,
      fireInsuranceAmount: 0,
      adminFeePct: adminPct,
      dueDay: dueDayNum,
      readjustmentIndex: "IPCA",
      startDate: dlStartDate,
      endDate: endObj.toISOString().slice(0, 10),
      monthsRemaining: monthsTotal,
      nextReadjustmentDate: nextYear.toISOString().slice(0, 10),
      readjustmentStatus: "em_dia",
      billingStatus: "em_dia",
      guaranteeType: "Caução 3x",
      guaranteeProvider: "Caução",
      fireInsurancePolicy: "Vigente",
      fireInsuranceExpiresAt: nextYear.toISOString().slice(0, 10),
      fireInsuranceStatus: "vigente",
      signatureStatus: "assinado",
      archived: false,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    const initialCharges = generateLeaseInstallments({
      lease,
      startDateIso: dlStartDate,
      monthsCount: monthsTotal,
      dueDay: dueDayNum,
      fixedPixKey,
    });

    onCreateDirectLease(lease, initialCharges);
    setShowDirectModal(false);
    setDlName("");
    setDlDoc("");
    setDlPhone("");
    setDlEmail("");
    setDlAddress("");
  };

  const getSignUrl = (token: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://finhousebr.com.br";
    return `${origin}/long-stays/assinar/${token}`;
  };

  return (
    <div className="space-y-5">
      {/* Compact Architectural Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 min-h-[132px] flex items-center">
        <Image
          src="/long-stays-hero.jpg"
          alt="finHouse Long Stays Manager"
          fill
          priority
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F2744]/95 via-[#0F2744]/80 to-[#0F2744]/25" />
        <div className="relative z-10 px-6 py-5 w-full flex flex-wrap items-center justify-between gap-4 text-white">
          <div>
            <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-blue-200">
              {activeOrg.name} · PIX Padrão: {fixedPixKey} · IPCA {ipca12m}%
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">
              Carteira Ativa &amp; Cobranças
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowDirectModal(true)}
            className="h-9 px-4 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Contrato Ativo
          </button>
        </div>
      </div>

      {/* 4 Clean KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Contratos Ativos
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {activeLeases.length}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Recebido (PIX)
          </span>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {fmtBrl(receivedTotal)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Total Parcelas em Aberto
          </span>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {fmtBrl(openTotal)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">
            Contratos c/ Atraso
          </span>
          <div className="text-2xl font-black text-red-600 mt-1">{overdueCount}</div>
        </div>
      </div>

      {/* Main Portfolio Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
            {(
              [
                { id: "ativos", label: `Todos (${activeLeases.length})` },
                { id: "a_vencer", label: "A vencer" },
                { id: "pagos", label: "Pagos" },
                { id: "atrasados", label: `Atrasados (${overdueCount})` },
                { id: "arquivados", label: "Arquivados" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterTab(t.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  filterTab === t.id
                    ? "bg-[#0F2744] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar locatário, CPF/CNPJ ou imóvel..."
              className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-300 text-xs outline-none focus:border-[#0F2744]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Locatário &amp; Imóvel</th>
                <th className="px-5 py-3.5">Valor &amp; Vencimento</th>
                <th className="px-5 py-3.5">Próxima Parcela</th>
                <th className="px-5 py-3.5 text-right">Cobrança Rápida (PIX)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeases.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14 text-center text-slate-500">
                    Nenhum contrato ativo ainda. Ative um contrato em{" "}
                    <strong>Novos Contratos</strong> ou clique em{" "}
                    <strong>Novo Contrato Ativo</strong> acima.
                  </td>
                </tr>
              ) : (
                filteredLeases.map((lease) => {
                  const list = getLeaseCharges(lease.id);
                  const chg = getNextOpenCharge(lease.id);
                  const paidCount = list.filter((c) => c.status === "pago").length;
                  const totalMonthly =
                    lease.rentAmount + lease.condominiumAmount + lease.iptuAmount;
                  const docsCount = documents.filter((d) => d.leaseId === lease.id).length;
                  const ipcaDue = isIpcaAlertDue(lease.nextReadjustmentDate);

                  return (
                    <tr
                      key={lease.id}
                      onClick={() => {
                        setSelectedLeaseId(lease.id);
                        setDrawerTab("cobrancas");
                        setAditivoEnvelope(null);
                      }}
                      className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-4 space-y-0.5">
                        <div className="font-bold text-slate-900 flex flex-wrap items-center gap-2">
                          <span>{lease.tenantName}</span>
                          <span className="font-mono font-normal text-[11px] text-slate-400">
                            {lease.tenantCpf}
                          </span>
                          {ipcaDue && (
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                              Alerta Reajuste IPCA
                            </span>
                          )}
                        </div>
                        <div className="text-slate-600">{lease.propertyAddress}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2">
                          <span>
                            {paidCount}/{list.length} parcelas pagas
                          </span>
                          <span>·</span>
                          <span>{docsCount} doc(s) na pasta</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 space-y-0.5">
                        <div className="text-sm font-extrabold text-slate-900">
                          {fmtBrl(totalMonthly)}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          <span>Todo dia {lease.dueDay}</span>
                          <span>·</span>
                          <span>IPCA</span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        {chg?.status === "pago" ? (
                          <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                            Pago ({chg.competence})
                          </span>
                        ) : chg?.status === "atrasado" ? (
                          <span className="px-2.5 py-1 rounded-md bg-red-50 text-red-700 border border-red-200 font-bold">
                            Atrasado ({chg.dueDate})
                          </span>
                        ) : chg ? (
                          <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-semibold">
                            {chg.competence} · Venc. {chg.dueDate}
                          </span>
                        ) : (
                          <span className="text-slate-400">Sem parcelas</span>
                        )}
                      </td>

                      <td
                        className="px-5 py-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={buildWhatsAppChargeUrl(lease, chg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>

                          {chg && (
                            <button
                              type="button"
                              disabled={sendingEmailId === chg.id}
                              onClick={() => handleSendChargeEmail(lease, chg)}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              {emailSentId === chg.id ? "Enviado!" : "E-mail"}
                            </button>
                          )}

                          {chg && chg.status !== "pago" && (
                            <button
                              type="button"
                              onClick={() => onMarkChargePaid(chg.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-semibold cursor-pointer"
                            >
                              Confirmar Recebimento
                            </button>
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

      {/* ===================================================================== */}
      {/* SINGLE-RECORD CONTRACT RIGHT DRAWER (PARCELAS | DOCUMENTOS | IPCA)    */}
      {/* ===================================================================== */}
      {selectedLease && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
          <div className="bg-white w-full max-w-3xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="bg-[#0F2744] text-white px-6 py-4 flex items-start justify-between gap-3 shrink-0">
              <div>
                <span className="text-[11px] text-blue-200 font-semibold">
                  Locador: {selectedLease.ownerName || activeOrg.legalName} · PIX:{" "}
                  <span className="font-mono">{fixedPixKey}</span>
                </span>
                <h2 className="text-lg font-extrabold tracking-tight mt-0.5">
                  {selectedLease.tenantName}
                </h2>
                <p className="text-xs text-blue-200">{selectedLease.propertyAddress}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeaseId(null)}
                className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 3 Drawer Tabs */}
            <div className="px-6 border-b border-slate-200 bg-slate-50 flex items-center gap-5 text-xs font-bold shrink-0">
              {[
                {
                  id: "cobrancas",
                  label: `Parcelas & Cobranças (${getLeaseCharges(selectedLease.id).length})`,
                  icon: Receipt,
                },
                {
                  id: "documentos",
                  label: `Documentos & Aditivos (${
                    documents.filter((d) => d.leaseId === selectedLease.id).length
                  })`,
                  icon: FolderOpen,
                },
                { id: "contrato", label: "Dados & Reajuste IPCA", icon: TrendingUp },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDrawerTab(t.id as any)}
                    className={`py-3 border-b-2 transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                      drawerTab === t.id
                        ? "border-[#2563EB] text-[#0F2744]"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              {/* TAB 1: PARCELAS (FIXO PIX + WHATSAPP + EMAIL + EDITAR + EXCLUIR) */}
              {drawerTab === "cobrancas" && (
                <div className="space-y-4">
                  {/* Add Manual Extra Installment */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="font-bold text-slate-900">
                      Adicionar Parcela Avulsa
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Competência
                        </label>
                        <input
                          value={newComp}
                          onChange={(e) => setNewComp(e.target.value)}
                          placeholder="MM/AAAA"
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Vencimento
                        </label>
                        <input
                          value={newDueDate}
                          onChange={(e) => setNewDueDate(e.target.value)}
                          placeholder="DD/MM/AAAA"
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          Valor (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={newAmount}
                          onChange={(e) => setNewAmount(e.target.value)}
                          placeholder={String(
                            selectedLease.rentAmount +
                              selectedLease.condominiumAmount +
                              selectedLease.iptuAmount
                          )}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={handleAddManualCharge}
                          className="w-full h-9 px-3 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-bold cursor-pointer"
                        >
                          + Incluir
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* All Installments List with Inline Edit & Delete */}
                  <div className="space-y-2">
                    {getLeaseCharges(selectedLease.id).map((chg) => {
                      const isEditing = editingChargeId === chg.id;

                      if (isEditing) {
                        return (
                          <div
                            key={chg.id}
                            className="p-4 rounded-xl bg-blue-50/70 border border-blue-300 space-y-3"
                          >
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Competência
                                </label>
                                <input
                                  value={edComp}
                                  onChange={(e) => setEdComp(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Vencimento
                                </label>
                                <input
                                  value={edDueDate}
                                  onChange={(e) => setEdDueDate(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Aluguel (R$)
                                </label>
                                <input
                                  type="number"
                                  value={edRent}
                                  onChange={(e) => setEdRent(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Status
                                </label>
                                <select
                                  value={edStatus}
                                  onChange={(e) => setEdStatus(e.target.value as any)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                >
                                  <option value="a_vencer">A vencer</option>
                                  <option value="pago">Pago</option>
                                  <option value="atrasado">Atrasado</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Condomínio (R$)
                                </label>
                                <input
                                  type="number"
                                  value={edCondo}
                                  onChange={(e) => setEdCondo(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  IPTU (R$)
                                </label>
                                <input
                                  type="number"
                                  value={edIptu}
                                  onChange={(e) => setEdIptu(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Extra (R$)
                                </label>
                                <input
                                  type="number"
                                  value={edExtra}
                                  onChange={(e) => setEdExtra(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                                  Desconto (R$)
                                </label>
                                <input
                                  type="number"
                                  value={edDiscount}
                                  onChange={(e) => setEdDiscount(e.target.value)}
                                  className="w-full h-8 px-2 rounded border border-slate-300 bg-white"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingChargeId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditCharge(chg)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#0F2744] text-white font-bold cursor-pointer"
                              >
                                Salvar Parcela
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={chg.id}
                          className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <strong className="text-sm text-slate-900">
                                {chg.competence} · {fmtBrl(chg.totalAmount)}
                              </strong>
                              <span className="text-[11px] text-slate-500 ml-2">
                                Venc. {chg.dueDate}
                                {chg.paidAt ? ` · Pago em ${chg.paidAt}` : ""}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                  chg.status === "pago"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : chg.status === "atrasado"
                                      ? "bg-red-50 text-red-700 border border-red-200"
                                      : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {chg.status === "pago"
                                  ? "Pago"
                                  : chg.status === "atrasado"
                                    ? "Atrasado"
                                    : "A vencer"}
                              </span>
                              <button
                                type="button"
                                onClick={() => startEditCharge(chg)}
                                className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-[#0F2744] hover:bg-slate-50 cursor-pointer"
                                title="Editar parcela"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Excluir a parcela ${chg.competence}?`)) {
                                    onDeleteCharge(chg.id);
                                  }
                                }}
                                className="p-1.5 rounded border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Excluir parcela"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <a
                              href={buildWhatsAppChargeUrl(selectedLease, chg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1"
                            >
                              <MessageCircle className="w-3 h-3" /> Enviar WhatsApp
                            </a>

                            <button
                              type="button"
                              disabled={sendingEmailId === chg.id}
                              onClick={() => handleSendChargeEmail(selectedLease, chg)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Mail className="w-3 h-3" />
                              {emailSentId === chg.id
                                ? "E-mail Enviado!"
                                : sendingEmailId === chg.id
                                  ? "Enviando..."
                                  : "Enviar E-mail"}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(fixedPixKey);
                                setCopiedChargeId(chg.id);
                                setTimeout(() => setCopiedChargeId(null), 1500);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedChargeId === chg.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              {copiedChargeId === chg.id ? "PIX Copiado" : "Copiar PIX"}
                            </button>

                            {chg.status !== "pago" && (
                              <button
                                type="button"
                                onClick={() => onMarkChargePaid(chg.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-semibold cursor-pointer"
                              >
                                Confirmar Recebimento
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: DOCUMENTOS & ADITIVOS */}
              {drawerTab === "documentos" && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleUploadDoc}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="font-bold text-slate-900">
                      Guardar Arquivo na Pasta do Contrato
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <select
                        value={docCat}
                        onChange={(e) => setDocCat(e.target.value as LeaseDocumentCategory)}
                        className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                      >
                        {Object.entries(DOC_CATEGORY_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                      <input
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="Título (ex: Vistoria Entrada)"
                        className="h-9 px-3 rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                    <label className="w-full h-10 px-3 rounded-lg border border-dashed border-slate-400 bg-white flex items-center gap-2 cursor-pointer">
                      <UploadCloud className="w-4 h-4 text-[#0F2744]" />
                      <span className="truncate text-slate-700">
                        {docFile ? docFile.name : "Selecionar PDF, JPG, PNG ou DOCX..."}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        className="hidden"
                        onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <button
                      type="submit"
                      className="w-full py-2 rounded-lg bg-[#0F2744] text-white font-bold cursor-pointer"
                    >
                      Anexar na Pasta Digital
                    </button>
                  </form>

                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-3">
                    <div className="font-bold text-[#0F2744]">
                      Assinatura Eletrônica de Aditivo (somente por e-mail)
                    </div>
                    <input
                      value={docNotes}
                      onChange={(e) => setDocNotes(e.target.value)}
                      placeholder="Resumo do aditivo (ou suba o PDF próprio do aditivo abaixo)"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white"
                    />
                    <label className="w-full h-9 px-3 rounded-lg border border-dashed border-blue-300 bg-white flex items-center gap-2 cursor-pointer">
                      <UploadCloud className="w-4 h-4 text-[#2563EB]" />
                      <span className="truncate text-slate-700">
                        {aditivoPdfFile
                          ? `PDF do Aditivo: ${aditivoPdfFile.name}`
                          : "Opcional: Subir PDF próprio do Aditivo"}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () =>
                            setAditivoPdfFile({
                              name: f.name,
                              dataUrl: String(r.result || ""),
                            });
                          r.readAsDataURL(f);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={creatingAditivo}
                      onClick={handleEmitAditivoSignature}
                      className="w-full py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {creatingAditivo
                        ? "Enviando Convites por E-mail..."
                        : "Enviar Aditivo para Assinatura por E-mail"}
                    </button>

                    {aditivoEnvelope && (
                      <div className="p-3 rounded-lg bg-white border border-blue-200 space-y-2">
                        <div className="flex items-center justify-between font-bold text-slate-900">
                          <span>Links gerados para o Aditivo:</span>
                          <button
                            type="button"
                            onClick={() => openPrintableSignedContractPdf(aditivoEnvelope)}
                            className="text-[#0F2744] underline cursor-pointer"
                          >
                            Ver PDF + Auditoria
                          </button>
                        </div>
                        {aditivoEnvelope.signers.map((s) => {
                          const u = s.sign_token ? getSignUrl(s.sign_token) : "";
                          return (
                            <div
                              key={s.id}
                              className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100"
                            >
                              <span className="font-medium text-slate-800">
                                {s.name} ({s.role})
                              </span>
                              <a
                                href={u}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded bg-slate-100 font-semibold text-slate-800"
                              >
                                Visualizar Link
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="font-bold text-slate-800">Arquivos Armazenados</div>
                    {documents.filter((d) => d.leaseId === selectedLease.id).length === 0 ? (
                      <p className="text-slate-400">Nenhum arquivo salvo neste contrato.</p>
                    ) : (
                      documents
                        .filter((d) => d.leaseId === selectedLease.id)
                        .map((doc) => (
                          <div
                            key={doc.id}
                            className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="truncate">
                              <div className="font-bold text-slate-900 truncate">
                                {doc.title}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {DOC_CATEGORY_LABELS[doc.category]} · {doc.fileSizeKb} KB ·{" "}
                                {doc.uploadedAt}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={doc.dataUrl}
                                download={doc.fileName}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-800 inline-flex items-center gap-1"
                              >
                                <Download className="w-3 h-3" /> Baixar
                              </a>
                              <button
                                type="button"
                                onClick={() => onDeleteDocument(doc.id)}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: DADOS & REAJUSTE IPCA */}
              {drawerTab === "contrato" && (
                <div className="space-y-5">
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <strong className="text-emerald-950">
                        Reajuste Anual Oficial pelo IPCA (Banco Central: {ipca12m}%)
                      </strong>
                      <span className="text-[11px] text-emerald-800">
                        Próximo aniversário: {formatIsoToBrDate(selectedLease.nextReadjustmentDate)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div className="text-emerald-900">
                        Aluguel atual: <strong>{fmtBrl(selectedLease.rentAmount)}</strong> → Novo
                        com IPCA:{" "}
                        <strong>
                          {fmtBrl(
                            Number(
                              (selectedLease.rentAmount * (1 + ipca12m / 100)).toFixed(2)
                            )
                          )}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const updatedRent = Number(
                            (selectedLease.rentAmount * (1 + ipca12m / 100)).toFixed(2)
                          );
                          const baseIso =
                            selectedLease.nextReadjustmentDate ||
                            new Date().toISOString().slice(0, 10);
                          const p = baseIso.split("-").map(Number);
                          const nextYearObj = new Date(
                            (p[0] || new Date().getFullYear()) + 1,
                            (p[1] || 1) - 1,
                            p[2] || 1
                          );
                          const updatedLease: LeaseContract = {
                            ...selectedLease,
                            rentAmount: updatedRent,
                            nextReadjustmentDate: nextYearObj.toISOString().slice(0, 10),
                            readjustmentStatus: "em_dia",
                          };
                          onUpdateLease(updatedLease);

                          const next12 = generateLeaseInstallments({
                            lease: updatedLease,
                            startDateIso: baseIso,
                            monthsCount: 12,
                            dueDay: updatedLease.dueDay,
                            fixedPixKey,
                          });
                          next12.forEach((c) => onAddCharge(c));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        Aplicar IPCA e Gerar Próximas 12
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Locatário
                      </label>
                      <input
                        value={selectedLease.tenantName}
                        onChange={(e) =>
                          onUpdateLease({ ...selectedLease, tenantName: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        CPF ou CNPJ
                      </label>
                      <input
                        value={selectedLease.tenantCpf}
                        onChange={(e) =>
                          onUpdateLease({
                            ...selectedLease,
                            tenantCpf: formatCpfOrCnpj(e.target.value),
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
                        value={selectedLease.tenantPhone}
                        onChange={(e) =>
                          onUpdateLease({
                            ...selectedLease,
                            tenantPhone: formatBrPhone(e.target.value),
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">E-mail</label>
                      <input
                        value={selectedLease.tenantEmail}
                        onChange={(e) =>
                          onUpdateLease({ ...selectedLease, tenantEmail: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Proprietário / SPE
                      </label>
                      <select
                        value={selectedLease.ownerId || ""}
                        onChange={(e) => {
                          const ow = orgOwners.find((o) => o.id === e.target.value);
                          onUpdateLease({
                            ...selectedLease,
                            ownerId: ow?.id || null,
                            ownerName: ow?.name || activeOrg.legalName,
                          });
                        }}
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="">{activeOrg.legalName}</option>
                        {orgOwners.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Aluguel (R$)
                      </label>
                      <input
                        type="number"
                        value={selectedLease.rentAmount}
                        onChange={(e) =>
                          onUpdateLease({
                            ...selectedLease,
                            rentAmount: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-300"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Cond. (R$)
                        </label>
                        <input
                          type="number"
                          value={selectedLease.condominiumAmount}
                          onChange={(e) =>
                            onUpdateLease({
                              ...selectedLease,
                              condominiumAmount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full h-9 px-2 rounded-lg border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          IPTU (R$)
                        </label>
                        <input
                          type="number"
                          value={selectedLease.iptuAmount}
                          onChange={(e) =>
                            onUpdateLease({
                              ...selectedLease,
                              iptuAmount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full h-9 px-2 rounded-lg border border-slate-300"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Dia Venc.
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={28}
                          value={selectedLease.dueDay}
                          onChange={(e) =>
                            onUpdateLease({
                              ...selectedLease,
                              dueDay: Number(e.target.value) || 10,
                            })
                          }
                          className="w-full h-9 px-2 rounded-lg border border-slate-300"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateLease({
                          ...selectedLease,
                          archived: !selectedLease.archived,
                        });
                        setSelectedLeaseId(null);
                      }}
                      className="text-red-600 hover:underline font-semibold cursor-pointer"
                    >
                      {selectedLease.archived
                        ? "Restaurar contrato arquivado"
                        : "Arquivar contrato"}
                    </button>
                    <span className="text-[11px] text-slate-400">
                      Alterações salvas automaticamente
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Active Lease Direct Modal (Auto-generates all monthly installments) */}
      {showDirectModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#0F2744] text-white flex items-center justify-between">
              <strong className="text-sm">Novo Contrato Ativo (gera parcelas automáticas)</strong>
              <button
                onClick={() => setShowDirectModal(false)}
                className="text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDirect} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Locatário *
                  </label>
                  <input
                    required
                    value={dlName}
                    onChange={(e) => setDlName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    CPF ou CNPJ *
                  </label>
                  <input
                    required
                    value={dlDoc}
                    onChange={(e) => setDlDoc(formatCpfOrCnpj(e.target.value))}
                    placeholder="000.000.000-00"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input
                    value={dlPhone}
                    onChange={(e) => setDlPhone(formatBrPhone(e.target.value))}
                    placeholder="(11) 99999-0000"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">E-mail</label>
                  <input
                    type="email"
                    value={dlEmail}
                    onChange={(e) => setDlEmail(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Endereço do Imóvel *
                </label>
                <input
                  required
                  value={dlAddress}
                  onChange={(e) => setDlAddress(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Proprietário / SPE
                </label>
                <select
                  value={dlOwnerId}
                  onChange={(e) => setDlOwnerId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">{activeOrg.legalName}</option>
                  {orgOwners.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Data de Início *
                  </label>
                  <input
                    type="date"
                    required
                    value={dlStartDate}
                    onChange={(e) => setDlStartDate(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dia Venc. *</label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    required
                    value={dlDueDay}
                    onChange={(e) => setDlDueDay(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Aluguel (R$)
                  </label>
                  <input
                    type="number"
                    value={dlRent}
                    onChange={(e) => setDlRent(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cond. (R$)</label>
                  <input
                    type="number"
                    value={dlCondo}
                    onChange={(e) => setDlCondo(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">IPTU (R$)</label>
                  <input
                    type="number"
                    value={dlIptu}
                    onChange={(e) => setDlIptu(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Serão criadas automaticamente as <strong>12 competências futuras</strong> usando a
                chave PIX fixa <code>{fixedPixKey}</code>. Após 1 ano, o sistema exibe alerta de
                reajuste pelo IPCA.
              </p>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDirectModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F2744] text-white font-bold cursor-pointer"
                >
                  Criar Contrato e Parcelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
