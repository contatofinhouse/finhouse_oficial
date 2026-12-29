import { LongStaysWorkspaceState } from "./types";

/**
 * Estado inicial limpo (sem usuarios, clientes ou contratos mockup).
 * Apenas a organizacao fundadora (JL Gestao Imobiliaria) vem cadastrada
 * para que toda a jornada seja populada de verdade a partir do /jl-form.
 */
export const INITIAL_LONG_STAYS_STATE: LongStaysWorkspaceState = {
  activeOrgId: "org-jl",
  organizations: [
    {
      id: "org-jl",
      slug: "jl-gestao",
      name: "JL Gestão Imobiliária",
      legalName: "Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda",
      cnpj: "48.912.340/0001-82",
      creci: "CRECI-SP 42.810-J",
      email: "phfmarcondes@gmail.com",
      phone: "(11) 95584-2951",
      defaultAdminFeePct: 10,
      lateFinePct: 10,
      monthlyInterestPct: 1,
      asaasWalletId: "5d0baa74-6d28-42da-9ab2-e5e6dabdd67f",
      planTier: "partner_founder",
      activeContractsLimit: 250,
    },
  ],
  owners: [],
  properties: [],
  leases: [],
  charges: [],
  payouts: [],
  approvals: [],
  anticipations: [],
  creditReports: [],
  ledger: [],
  saasInvoices: [],
  documents: [],
  onboardingCards: [],
};
