export type SidebarModuleId =
  | "novos_contratos"
  | "locacoes"
  | "cobrancas"
  | "repasses"
  | "proprietarios"
  | "aprovacoes"
  | "antecipacao"
  | "protestos"
  | "dimob"
  | "transacoes"
  | "faturas"
  | "analise_ficha"
  | "captacao"
  | "assinatura"
  | "seguros"
  | "configuracoes";

export type OnboardingStage =
  | "ficha_recebida"
  | "em_analise"
  | "contrato"
  | "em_assinatura";

export interface OnboardingCard {
  id: string;
  organizationId: string;
  stage: OnboardingStage;
  source: "jl_form" | "manual";
  candidateName: string;
  candidateDoc: string;
  candidateEmail: string;
  candidatePhone: string;
  declaredIncome: number;
  propertyAddress: string;
  ownerId: string | null;
  ownerName: string | null;
  rentAmount: number;
  condominiumAmount: number;
  iptuAmount: number;
  dueDay: number;
  guaranteeType: LeaseContract["guaranteeType"];
  jlFormDocuments?: Record<string, string>;
  creditReportId?: string;
  creditScore?: number;
  creditBand?: string;
  contractMode: "upload_pdf" | "auto_minuta";
  uploadedPdfName?: string;
  uploadedPdfDataUrl?: string;
  envelopeId?: string;
  createdAt: string;
  updatedAt: string;
}

export type LeaseFilterTab =
  | "todos"
  | "em_dia"
  | "atrasados"
  | "aprovacao_pendente"
  | "lembretes"
  | "sem_proprietarios"
  | "arquivados";

export interface OrganizationTenant {
  id: string;
  slug: string;
  name: string;
  legalName: string;
  cnpj: string;
  creci: string;
  email: string;
  phone: string;
  defaultAdminFeePct: number;
  lateFinePct: number;
  monthlyInterestPct: number;
  asaasWalletId: string;
  pixKey?: string;
  signatureManagerName?: string;
  signatureManagerDoc?: string;
  signatureManagerEmail?: string;
  planTier: "partner_founder" | "saas_growth" | "saas_enterprise";
  activeContractsLimit: number;
}

export interface PropertyOwner {
  id: string;
  organizationId: string;
  name: string;
  personType: "PF" | "PJ";
  document: string;
  email: string;
  phone: string;
  pixKey: string;
  bankLabel: string;
  adminFeePct: number;
  asaasWalletId: string;
  asaasSubaccountStatus: "active" | "pending_kyc";
  propertiesCount: number;
  monthlyGrossRent: number;
}

export interface RentalProperty {
  id: string;
  organizationId: string;
  ownerId: string | null;
  ownerName: string | null;
  title: string;
  propertyType: "Apartamento" | "Casa" | "Conjunto Comercial" | "Studio";
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  cep: string;
  areaM2: number;
  bedrooms: number;
  parkingSpots: number;
  targetRent: number;
  condominiumAmount: number;
  iptuAmount: number;
  occupancyStatus: "locado" | "disponivel" | "em_assinatura";
}

export interface LeaseContract {
  id: string;
  organizationId: string;
  propertyId: string;
  ownerId: string | null;
  ownerName: string | null;
  tenantName: string;
  tenantCpf: string;
  tenantEmail: string;
  tenantPhone: string;
  propertyAddress: string;
  neighborhood: string;
  city: string;
  state: string;
  rentAmount: number;
  condominiumAmount: number;
  iptuAmount: number;
  fireInsuranceAmount: number;
  adminFeePct: number;
  dueDay: number;
  readjustmentIndex: "IPCA" | "IGP-M";
  startDate: string;
  endDate: string;
  monthsRemaining: number;
  nextReadjustmentDate: string;
  readjustmentStatus: "em_dia" | "proximo_30d" | "pendente_aplicacao";
  billingStatus:
    | "em_dia"
    | "pago_pix"
    | "pago_boleto"
    | "atrasado"
    | "aprovacao_pendente";
  daysOverdue?: number;
  guaranteeType:
    | "Seguro Fiança"
    | "Caução 3x"
    | "Fiador com Imóvel"
    | "Título Capitalização";
  guaranteeProvider: string;
  fireInsurancePolicy: string;
  fireInsuranceExpiresAt: string;
  fireInsuranceStatus: "vigente" | "renovacao_30d";
  signatureStatus: "assinado" | "aguardando_assinaturas" | "minuta_pronta";
  zapsignToken?: string;
  zapsignUrl?: string;
  archived: boolean;
  updatedAt: string;
}

