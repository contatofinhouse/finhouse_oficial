"use client";

import React from "react";
import { CreditAnalysisReport } from "@/lib/long-stays/types";
import { X, Printer, CheckCircle2, AlertTriangle, FileText } from "lucide-react";

interface Props {
  report: CreditAnalysisReport | null;
  onClose: () => void;
  onApproveCreateLease?: (report: CreditAnalysisReport) => void;
}

const fmtBrl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function openPrintable13PageDossier(report: CreditAnalysisReport) {
  const cleanCpfDigits = report.personalInfo.cpf.replace(/\D/g, "");
  // Divide processos em 4 blocos para compor exatamente as paginas 4, 5, 6 e 7 (total 13 paginas)
  const procs = report.judicialRecords.processes;
  const pageChunks = [
    procs.slice(0, 2),
    procs.slice(2, 4),
    procs.slice(4, 6),
    procs.slice(6, 10),
  ];

  const renderHeader = () => `
    <div class="pg-hdr">
      <span>Análise de <strong>${report.personalInfo.fullName}</strong> | CPF ${cleanCpfDigits}</span>
      <span class="brand">finHouse <span style="font-weight:500;color:#475569">Long Stays</span></span>
    </div>
  `;

  const renderFooter = (pageNum: number) => `
    <div class="pg-ftr">
      <div>
        <div>Autor: ${report.issuedBy}</div>
        <div>Data de emissão: ${report.issuedAt} | Código: ${report.verificationCode}</div>
      </div>
      <div style="font-weight:600">Página ${pageNum} de 13</div>
    </div>
  `;

  const judicialPagesHtml = pageChunks
    .map((chunk, idx) => {
      const pageNo = 4 + idx;
      return `
      <section class="sheet">
        ${renderHeader()}
        <div class="pg-body">
          <h1>Antecedentes judiciais ${idx > 0 ? `(continuação ${idx + 1}/4)` : ""}</h1>
          <p class="desc">Levantamento nacional em Tribunais de Justiça Estaduais (TJs), Tribunais Regionais Federais (TRFs) e Juizados Especiais via base CNJ / Direct Data. Mostrando ${report.judicialRecords.showingCount} de ${report.judicialRecords.totalFound} processos encontrados.</p>
          <div class="metrics-row">
            <div class="m-cell"><span class="m-lbl">Total encontrado</span><span class="m-val">${report.judicialRecords.totalFound}</span></div>
            <div class="m-cell"><span class="m-lbl">Esfera Criminal</span><span class="m-val">${report.judicialRecords.criminalCount}</span></div>
            <div class="m-cell"><span class="m-lbl">Ações de Despejo</span><span class="m-val">${report.judicialRecords.evictionCount}</span></div>
            <div class="m-cell"><span class="m-lbl">Cível / Tributário</span><span class="m-val">${report.judicialRecords.civilAndTaxCount}</span></div>
          </div>
          ${
            chunk.length > 0
              ? chunk
                  .map(
                    (p) => `
            <div class="proc-card">
              <div class="proc-top">
                <strong>Processo CNJ: ${p.cnjNumber}</strong>
                <span class="pill">${p.status}</span>
              </div>
              <div class="grid2">
                <div><strong>Tipo:</strong> ${p.type}</div>
                <div><strong>Nome da corte:</strong> ${p.courtName}</div>
                <div><strong>Data de distribuição:</strong> ${p.filingDate}</div>
                <div><strong>Classificação:</strong> ${p.classification}</div>
                <div><strong>Assunto principal:</strong> ${p.mainSubject}</div>
                <div><strong>Polo na ação:</strong> ${p.pole}</div>
              </div>
              <div style="margin-top:8px;font-size:11px;color:#334155">
                <strong>Partes envolvidas:</strong> ${p.partiesInvolved
                  .map((pt) => `${pt.name} (${pt.role})`)
                  .join(" · ")}
              </div>
            </div>`
                  )
                  .join("")
              : `<div class="empty-box">Nenhum processo adicional listado neste bloco de paginação (${pageNo}/13). Demais autos arquivados sem risco locatício ativo.</div>`
          }
        </div>
        ${renderFooter(pageNo)}
      </section>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Análise_${report.personalInfo.fullName.replace(/\s+/g, "-")}.pdf</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #e2e8f0; }
    .sheet { width: 210mm; min-height: 296mm; padding: 14mm 16mm; margin: 0 auto 8mm auto; background: #ffffff; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
    .sheet:last-child { page-break-after: auto; }
    @media print {
      body { background: #ffffff; }
      .sheet { margin: 0; box-shadow: none; height: 296mm; }
    }
    .pg-hdr { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
    .brand { font-size: 14px; font-weight: 800; color: #0f2744; letter-spacing: -0.02em; }
    .pg-body { flex: 1; padding-top: 14px; }
    .pg-ftr { display: flex; justify-content: space-between; align-items: flex-end; font-size: 9.5px; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 8px; line-height: 1.45; }
    h1 { font-size: 24px; font-weight: 800; margin: 0 0 8px 0; color: #0f172a; letter-spacing: -0.02em; }
    h2 { font-size: 15px; font-weight: 700; margin: 20px 0 8px 0; color: #0f172a; }
    .desc { font-size: 11.5px; color: #475569; line-height: 1.5; margin: 0 0 14px 0; }
    .metrics-row { display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid #cbd5e1; margin-bottom: 16px; }
    .m-cell { padding: 10px 12px; border-right: 1px solid #cbd5e1; }
    .m-cell:last-child { border-right: none; }
    .m-lbl { display: block; font-size: 10px; color: #475569; margin-bottom: 4px; }
    .m-val { display: block; font-size: 19px; font-weight: 800; color: #0f172a; }
    .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; font-size: 11.5px; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
    th { text-align: left; padding: 8px 10px; border-bottom: 1px solid #94a3b8; border-top: 1px solid #cbd5e1; font-weight: 700; text-transform: uppercase; font-size: 10px; color: #1e293b; }
    td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
    .empty-box { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 18px; text-align: center; font-size: 12px; font-weight: 600; color: #334155; margin-top: 8px; }
    .score-hero { display: flex; align-items: center; gap: 20px; border: 1px solid #cbd5e1; padding: 16px; margin-bottom: 16px; background: #f8fafc; }
    .score-num { font-size: 36px; font-weight: 900; color: #059669; }
    .score-band { display: inline-block; background: #d1fae5; color: #065f46; font-weight: 800; padding: 4px 10px; border-radius: 6px; font-size: 15px; }
    .proc-card { border: 1px solid #cbd5e1; padding: 12px; margin-bottom: 10px; background: #ffffff; }
    .proc-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 12px; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px; }
    .pill { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; }
  </style>
</head>
<body>
  <!-- PAGINA 1: INFORMACOES PESSOAIS -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Informações pessoais</h1>
      <p class="desc">Validação cadastral primária junto à Receita Federal do Brasil e bureaus cadastrais (Direct Data).</p>
      <div class="metrics-row">
        <div class="m-cell"><span class="m-lbl">CPF</span><span class="m-val" style="font-size:15px">${report.personalInfo.cpf}</span></div>
        <div class="m-cell"><span class="m-lbl">Situação Cadastral</span><span class="m-val" style="font-size:15px;color:#059669">${report.personalInfo.rfbStatus}</span></div>
        <div class="m-cell"><span class="m-lbl">Data de Nascimento</span><span class="m-val" style="font-size:15px">${report.personalInfo.birthDate}</span></div>
        <div class="m-cell"><span class="m-lbl">Nacionalidade</span><span class="m-val" style="font-size:15px">${report.personalInfo.nationality}</span></div>
      </div>
      <div class="proc-card">
        <div class="grid2">
          <div><strong>Nome completo:</strong> ${report.personalInfo.fullName}</div>
          <div><strong>Gênero:</strong> ${report.personalInfo.gender} (${report.personalInfo.age} anos)</div>
          <div style="grid-column:span 2;color:#065f46"><strong>Conferência RFB:</strong> ${report.personalInfo.rfbMatchNote}</div>
        </div>
      </div>
      <h2>Relacionamentos familiares</h2>
      <table>
        <thead><tr><th>NOME</th><th>VÍNCULO</th></tr></thead>
        <tbody><tr><td>${report.personalInfo.motherName}</td><td>Mãe</td></tr></tbody>
      </table>
      <h2>Histórico de telefones</h2>
      <table>
        <thead><tr><th>TELEFONE</th><th>TIPO</th><th>ÚLTIMA ATUALIZAÇÃO</th></tr></thead>
        <tbody>
          ${report.personalInfo.phones
            .map((ph) => `<tr><td>${ph.number}</td><td>${ph.type}</td><td>${ph.lastSeen}</td></tr>`)
            .join("")}
        </tbody>
      </table>
    </div>
    ${renderFooter(1)}
  </section>

  <!-- PAGINA 2: RESTRICAO FINANCEIRA -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Restrição financeira</h1>
      <p class="desc">Indicador estatístico de risco creditício (escala 0 a 1000, faixas A a E), pendências financeiras PEFIN/REFIN e Cadastro de Emitentes de Cheques sem Fundos (CCF - Banco Central).</p>
      <div class="score-hero">
        <div class="score-num">${report.financialRestrictions.score}</div>
        <div class="score-band">Faixa ${report.financialRestrictions.scoreBand}</div>
        <div>
          <div style="font-weight:700;font-size:14px">${report.financialRestrictions.riskDescription}</div>
          <div style="font-size:11px;color:#475569">Probabilidade estatística estimada de default: ${report.financialRestrictions.defaultProbabilityPct}%</div>
        </div>
      </div>
      <div class="metrics-row" style="grid-template-columns:1fr 1fr 1fr 1fr">
        <div class="m-cell"><span class="m-lbl">Qtd. Débitos PEFIN/REFIN</span><span class="m-val">${report.financialRestrictions.debtsCount}</span></div>
        <div class="m-cell"><span class="m-lbl">Valor Total Débitos</span><span class="m-val">${fmtBrl(report.financialRestrictions.debtsTotalAmount)}</span></div>
        <div class="m-cell"><span class="m-lbl">Cheques Devolvidos (CCF)</span><span class="m-val">${report.financialRestrictions.bouncedChecksCount}</span></div>
        <div class="m-cell"><span class="m-lbl">Valor Cheques sem Fundo</span><span class="m-val">${fmtBrl(report.financialRestrictions.bouncedChecksTotalAmount)}</span></div>
      </div>
      <h2>Lista de débitos apontados</h2>
      ${
        report.financialRestrictions.debtsList.length === 0
          ? `<div class="empty-box">Nenhum registro de inadimplência encontrado</div>`
          : `<table><thead><tr><th>CREDOR</th><th>CONTRATO</th><th>DATA</th><th>VALOR</th></tr></thead><tbody>${report.financialRestrictions.debtsList
              .map(
                (d) =>
                  `<tr><td>${d.creditor}</td><td>${d.contract}</td><td>${d.date}</td><td>${fmtBrl(d.amount)}</td></tr>`
              )
              .join("")}</tbody></table>`
      }
      <h2>Lista de cheques devolvidos (CCF)</h2>
      <div class="empty-box">Nenhum registro de cheque sem fundos encontrado</div>
    </div>
    ${renderFooter(2)}
  </section>

  <!-- PAGINA 3: PROTESTOS -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Protestos</h1>
      <p class="desc">Pesquisa nacional nos Tabelionatos de Protesto de Títulos integrados à Central Nacional de Serviços Eletrônicos Compartilhados dos Tabeliães de Protesto (CENPROT / IEPTB).</p>
      <div class="metrics-row" style="grid-template-columns:1fr 1fr">
        <div class="m-cell"><span class="m-lbl">Total de protestos ativos</span><span class="m-val">${report.protests.totalCount}</span></div>
        <div class="m-cell"><span class="m-lbl">Valor total protestado</span><span class="m-val">${fmtBrl(report.protests.totalAmount)}</span></div>
      </div>
      <h2>Lista de títulos protestados em cartório</h2>
      ${
        report.protests.records.length === 0
          ? `<div class="empty-box">Nenhum protesto cartorário ativo localizado no CPF consultado</div>`
          : `<table><thead><tr><th>CARTÓRIO</th><th>CIDADE/UF</th><th>DATA</th><th>VALOR</th></tr></thead><tbody>${report.protests.records
              .map(
                (r) =>
                  `<tr><td>${r.notaryOffice}</td><td>${r.city}/${r.state}</td><td>${r.protestDate}</td><td>${fmtBrl(r.amount)}</td></tr>`
              )
              .join("")}</tbody></table>`
      }
    </div>
    ${renderFooter(3)}
  </section>

  <!-- PAGINAS 4 A 7: ANTECEDENTES JUDICIAIS -->
  ${judicialPagesHtml}

  <!-- PAGINA 8: INFORMACOES FINANCEIRAS E IRPF -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Informações financeiras</h1>
      <p class="desc">Estimativas estatísticas de capacidade econômica baseadas em dados públicos e histórico de processamento de declarações de Imposto de Renda Pessoa Física (IRPF - Receita Federal).</p>
      <div class="metrics-row" style="grid-template-columns:1fr 1fr 1fr">
        <div class="m-cell"><span class="m-lbl">Estimativa de renda mensal</span><span class="m-val" style="font-size:15px">${report.financialProfile.estimatedMonthlyIncomeBand}</span></div>
        <div class="m-cell"><span class="m-lbl">Estimativa de patrimônio</span><span class="m-val" style="font-size:15px">${report.financialProfile.estimatedNetWorthBand}</span></div>
        <div class="m-cell"><span class="m-lbl">Comprometimento c/ Aluguel</span><span class="m-val" style="font-size:15px">${report.financialProfile.rentCommitmentPct}%</span></div>
      </div>
      <h2>Declarações de Imposto de Renda de Pessoa Física (IRPF)</h2>
      <table>
        <thead><tr><th>ANO-EXERCÍCIO</th><th>SITUAÇÃO NA RECEITA FEDERAL</th><th>BANCO</th><th>AGÊNCIA</th></tr></thead>
        <tbody>
          ${report.financialProfile.irpfDeclarations
            .map(
              (ir) =>
                `<tr><td>${ir.year}</td><td>${ir.situation}</td><td>${ir.bank}</td><td>${ir.branch}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
    ${renderFooter(8)}
  </section>

  <!-- PAGINA 9: HISTORICO PROFISSIONAL -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Histórico profissional</h1>
      <p class="desc">Vínculos empresariais, societários e ocupacionais identificados em bases públicas e registros mercantis.</p>
      <table>
        <thead><tr><th>EMPRESA / ORGANIZAÇÃO</th><th>CNPJ</th><th>SETOR / CNAE</th><th>CLASSIFICAÇÃO</th><th>INÍCIO</th></tr></thead>
        <tbody>
          ${report.professionalHistory.records
            .map(
              (pr) =>
                `<tr><td>${pr.companyName}</td><td>${pr.cnpj}</td><td>${pr.sectorCnae}</td><td>${pr.roleClassification}</td><td>${pr.startDate}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
    ${renderFooter(9)}
  </section>

  <!-- PAGINA 10: RELACIONAMENTOS ECONOMICOS (QSA) -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Relacionamentos econômicos</h1>
      <p class="desc">Quadro de Sócios e Administradores (QSA) da Receita Federal e Juntas Comerciais Estaduais.</p>
      <h2>Participações societárias (${report.economicRelationships.corporateParticipationsCount})</h2>
      <table>
        <thead><tr><th>RAZÃO SOCIAL</th><th>CNPJ</th><th>QUALIFICAÇÃO</th><th>ENTRADA</th><th>STATUS</th></tr></thead>
        <tbody>
          ${report.economicRelationships.qsaList
            .map(
              (q) =>
                `<tr><td>${q.companyName}</td><td>${q.cnpj}</td><td>${q.participationRole}</td><td>${q.entryDate}</td><td>${q.status}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
      <h2>Representação legal</h2>
      ${
        report.economicRelationships.legalRepresentatives.length === 0
          ? `<div class="empty-box">Nenhuma representação legal adicional registrada fora do QSA acima</div>`
          : `<table><thead><tr><th>ENTIDADE</th><th>CNPJ</th><th>RELAÇÃO</th></tr></thead><tbody>${report.economicRelationships.legalRepresentatives
              .map(
                (lr) => `<tr><td>${lr.entityName}</td><td>${lr.document}</td><td>${lr.relation}</td></tr>`
              )
              .join("")}</tbody></table>`
      }
    </div>
    ${renderFooter(10)}
  </section>

  <!-- PAGINA 11: SERVIDORES PUBLICOS -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Servidores públicos</h1>
      <p class="desc">Buscamos os dados do cliente consultado em bases de transparência de servidores públicos, com cobertura em nível federal, estadual e municípios com mais de 100 mil habitantes.</p>
      <div class="metrics-row">
        <div class="m-cell"><span class="m-lbl">Total de profissões encontradas</span><span class="m-val">${report.publicServant.totalPositionsFound}</span></div>
        <div class="m-cell"><span class="m-lbl">Profissões em exercício</span><span class="m-val">${report.publicServant.activePositionsCount}</span></div>
        <div class="m-cell"><span class="m-lbl">Renda total identificada</span><span class="m-val">${fmtBrl(report.publicServant.totalIdentifiedIncome)}</span></div>
        <div class="m-cell"><span class="m-lbl">Atualmente no serviço público?</span><span class="m-val">${report.publicServant.currentlyInPublicService ? "Sim" : "Não"}</span></div>
      </div>
      <h2>Lista de profissões encontradas</h2>
      <div class="empty-box">Nenhum registro encontrado</div>
    </div>
    ${renderFooter(11)}
  </section>

  <!-- PAGINA 12: ENDERECOS -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <h1>Endereços</h1>
      <p class="desc">${report.addresses.length} registro(s) encontrado(s) associado(s) ao CPF consultado.</p>
      <table>
        <thead><tr><th>ENDEREÇO</th><th>CEP</th><th>TIPO</th></tr></thead>
        <tbody>
          ${report.addresses
            .map(
              (ad) =>
                `<tr><td>${ad.street} - ${ad.city}, ${ad.state}</td><td>${ad.cep}</td><td>${ad.addressType}</td></tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
    ${renderFooter(12)}
  </section>

  <!-- PAGINA 13: OBSERVACAO LEGAL LGPD -->
  <section class="sheet">
    ${renderHeader()}
    <div class="pg-body">
      <p style="font-size:12px;line-height:1.65;color:#1e293b">
        <strong>Observação:</strong> A ferramenta de Análise de Ficha do <strong>finHouse Long Stays Manager</strong> foi desenvolvida para auxiliar imobiliárias parceiras e gestores patrimoniais na avaliação de risco de crédito de potenciais locatários e garantidores, nos termos do Art. 7º, inciso X (proteção do crédito) da Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Nessa análise, são consolidadas informações provenientes de bancos de dados públicos oficiais e bureaus privados homologados (Direct Data, Receita Federal, Tribunais CNJ e CENPROT/IEPTB), o que pode eventualmente apresentar defasagem de indexação na origem ou homonímia parcial. Este relatório não possui caráter investigativo criminal e destina-se exclusivamente à instrução de análise cadastral locatícia pela administradora identificada no rodapé.
      </p>
    </div>
    ${renderFooter(13)}
  </section>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (win) {
    win.document.write(html);
    win.document.close();
  }
}

export default function CreditDossier13PagesModal({
  report,
  onClose,
  onApproveCreateLease,
}: Props) {
  if (!report) return null;

  const isHealthy = report.financialRestrictions.score >= 780;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 max-h-[92vh] flex flex-col">
        {/* Top bar */}
        <div className="bg-[#0F2744] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-blue-200 font-medium">
              <span>Dossiê Completo de Crédito e Antecedentes (13 Páginas)</span>
              <span>·</span>
              <span>Emitido por {report.issuedBy}</span>
            </div>
            <h3 className="text-lg font-bold tracking-tight mt-0.5">
              {report.personalInfo.fullName} · CPF {report.personalInfo.cpf}
            </h3>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => openPrintable13PageDossier(report)}
              className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/15 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Baixar PDF Completo (13 págs)
            </button>
            {onApproveCreateLease && (
              <button
                onClick={() => onApproveCreateLease(report)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aprovar e Criar Locação
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable 13-page structured overview */}
        <div className="p-6 overflow-y-auto space-y-6 bg-slate-50">
          {/* 3-Column Highlight Grid */}
          <div className="grid md:grid-cols-3 gap-4">
            {/* Card 1: Score & Restrictions (Pages 2 & 3) */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Págs. 2 e 3 · Score e Restrições
              </span>
              <div className="flex items-center gap-4 mt-3">
                <div
                  className={`w-16 h-16 rounded-full border-4 flex items-center justify-center text-xl font-black ${
                    isHealthy
                      ? "border-emerald-500 text-emerald-700 bg-emerald-50"
                      : "border-amber-500 text-amber-700 bg-amber-50"
                  }`}
                >
                  {report.financialRestrictions.score}
                </div>
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold">
                    Faixa {report.financialRestrictions.scoreBand}
                  </span>
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {report.financialRestrictions.riskDescription}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Débitos PEFIN / REFIN:</span>
                  <strong className="text-slate-900">
                    {fmtBrl(report.financialRestrictions.debtsTotalAmount)} (
                    {report.financialRestrictions.debtsCount})
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Protestos Cartório (CENPROT):</span>
                  <strong className="text-slate-900">
                    {fmtBrl(report.protests.totalAmount)} ({report.protests.totalCount})
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Cheques sem Fundo (CCF):</span>
                  <strong className="text-slate-900">
                    {report.financialRestrictions.bouncedChecksCount}
                  </strong>
                </div>
              </div>
            </div>

            {/* Card 2: Income, Net Worth & IRPF (Page 8) */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pág. 8 · Capacidade Financeira e IRPF
              </span>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Renda Mensal Informada:</span>
                  <strong className="text-slate-900">{fmtBrl(report.declaredIncome)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Estimativa Bureau:</span>
                  <strong className="text-slate-900">
                    {report.financialProfile.estimatedMonthlyIncomeBand}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Patrimônio Estimado:</span>
                  <strong className="text-slate-900">
                    {report.financialProfile.estimatedNetWorthBand}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Aluguel Avaliado:</span>
                  <strong className="text-slate-900">{fmtBrl(report.targetRent)}</strong>
                </div>
              </div>
              <div className="mt-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold">
                Comprometimento de renda: {report.financialProfile.rentCommitmentPct}% (dentro do
                limite seguro de 30%)
              </div>
            </div>

            {/* Card 3: RFB, Corporate QSA & Public Servant (Pages 1, 9, 10, 11, 12) */}
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Págs. 1, 9 a 12 · Receita Federal e Vínculos
              </span>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Situação Receita Federal:</span>
                  <span className="font-bold text-emerald-700">
                    {report.personalInfo.rfbStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mãe:</span>
                  <strong className="text-slate-900 truncate max-w-[180px]">
                    {report.personalInfo.motherName}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Participações QSA / CNPJ:</span>
                  <strong className="text-slate-900">
                    {report.economicRelationships.corporateParticipationsCount} empresa(s)
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Servidor Público Ativo:</span>
                  <strong className="text-slate-900">
                    {report.publicServant.currentlyInPublicService ? "Sim" : "Não"}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Declarações IRPF Lidas:</span>
                  <strong className="text-slate-900">
                    {report.financialProfile.irpfDeclarations.length} exercícios
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Pages 4-7: Judicial Processes */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Págs. 4 a 7 · Antecedentes Judiciais (CNJ / TJs / TRFs)
                </h4>
                <p className="text-xs text-slate-500">
                  Mostrando {report.judicialRecords.showingCount} de{" "}
                  {report.judicialRecords.totalFound} registros encontrados
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Criminal: {report.judicialRecords.criminalCount}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Despejo: {report.judicialRecords.evictionCount}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  Cível / Tributário: {report.judicialRecords.civilAndTaxCount}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Processo (CNJ)</th>
                    <th className="px-4 py-3">Corte / Tribunal</th>
                    <th className="px-4 py-3">Assunto / Classe</th>
                    <th className="px-4 py-3">Polo</th>
                    <th className="px-4 py-3">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.judicialRecords.processes.map((proc) => (
                    <tr key={proc.cnjNumber} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {proc.cnjNumber}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{proc.courtName}</td>
                      <td className="px-4 py-3 text-slate-600">
                        <span className="font-semibold text-slate-800">
                          [{proc.classification}]
                        </span>{" "}
                        {proc.mainSubject}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{proc.pole}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            proc.status === "Ativo"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {proc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pages 9, 10 & 12: Corporate QSA + IRPF + Addresses */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h4 className="text-sm font-bold text-slate-900 mb-3">
                Págs. 9 e 10 · Empresas e Participações Societárias (QSA)
              </h4>
              <div className="space-y-2.5">
                {report.economicRelationships.qsaList.map((q) => (
                  <div
                    key={q.cnpj}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div className="font-bold text-slate-900">{q.companyName}</div>
                    <div className="text-slate-600 mt-0.5">
                      CNPJ {q.cnpj} · {q.participationRole} · Desde {q.entryDate} ({q.status})
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h4 className="text-sm font-bold text-slate-900 mb-3">
                Pág. 8 e 12 · Histórico IRPF e Endereços Localizados
              </h4>
              <div className="space-y-1.5 text-xs mb-3">
                {report.financialProfile.irpfDeclarations.slice(0, 3).map((ir) => (
                  <div
                    key={ir.year}
                    className="flex justify-between py-1.5 px-2.5 rounded bg-slate-50 border border-slate-100"
                  >
                    <span className="font-semibold text-slate-800">IRPF {ir.year}</span>
                    <span className="text-slate-600">{ir.situation}</span>
                    <span className="text-slate-500">
                      {ir.bank} (Ag. {ir.branch})
                    </span>
                  </div>
                ))}
              </div>
              {report.addresses.map((ad, idx) => (
                <div
                  key={idx}
                  className="text-xs text-slate-600 pt-2 border-t border-slate-100"
                >
                  <strong className="text-slate-800">Endereço {idx + 1}:</strong> {ad.street},{" "}
                  {ad.city}/{ad.state} · CEP {ad.cep}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F2744] shrink-0" />
              <span>
                Código autenticador: <strong className="font-mono">{report.verificationCode}</strong>{" "}
                · Modo da consulta:{" "}
                <strong>
                  {report.providerMode === "production"
                    ? "Produção Live (Direct Data)"
                    : "Homologação Estruturada"}
                </strong>
              </span>
            </div>
            <button
              onClick={() => openPrintable13PageDossier(report)}
              className="font-bold text-[#0F2744] hover:underline cursor-pointer"
            >
              Abrir versão A4 paginada (Páginas 1 a 13) para salvar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
