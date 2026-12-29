import { LeaseContract, RentCharge } from "./types";

/**
 * Gera automaticamente todas as parcelas mensais (competencias) de um contrato
 * a partir da data de inicio, prazo em meses e dia de vencimento.
 */
export function generateLeaseInstallments(params: {
  lease: LeaseContract;
  startDateIso: string; // YYYY-MM-DD
  monthsCount: number; // ex: 12, 24, 30
  dueDay: number;
  fixedPixKey: string;
}): RentCharge[] {
  const { lease, startDateIso, dueDay, fixedPixKey } = params;
  const totalMonths = Math.max(1, Math.min(12, Math.round(params.monthsCount || 12)));

  const parts = (startDateIso || "").split("-").map(Number);
  const baseYear = parts[0] || new Date().getFullYear();
  const baseMonthIdx = parts[1] ? parts[1] - 1 : new Date().getMonth();

  const rent = Number(lease.rentAmount) || 0;
  const condo = Number(lease.condominiumAmount) || 0;
  const iptu = Number(lease.iptuAmount) || 0;
  const total = rent + condo + iptu;
  const adminFee = Number(((rent * (lease.adminFeePct || 0)) / 100).toFixed(2));
  const netOwner = Math.max(0, total - adminFee);

  const safeDueDay = Math.max(1, Math.min(28, dueDay || 10));
  const charges: RentCharge[] = [];
  const nowBase = Date.now();

  for (let i = 0; i < totalMonths; i++) {
    // Primeiro vencimento ocorre no mes seguinte ao inicio do contrato
    const dueDateObj = new Date(baseYear, baseMonthIdx + 1 + i, safeDueDay);
    const compMonth = String(dueDateObj.getMonth() + 1).padStart(2, "0");
    const compYear = dueDateObj.getFullYear();
    const competence = `${compMonth}/${compYear}`;
    const dueDate = `${String(dueDateObj.getDate()).padStart(2, "0")}/${compMonth}/${compYear}`;

    charges.push({
      id: `chg-${nowBase}-${i + 1}`,
      organizationId: lease.organizationId,
      leaseId: lease.id,
      tenantName: lease.tenantName,
      tenantCpf: lease.tenantCpf,
      ownerName: lease.ownerName || "",
      propertyAddress: lease.propertyAddress,
      competence,
      dueDate,
      rentAmount: rent,
      condominiumAmount: condo,
      iptuAmount: iptu,
      extraAmount: 0,
      discountAmount: 0,
      fineInterestAmount: 0,
      totalAmount: total,
      adminFeeAmount: adminFee,
      netOwnerAmount: netOwner,
      status: "a_vencer",
      paymentChannel: "PIX",
      asaasPaymentId: `parcela_${i + 1}`,
      invoiceUrl: "",
      pixCopyPaste: fixedPixKey,
      daysOverdue: 0,
      serasaNegativated: false,
      notaryProtested: false,
    });
  }

  return charges;
}