export interface RentCharge {
  id: string;
  organizationId: string;
  leaseId: string;
  tenantName: string;
  tenantCpf: string;
  ownerName: string;
  propertyAddress: string;
  competence: string;
  dueDate: string;
  rentAmount: number;
  condominiumAmount: number;
  iptuAmount: number;
  extraAmount: number;
  discountAmount: number;
  fineInterestAmount: number;
  totalAmount: number;
  adminFeeAmount: number;
  netOwnerAmount: number;
  status: "pago" | "a_vencer" | "atrasado" | "aprovacao_pendente" | "protestado";
  paymentChannel: "PIX" | "Boleto Híbrido" | "Aguardando";
  asaasPaymentId: string;
  invoiceUrl: string;
  pixCopyPaste: string;
  paidAt?: string;
  daysOverdue: number;
  serasaNegativated: boolean;
  notaryProtested: boolean;
  protestProtocol?: string;
}

export interface OwnerPayout {
  id: string;
  organizationId: string;
  chargeId: string;
  leaseId: string;
  ownerId: string;
  ownerName: string;
  ownerDocument: string;
  tenantName: string;
  propertyAddress: string;
  competence: string;
  grossAmount: number;
  adminFeePct: number;
  adminFeeAmount: number;
  retainedPassThrough: number;
  netAmount: number;
  asaasWalletId: string;
  asaasTransferId: string;
  status: "concluido_split" | "agendado_d1" | "aguardando_pagamento";
  scheduledDate: string;
  paidAt?: string;
}

export interface ApprovalItem {
  id: string;
  organizationId: string;
  category: "locacao" | "ficha_cpf" | "lancamento_extra" | "reajuste";
  title: string;
  subtitle: string;
  amount: number;
  requestedAt: string;
  referenceId: string;
  status: "pendente" | "aprovado" | "recusado";
}

export interface AnticipationSimulationRequest {
  id: string;
  organizationId: string;
  leaseId: string;
  ownerName: string;
  tenantName: string;
  propertyAddress: string;
  monthlyNetRent: number;
  monthsAnticipated: number;
  grossAnticipated: number;
  monthlyDiscountRatePct: number;
  netReleasedAmount: number;
  status: "liberado" | "em_analise" | "disponivel";
  requestedAt: string;
}

export interface FinancialLedgerEntry {
  id: string;
  organizationId: string;
  date: string;
  type: "entrada_aluguel" | "split_proprietario" | "receita_taxa_adm" | "tarifa_asaas";
  description: string;
  counterparty: string;
  amount: number;
  direction: "credit" | "debit";
  reconciled: boolean;
  asaasRef: string;
}

export interface SaasUsageInvoice {
  id: string;
  organizationId: string;
  competence: string;
  dueDate: string;
  activeLeasesCount: number;
  creditAnalysesCount: number;
  zapsignContractsCount: number;
  asaasSplitsCount: number;
  platformFeeAmount: number;
  bureauConsumptionAmount: number;
  totalAmount: number;
  status: "isento_parceiro_jl" | "pago" | "aberto";
}

// ============================================================================
// Estrutura Completa das 13 Paginas do Relatorio de Credito & Antecedentes
// (Paridade 1:1 com Alude_Analise + BigDataCorp + Assertiva/Quod)
// ============================================================================

export interface JudicialProcessRecord {
  cnjNumber: string;
  type: string;
  courtName: string;
  filingDate: string;
  mainSubject: string;
  classification: "Civel" | "Tributaria" | "Administrativa" | "Previdenciaria" | "Trabalhista" | "Criminal";
  status: "Arquivado" | "Suspenso" | "Ativo" | "Baixado";
  pole: "Autor / Requerente" | "Requerido / Executado" | "Terceiro Interessado";
  partiesInvolved: { name: string; role: string }[];
  removedPartiesCount: number;
}

export interface IrpfHistoryRecord {
  year: string;
  situation: "Restituicao Enviada" | "Imposto A Pagar" | "Declaracao Processada";
  bank: string;
  branch: string;
}

export interface ProfessionalLinkRecord {
  companyName: string;
  cnpj: string;
  sectorCnae: string;
  roleClassification: string;
  startDate: string;
  endDate: string;
}

export interface CorporateQsaRecord {
  companyName: string;
  cnpj: string;
  participationRole: string;
  entryDate: string;
  status: "Ativa" | "Baixada";
}

