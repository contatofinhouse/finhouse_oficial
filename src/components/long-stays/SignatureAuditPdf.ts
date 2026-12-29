export interface PrintableEnvelopeData {
  id: string;
  title: string;
  contract_text: string;
  contract_pdf_data_url?: string | null;
  contract_pdf_filename?: string | null;
  document_sha256: string;
  status: string;
  created_at: string;
  completed_at?: string | null;
  signers: {
    id: string;
    role: string;
    name: string;
    cpf: string;
    email?: string;
    phone?: string | null;
    sign_token?: string;
    status: string;
    signed_at?: string | null;
    signature_type?: string | null;
    signature_image_data?: string | null;
    signed_ip?: string | null;
  }[];
  audit_logs: {
    id: string;
    event_type: string;
    actor_label: string;
    ip_address?: string | null;
    user_agent?: string | null;
    created_at: string;
  }[];
}

const EVENT_LABELS: Record<string, string> = {
  envelope_created: "Envelope criado e hash SHA-256 gerado",
  document_viewed: "Documento visualizado pelo signatário",
  otp_sent: "Código de verificação (OTP) enviado",
  otp_verified: "Identidade verificada por OTP",
  document_signed: "Documento assinado eletronicamente",
  envelope_completed: "Todas as assinaturas concluídas",
};

const ROLE_LABELS: Record<string, string> = {
  locatario: "Locatário(a)",
  locador: "Locador(a) / Proprietário(a)",
  fiador: "Fiador(a)",
  testemunha: "Testemunha",
};

export function openPrintableSignedContractPdf(envelope: PrintableEnvelopeData) {
  const fmtDate = (iso?: string | null) => {
    if (!iso) return "-";
    const d = new Date(iso);
    return `${d.toLocaleDateString("pt-BR")} às ${d.toLocaleTimeString("pt-BR")}`;
  };

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${envelope.title} - Assinado</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 0; line-height: 1.55; }
    .hdr { border-bottom: 2px solid #0f2744; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .brand { font-size: 18px; font-weight: 900; color: #0f2744; }
    .sub { font-size: 11px; color: #475569; }
    .contract-body { font-size: 12.5px; white-space: pre-wrap; margin-bottom: 28px; }
    .page-break { page-break-before: always; }
    h2 { font-size: 15px; font-weight: 800; color: #0f2744; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-top: 24px; }
    .hash-box { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 10px 12px; border-radius: 6px; font-family: monospace; font-size: 10.5px; word-break: break-all; margin-bottom: 16px; }
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 14px; }
    .sig-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; background: #ffffff; }
    .sig-img { height: 64px; display: flex; align-items: center; justify-content: center; border-bottom: 1px solid #e2e8f0; margin-bottom: 8px; }
    .sig-img img { max-height: 58px; max-width: 100%; }
    .sig-meta { font-size: 11px; color: #334155; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5px; margin-top: 10px; }
    th { text-align: left; background: #f1f5f9; padding: 7px 8px; border-bottom: 1px solid #94a3b8; }
    td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .legal { font-size: 10px; color: #475569; margin-top: 20px; border-top: 1px solid #cbd5e1; padding-top: 10px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="brand">finHouse Long Stays Manager</div>
      <div class="sub">Instrumento Contratual com Assinatura Eletrônica Própria</div>
    </div>
    <div style="text-align:right;font-size:10.5px;color:#475569">
      Envelope ID: <strong>${envelope.id.slice(0, 8)}...</strong><br/>
      Status: <strong>${envelope.status === "completed" ? "CONCLUÍDO" : "EM ASSINATURA"}</strong>
    </div>
  </div>

  <div class="contract-body">${envelope.contract_text.replace(/</g, "&lt;")}</div>

  <div class="page-break"></div>

  <div class="hdr">
    <div>
      <div class="brand">Certificado de Assinatura Eletrônica e Trilha de Auditoria</div>
      <div class="sub">${envelope.title}</div>
    </div>
    <div style="text-align:right;font-size:10.5px;color:#475569">
      Emissão: ${fmtDate(new Date().toISOString())}
    </div>
  </div>

  <div style="font-size:11px;font-weight:700;margin-bottom:4px;">Hash SHA-256 de Integridade do Documento Original</div>
  <div class="hash-box">${envelope.document_sha256}</div>

  <h2>1. Signatários e Evidências de Assinatura</h2>
  <div class="sig-grid">
    ${envelope.signers
      .map(
        (s) => `
      <div class="sig-card">
        <div class="sig-img">
          ${
            s.signature_image_data
              ? `<img src="${s.signature_image_data}" alt="Assinatura de ${s.name}" />`
              : `<span style="color:#94a3b8;font-size:11px">Pendente de assinatura</span>`
          }
        </div>
        <div class="sig-meta">
          <strong>${s.name}</strong><br/>
          Papel: ${ROLE_LABELS[s.role] || s.role}<br/>
          CPF/CNPJ: ${s.cpf}<br/>
          Status: <strong>${s.status === "signed" ? "ASSINADO" : "PENDENTE"}</strong><br/>
          ${
            s.status === "signed"
              ? `Data/Hora: ${fmtDate(s.signed_at)}<br/>IP: ${s.signed_ip || "-"}`
              : ""
          }
        </div>
      </div>`
      )
      .join("")}
  </div>

  <h2>2. Trilha de Auditoria Cronológica</h2>
  <table>
    <thead>
      <tr>
        <th style="width:135px">Data / Hora</th>
        <th>Evento</th>
        <th>Ator</th>
        <th>Endereço IP</th>
      </tr>
    </thead>
    <tbody>
      ${envelope.audit_logs
        .map(
          (log) => `
        <tr>
          <td>${fmtDate(log.created_at)}</td>
          <td>${EVENT_LABELS[log.event_type] || log.event_type}</td>
          <td>${log.actor_label}</td>
          <td>${log.ip_address || "-"}</td>
        </tr>`
        )
        .join("")}
    </tbody>
  </table>

  <div class="legal">
    <strong>Validade Jurídica:</strong> Este documento foi assinado eletronicamente com registro de autoria, integridade (hash SHA-256), autenticação via código único (OTP), endereço IP e carimbo de data/hora, possuindo plena validade jurídica e eficácia executiva nos termos da Medida Provisória nº 2.200-2/2001 (art. 10, § 2º) e da Lei nº 14.063/2020. Qualquer alteração posterior invalida o hash SHA-256 acima.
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
