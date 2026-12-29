"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CreditAnalysisReport,
  LeaseContract,
  LeaseDocumentRecord,
  LongStaysWorkspaceState,
  OnboardingCard,
  OrganizationTenant,
  PropertyOwner,
  RentCharge,
  SidebarModuleId,
} from "@/lib/long-stays/types";
import { INITIAL_LONG_STAYS_STATE } from "@/lib/long-stays/seed-data";
import { PartnerConnectionSummary } from "@/lib/long-stays/partners";
import OnboardingKanbanView from "@/components/long-stays/OnboardingKanbanView";
import ActivePortfolioView from "@/components/long-stays/ActivePortfolioView";
import CoreRentalModulesView from "@/components/long-stays/CoreRentalModulesView";
import OperationsModulesView from "@/components/long-stays/OperationsModulesView";
import CreditDossier13PagesModal from "@/components/long-stays/CreditDossier13PagesModal";
import LongStaysLoginGate from "@/components/long-stays/LongStaysLoginGate";
import {
  ChevronDown,
  Home,
  Kanban,
  Loader2,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";

const STORAGE_KEY = "finhouse_long_stays_manager_v3";

type LeanMenuId = "novos_contratos" | "locacoes" | "proprietarios" | "configuracoes";

const LEAN_SIDEBAR: {
  id: LeanMenuId;
  label: string;
  sub: string;
  icon: React.ComponentType<any>;
}[] = [
  {
    id: "novos_contratos",
    label: "Novos Contratos",
    sub: "Ficha → Análise → Assinar",
    icon: Kanban,
  },
  {
    id: "locacoes",
    label: "Carteira & Cobranças",
    sub: "Ativos · WhatsApp · IPCA",
    icon: Home,
  },
  {
    id: "proprietarios",
    label: "Proprietários & SPEs",
    sub: "PIX · Taxas · Wallet",
    icon: Users,
  },
  {
    id: "configuracoes",
    label: "Configurações",
    sub: "APIs e Regras",
    icon: Settings,
  },
];

export default function LongStaysManagerPage() {
  const [state, setState] = useState<LongStaysWorkspaceState>(INITIAL_LONG_STAYS_STATE);
  const [authState, setAuthState] = useState<"checking" | "authenticated" | "unauthenticated">("checking");
  const [authUser, setAuthUser] = useState<string>("admin");
  const [hydrated, setHydrated] = useState(false);
  const [activeMenu, setActiveMenu] = useState<LeanMenuId>("novos_contratos");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openedReport, setOpenedReport] = useState<CreditAnalysisReport | null>(null);

  const [partnersStatus, setPartnersStatus] = useState<PartnerConnectionSummary | null>(null);
  const [supabaseConnected, setSupabaseConnected] = useState<boolean | null>(null);
  const [indices, setIndices] = useState<{
    ipca12m: number;
    igpm12m: number;
    referenceMonth: string;
  }>({
    ipca12m: 4.76,
    igpm12m: 5.42,
    referenceMonth: "12/2026",
  });

  // Check server-side session cookie first
  useEffect(() => {
    fetch("/api/long-stays/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { authenticated: false }))
      .then((data) => {
        if (data?.authenticated) {
          setAuthUser(data.user || "admin");
          setAuthState("authenticated");
        } else {
          setAuthState("unauthenticated");
        }
      })
      .catch(() => setAuthState("unauthenticated"));
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.organizations?.length > 0) {
          setState(parsed);
        }
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state, hydrated]);

  useEffect(() => {
    fetch("/api/long-stays/partners-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.partners) setPartnersStatus(data.partners);
        if (data?.indices) setIndices(data.indices);
      })
      .catch(() => {});

    fetch("/api/long-stays/workspace")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (typeof data?.connected === "boolean") {
          setSupabaseConnected(data.connected);
        }
      })
      .catch(() => {});
  }, []);

  const activeOrg =
    state.organizations.find((o) => o.id === state.activeOrgId) ||
    state.organizations[0];

  const syncToSupabase = (action: string, payload: Record<string, any>) => {
    fetch("/api/long-stays/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        payload: { ...payload, orgSlug: activeOrg.slug },
      }),
    }).catch(() => {});
  };

  const onboardingCount = (state.onboardingCards || []).filter(
    (c) => c.organizationId === activeOrg.id
  ).length;

  const activeLeasesCount = state.leases.filter(
    (l) => l.organizationId === activeOrg.id && !l.archived
  ).length;

  const handleMarkChargePaid = (chargeId: string) => {
    const target = state.charges.find((c) => c.id === chargeId);
    if (!target) return;
    const nowStr =
      new Date().toLocaleDateString("pt-BR") +
      " às " +
      new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    setState((prev) => ({
      ...prev,
      charges: prev.charges.map((c) =>
        c.id === chargeId
          ? {
              ...c,
              status: "pago",
              paymentChannel: "PIX",
              paidAt: nowStr,
              serasaNegativated: false,
            }
          : c
      ),
      leases: prev.leases.map((l) =>
        l.id === target.leaseId ? { ...l, billingStatus: "pago_pix", daysOverdue: 0 } : l
      ),
    }));
  };

  const handleLogout = async () => {
    await fetch("/api/long-stays/auth/logout", { method: "POST" });
    setAuthState("unauthenticated");
  };

  if (authState === "checking") {
    return (
      <div className="min-h-screen bg-[#0F2744] flex items-center justify-center text-white text-sm gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin" />
        Verificando acesso...
      </div>
    );
  }

  if (authState !== "authenticated") {
    return (
      <LongStaysLoginGate
        onSuccess={(u) => {
          setAuthUser(u);
          setAuthState("authenticated");
        }}
      />
    );
  }

  const currentNav = LEAN_SIDEBAR.find((m) => m.id === activeMenu) || LEAN_SIDEBAR[0];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex font-sans antialiased">
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      {/* Ultra-Lean 4-Item Sidebar (#0F2744) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[248px] bg-[#0F2744] text-slate-200 flex flex-col shrink-0 transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="px-5 pt-5 pb-4 border-b border-white/10">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="finHouse"
                width={30}
                height={30}
                className="rounded-lg bg-white p-0.5"
              />
              <div>
                <div className="text-base font-extrabold text-white tracking-tight leading-none">
                  finHouse
                </div>
                <div className="text-[10.5px] font-semibold text-blue-200/90 tracking-wide mt-0.5">
                  Long Stays Manager
                </div>
              </div>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-300 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Multi-Tenant Switcher */}
          <div className="mt-4">
            <div className="relative">
              <select
                value={activeOrg.id}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, activeOrgId: e.target.value }))
                }
                className="w-full appearance-none bg-white/10 hover:bg-white/15 border border-white/15 rounded-lg pl-3 pr-8 py-2 text-xs font-semibold text-white outline-none cursor-pointer"
              >
                {state.organizations.map((org) => (
                  <option key={org.id} value={org.id} className="text-slate-900">
                    {org.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-blue-200 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* 4 Core Operational Items Only */}
        <nav className="flex-1 px-3 py-5 space-y-1.5">
          {LEAN_SIDEBAR.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.id;
            const pillCount =
              item.id === "novos_contratos"
                ? onboardingCount
                : item.id === "locacoes"
                  ? activeLeasesCount
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveMenu(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? "bg-white text-[#0F2744] shadow-sm"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-[#2563EB]" : "text-blue-200"
                    }`}
                  />
                  <div className="truncate">
                    <div className="text-[13px] font-bold leading-tight truncate">
                      {item.label}
                    </div>
                    <div
                      className={`text-[10.5px] truncate mt-0.5 ${
                        active ? "text-slate-500" : "text-blue-200/70"
                      }`}
                    >
                      {item.sub}
                    </div>
                  </div>
                </div>
                {pillCount !== null && pillCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                      active
                        ? "bg-[#0F2744] text-white"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    {pillCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-[11px] text-blue-200/80 space-y-2">
          <div className="font-semibold text-white truncate">{activeOrg.legalName}</div>
          <div className="flex items-center justify-between">
            <span>{authUser} · {activeOrg.creci}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 text-blue-200 hover:text-white cursor-pointer"
            >
              <LogOut className="w-3 h-3" /> Sair
            </button>
          </div>
          <Link href="/" className="block text-blue-200/70 hover:text-white underline text-[10.5px]">
            Voltar ao Portal finHouse
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
              <span className="font-semibold text-slate-800">{activeOrg.name}</span>
              <span>/</span>
              <span className="font-bold text-[#0F2744]">{currentNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium ${
                supabaseConnected
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  supabaseConnected ? "bg-emerald-500" : "bg-blue-500"
                }`}
              />
              Direct Data · Assinatura R$ 0 · PIX
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          {activeMenu === "novos_contratos" && (
            <OnboardingKanbanView
              activeOrg={activeOrg}
              cards={state.onboardingCards || []}
              owners={state.owners}
              creditReports={state.creditReports}
              onUpsertCards={(nextCards: OnboardingCard[]) =>
                setState((prev) => ({ ...prev, onboardingCards: nextCards }))
              }
              onUpdateCard={(updatedCard: OnboardingCard) =>
                setState((prev) => ({
                  ...prev,
                  onboardingCards: (prev.onboardingCards || []).map((c) =>
                    c.id === updatedCard.id ? updatedCard : c
                  ),
                }))
              }
              onDeleteCard={(cardId: string) =>
                setState((prev) => ({
                  ...prev,
                  onboardingCards: (prev.onboardingCards || []).filter(
                    (c) => c.id !== cardId
                  ),
                }))
              }
              onAddCreditReport={(report: CreditAnalysisReport) =>
                setState((prev) => ({
                  ...prev,
                  creditReports: [report, ...prev.creditReports],
                }))
              }
              onOpenFullCreditModal={setOpenedReport}
              onActivateLeaseInPortfolio={(
                newLease: LeaseContract,
                initialCharges: RentCharge[],
                initialDoc: LeaseDocumentRecord | null,
                completedCardId: string
              ) => {
                setState((prev) => ({
                  ...prev,
                  leases: [newLease, ...prev.leases],
                  charges: [...initialCharges, ...prev.charges],
                  documents: initialDoc
                    ? [initialDoc, ...(prev.documents || [])]
                    : prev.documents || [],
                  onboardingCards: (prev.onboardingCards || []).filter(
                    (c) => c.id !== completedCardId
                  ),
                }));
                syncToSupabase("create_lease", newLease);
                setActiveMenu("locacoes");
              }}
            />
          )}

          {activeMenu === "locacoes" && (
            <ActivePortfolioView
              activeOrg={activeOrg}
              leases={state.leases}
              charges={state.charges}
              owners={state.owners}
              documents={state.documents || []}
              ipca12m={indices.ipca12m}
              onCreateDirectLease={(newLease, initialCharges) => {
                setState((prev) => ({
                  ...prev,
                  leases: [newLease, ...prev.leases],
                  charges: [...initialCharges, ...prev.charges],
                }));
                syncToSupabase("create_lease", newLease);
              }}
              onUpdateLease={(updatedLease) =>
                setState((prev) => ({
                  ...prev,
                  leases: prev.leases.map((l) =>
                    l.id === updatedLease.id ? updatedLease : l
                  ),
                }))
              }
              onAddCharge={(newCharge) =>
                setState((prev) => ({
                  ...prev,
                  charges: [newCharge, ...prev.charges],
                }))
              }
              onUpdateCharge={(updatedCharge) =>
                setState((prev) => ({
                  ...prev,
                  charges: prev.charges.map((c) =>
                    c.id === updatedCharge.id ? updatedCharge : c
                  ),
                }))
              }
              onDeleteCharge={(chargeId) =>
                setState((prev) => ({
                  ...prev,
                  charges: prev.charges.filter((c) => c.id !== chargeId),
                }))
              }
              onMarkChargePaid={handleMarkChargePaid}
              onAddDocument={(doc) =>
                setState((prev) => ({
                  ...prev,
                  documents: [doc, ...(prev.documents || [])],
                }))
              }
              onDeleteDocument={(docId) =>
                setState((prev) => ({
                  ...prev,
                  documents: (prev.documents || []).filter((d) => d.id !== docId),
                }))
              }
            />
          )}

          {activeMenu === "proprietarios" && (
            <CoreRentalModulesView
              activeModule="proprietarios"
              activeOrg={activeOrg}
              state={state}
              indices={indices}
              onNavigateModule={(mod: SidebarModuleId) => {
                if (mod === "locacoes") setActiveMenu("locacoes");
              }}
              onOpenCreditReportByCpf={() => {}}
              onOpenLeaseDocuments={() => {}}
              onCreateLease={() => {}}
              onApproveLeaseBilling={() => {}}
              onAssignOwnerToLease={() => {}}
              onArchiveLease={() => {}}
              onCreateAsaasCharge={() => {}}
              onMarkChargePaid={() => {}}
              onCreateOwner={(newOwner: PropertyOwner) => {
                setState((prev) => ({
                  ...prev,
                  owners: [newOwner, ...prev.owners],
                }));
                syncToSupabase("create_owner", newOwner);
              }}
              onUpdateOwner={(updatedOwner: PropertyOwner) =>
                setState((prev) => ({
                  ...prev,
                  owners: prev.owners.map((o) =>
                    o.id === updatedOwner.id ? updatedOwner : o
                  ),
                }))
              }
              onExecuteApprovalItem={() => {}}
            />
          )}

          {activeMenu === "configuracoes" && (
            <OperationsModulesView
              activeModule="configuracoes"
              activeOrg={activeOrg}
              state={state}
              partnersStatus={partnersStatus}
              indices={indices}
              onOpenReportModal={setOpenedReport}
              onAddCreditReport={() => {}}
              onAddProperty={() => {}}
              onUpdateLeaseSignature={() => {}}
              onTriggerProtestAction={() => {}}
              onAddAnticipation={() => {}}
              onUpdateOrgSettings={(updatedOrg: OrganizationTenant) =>
                setState((prev) => ({
                  ...prev,
                  organizations: prev.organizations.map((o) =>
                    o.id === updatedOrg.id ? updatedOrg : o
                  ),
                }))
              }
              onAddOrganization={(newOrg: OrganizationTenant) =>
                setState((prev) => ({
                  ...prev,
                  organizations: [...prev.organizations, newOrg],
                  activeOrgId: newOrg.id,
                }))
              }
              onResetDemoData={() => {
                localStorage.removeItem(STORAGE_KEY);
                setState(INITIAL_LONG_STAYS_STATE);
              }}
            />
          )}
        </main>
      </div>

      {/* 13-Page Credit & Background Check Dossier Modal */}
      <CreditDossier13PagesModal
        report={openedReport}
        onClose={() => setOpenedReport(null)}
      />
    </div>
  );
}
