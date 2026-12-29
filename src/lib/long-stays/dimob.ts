import {
  LeaseContract,
  OrganizationTenant,
  OwnerPayout,
  PropertyOwner,
  RentCharge,
} from "./types";

function padRight(str: string, len: number): string {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .slice(0, len)
    .padEnd(len, " ");
}

function padNum(num: number, len: number): string {
  const cents = Math.round(Math.max(0, num) * 100);
  return String(cents).slice(0, len).padStart(len, "0");
}

export function generateDimobDecContent(params: {
  year: number;
  org: OrganizationTenant;
  leases: LeaseContract[];
  owners: PropertyOwner[];
  charges: RentCharge[];
}): string {
  const cnpjOrg = (params.org.cnpj || "").replace(/\D/g, "").padStart(14, "0");
  const lines: string[] = [];

  // Registro Header DIMOB RFB
  lines.push(`DIMOB${params.year}${cnpjOrg}${padRight(params.org.legalName, 60)}`);

  // Registro R01 - Dados do Declarante (Imobiliaria)
  lines.push(
    `R01${cnpjOrg}${params.year}0${padRight(params.org.legalName, 60)}${padRight(
      "SAO PAULO",
      40
    )}SP`
  );

  // Registros R02 - Locacoes intermediadas no ano-calendario
  params.leases.forEach((lease, index) => {
    const owner = params.owners.find((o) => o.id === lease.ownerId);
    const ownerDoc = (owner?.document || cnpjOrg).replace(/\D/g, "").padStart(14, "0");
    const tenantDoc = lease.tenantCpf.replace(/\D/g, "").padStart(14, "0");
    const monthlyGross = lease.rentAmount;
    const monthlyComm = Number(((monthlyGross * lease.adminFeePct) / 100).toFixed(2));

    let monthlyBlock = "";
    for (let m = 1; m <= 12; m++) {
      monthlyBlock += padNum(monthlyGross, 14) + padNum(monthlyComm, 14) + padNum(0, 14);
    }

    lines.push(
      `R02${cnpjOrg}${params.year}${String(index + 1).padStart(5, "0")}${ownerDoc}${padRight(
        owner?.name || params.org.legalName,
        60
      )}${tenantDoc}${padRight(lease.tenantName, 60)}${padRight(
        lease.propertyAddress,
        60
      )}${monthlyBlock}`
    );
  });

  // Trailer T9
  lines.push(`T9${String(lines.length + 1).padStart(6, "0")}`);
  return lines.join("\r\n");
}

export function triggerDimobFileDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function openPrintableIncomeStatement(params: {
  year: number;
  org: OrganizationTenant;
  owner: PropertyOwner;
  leases: LeaseContract[];
  payouts: OwnerPayout[];
}) {
  const ownerLeases = params.leases.filter((l) => l.ownerId === params.owner.id);
  const annualGross = ownerLeases.reduce((acc, l) => acc + l.rentAmount * 12, 0);
  const annualAdminFee = ownerLeases.reduce(
    (acc, l) => acc + ((l.rentAmount * l.adminFeePct) / 100) * 12,
    0
  );
  const annualNet = annualGross - annualAdminFee;

  const fmt = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Informe de Rendimentos Locatícios ${params.year} - ${params.owner.name}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 24px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f2744; padding-bottom: 16px; margin-bottom: 24px; }
    .title { font-size: 20px; font-weight: 800; color: #0f2744; margin: 0; }
    .sub { font-size: 12px; color: #475569; margin-top: 4px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin-bottom: 18px; }
    .box-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin-bottom: 10px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
    th { text-align: left; background: #f1f5f9; padding: 8px 10px; border-bottom: 1px solid #cbd5e1; font-weight: 700; }
    td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
    .totals { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 16px; }
    .kpi { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; }
    .kpi-lbl { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700; }
    .kpi-val { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px; }
    .ftr { margin-top: 32px; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <p class="title">INFORME ANUAL DE RENDIMENTOS DE ALUGUÉIS</p>
      <p class="sub">Ano-Calendário ${params.year} · Auxiliar para Declaração IRPF / IRPJ e Conciliação DIMOB</p>
    </div>
    <div style="text-align:right">
      <strong style="color:#0f2744;font-size:14px">${params.org.name}</strong>
      <div class="sub">${params.org.cnpj} · ${params.org.creci}</div>
    </div>
  </div>

  <div class="box">
    <div class="box-title">1. Identificação da Administradora / Fonte Declarante DIMOB</div>
    <div class="grid">
      <div><strong>Razão Social:</strong> ${params.org.legalName}</div>
      <div><strong>CNPJ:</strong> ${params.org.cnpj}</div>
    </div>
  </div>

  <div class="box">
    <div class="box-title">2. Beneficiário dos Rendimentos (Proprietário / Locador)</div>
    <div class="grid">
      <div><strong>Nome / Razão Social:</strong> ${params.owner.name}</div>
      <div><strong>CPF / CNPJ:</strong> ${params.owner.document}</div>
      <div><strong>Conta / PIX de Repasse:</strong> ${params.owner.pixKey}</div>
      <div><strong>Subconta Split Asaas:</strong> ${params.owner.asaasWalletId}</div>
    </div>
  </div>

  <div class="box">
    <div class="box-title">3. Contratos e Imóveis Locados no Ano-Calendário ${params.year}</div>
    <table>
      <thead>
        <tr>
          <th>Imóvel</th>
          <th>Locatário (CPF)</th>
          <th>Bruto Anual Est.</th>
          <th>Taxa Adm. Dedutível</th>
          <th>Líquido Repassado</th>
        </tr>
      </thead>
      <tbody>
        ${ownerLeases
          .map((l) => {
            const g = l.rentAmount * 12;
            const fee = ((l.rentAmount * l.adminFeePct) / 100) * 12;
            return `<tr>
              <td>${l.propertyAddress}</td>
              <td>${l.tenantName} (${l.tenantCpf})</td>
              <td>${fmt(g)}</td>
              <td>${fmt(fee)}</td>
              <td><strong>${fmt(g - fee)}</strong></td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>

    <div class="totals">
      <div class="kpi">
        <div class="kpi-lbl">Rendimentos Brutos</div>
        <div class="kpi-val">${fmt(annualGross)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">Taxa de Administração Paga</div>
        <div class="kpi-val">${fmt(annualAdminFee)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-lbl">Rendimento Líquido Tributável</div>
        <div class="kpi-val">${fmt(annualNet)}</div>
      </div>
    </div>
  </div>

  <div class="ftr">
    <span>Emitido por finHouse Long Stays Manager · Autor: ${params.org.name}</span>
    <span>Data de emissão: ${new Date().toLocaleDateString("pt-BR")}</span>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}