export interface CreditAnalysisReport {
  id: string;
  organizationId: string;
  verificationCode: string;
  issuedAt: string;
  issuedBy: string; // Ex: "JL Gestão Imobiliária"
  providerMode: "production" | "homologation";
  propertyLabel?: string;
  targetRent: number;
  declaredIncome: number;
  decisionStatus: "aprovado" | "em_analise" | "aprovado_com_garantia" | "reprovado";

  // Pagina 1: Informacoes Pessoais (BigDataCorp basic_data + phones + family)
  personalInfo: {
    cpf: string;
    fullName: string;
    rfbStatus: "Regular" | "Pendente de Regularizacao" | "Suspenso";
    rfbMatchNote: string;
    birthDate: string;
    age: number;
    gender: string;
    nationality: string;
    motherName: string;
    phones: { number: string; type: string; carrier?: string; lastSeen: string }[];
  };

  // Pagina 2: Restricao Financeira (Assertiva / Quod / Boa Vista)
  financialRestrictions: {
    score: number;
    scoreBand: "A" | "B" | "C" | "D" | "E";
    riskDescription: string;
    defaultProbabilityPct: number;
    debtsCount: number;
    debtsTotalAmount: number;
    debtsList: { creditor: string; contract: string; date: string; amount: number }[];
    bouncedChecksCount: number;
    bouncedChecksTotalAmount: number;
    bouncedChecksList: { bank: string; reasonCode: string; date: string }[];
  };

  // Pagina 3: Protestos em Cartorio (CENPROT / IEPTB Nacional)
  protests: {
    totalCount: number;
    totalAmount: number;
    records: {
      notaryOffice: string;
      city: string;
      state: string;
      protestDate: string;
      amount: number;
    }[];
  };

  // Paginas 4 a 7: Antecedentes Judiciais (BigDataCorp processes CNJ)
  judicialRecords: {
    totalFound: number;
    showingCount: number;
    criminalCount: number;
    evictionCount: number;
    civilAndTaxCount: number;
    processes: JudicialProcessRecord[];
  };

  // Pagina 8: Informacoes Financeiras e IRPF (BigDataCorp financial_data)
  financialProfile: {
    estimatedMonthlyIncomeBand: string;
    estimatedMonthlyIncomeMidpoint: number;
    estimatedNetWorthBand: string;
    rentCommitmentPct: number;
    irpfDeclarations: IrpfHistoryRecord[];
  };

  // Pagina 9: Historico Profissional (BigDataCorp profession_data)
  professionalHistory: {
    totalLinks: number;
    records: ProfessionalLinkRecord[];
  };

  // Pagina 10: Relacionamentos Economicos e QSA (BigDataCorp corporate_links)
  economicRelationships: {
    corporateParticipationsCount: number;
    qsaList: CorporateQsaRecord[];
    legalRepresentatives: { entityName: string; document: string; relation: string }[];
  };

  // Pagina 11: Servidores Publicos (BigDataCorp public_servants)
  publicServant: {
    totalPositionsFound: number;
    activePositionsCount: number;
    totalIdentifiedIncome: number;
    currentlyInPublicService: boolean;
    positions: { organ: string; role: string; sphere: string; grossSalary: number }[];
  };

  // Pagina 12: Enderecos Vinculados (BigDataCorp addresses)
  addresses: {
    street: string;
    neighborhood: string;
    city: string;
    state: string;
    cep: string;
    addressType: string;
  }[];
}

export type LeaseDocumentCategory =
  | "contrato_locacao"
  | "aditivo"
  | "vistoria_entrada"
  | "vistoria_saida"
  | "seguro_incendio"
  | "garantia_fianca"
  | "entrega_chaves"
  | "distrato"
  | "outro";

export interface LeaseDocumentRecord {
  id: string;
  organizationId: string;
  leaseId: string;
  category: LeaseDocumentCategory;
  title: string;
  fileName: string;
  fileSizeKb: number;
  mimeType: string;
  dataUrl: string;
  notes?: string;
  uploadedAt: string;
}

export interface LongStaysWorkspaceState {
  organizations: OrganizationTenant[];
  activeOrgId: string;
  owners: PropertyOwner[];
  properties: RentalProperty[];
  leases: LeaseContract[];
  charges: RentCharge[];
  payouts: OwnerPayout[];
  approvals: ApprovalItem[];
  anticipations: AnticipationSimulationRequest[];
  creditReports: CreditAnalysisReport[];
  ledger: FinancialLedgerEntry[];
  saasInvoices: SaasUsageInvoice[];
  documents: LeaseDocumentRecord[];
  onboardingCards?: OnboardingCard[];
}
