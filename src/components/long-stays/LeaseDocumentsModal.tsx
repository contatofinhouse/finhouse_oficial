"use client";

import React, { useState } from "react";
import {
  LeaseContract,
  LeaseDocumentCategory,
  LeaseDocumentRecord,
  OrganizationTenant,
} from "@/lib/long-stays/types";
import {
  Download,
  FileText,
  FolderOpen,
  Plus,
  Send,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

interface Props {
  lease: LeaseContract | null;
  activeOrg: OrganizationTenant;
  documents: LeaseDocumentRecord[];
  onClose: () => void;
  onAddDocument: (doc: LeaseDocumentRecord) => void;
  onDeleteDocument: (docId: string) => void;
  onGoToSignature: () => void;
}

const CATEGORY_LABELS: Record<LeaseDocumentCategory, string> = {
  contrato_locacao: "Contrato de Locação",
  aditivo: "Aditivo Contratual",
  vistoria_entrada: "Vistoria de Entrada",
  vistoria_saida: "Vistoria de Saída",
  seguro_incendio: "Apólice Seguro Incêndio",
  garantia_fianca: "Garantia / Fiador",
  entrega_chaves: "Termo de Entrega de Chaves",
  distrato: "Distrato / Rescisão",
  outro: "Outro Anexo",
};

export default function LeaseDocumentsModal({
  lease,
  activeOrg,
  documents,
  onClose,
  onAddDocument,
  onDeleteDocument,
  onGoToSignature,
}: Props) {
  const [category, setCategory] = useState<LeaseDocumentCategory>("aditivo");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filterCat, setFilterCat] = useState<string>("all");
  const [creatingAditivo, setCreatingAditivo] = useState(false);

  if (!lease) return null;

  const leaseDocs = documents
    .filter((d) => d.leaseId === lease.id)
    .filter((d) => (filterCat === "all" ? true : d.category === filterCat));

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      alert("Selecione um arquivo (PDF, JPG, PNG ou DOCX).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      onAddDocument({
        id: `doc-${Date.now()}`,
        organizationId: activeOrg.id,
        leaseId: lease.id,
        category,
        title: title.trim() || `${CATEGORY_LABELS[category]} - ${selectedFile.name}`,
        fileName: selectedFile.name,
        fileSizeKb: Math.max(1, Math.round(selectedFile.size / 1024)),
        mimeType: selectedFile.type || "application/octet-stream",
        dataUrl,
        notes: notes.trim() || undefined,
        uploadedAt:
          new Date().toLocaleDateString("pt-BR") +
          " às " +
          new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      });
      setTitle("");
      setNotes("");
      setSelectedFile(null);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleGenerateAditivoEnvelope = async () => {
    setCreatingAditivo(true);
    try {
      const aditivoText = [
        "TERMO ADITIVO AO CONTRATO DE LOCAÇÃO RESIDENCIAL",
        "",
        `ADMINISTRADORA: ${activeOrg.legalName}, CNPJ ${activeOrg.cnpj}, ${activeOrg.creci}.`,
        `LOCADOR(A): ${lease.ownerName || activeOrg.legalName}.`,
        `LOCATÁRIO(A): ${lease.tenantName}, CPF ${lease.tenantCpf}.`,
        `IMÓVEL: ${lease.propertyAddress}.`,
        "",
        `CLÁUSULA 1ª - DO OBJETO DO ADITIVO: As partes resolvem aditar o contrato de locação vigente para formalizar: ${
          notes.trim() || "ajuste de cláusula contratual / atualização de valor ou prazo de comum acordo"
        }.`,
        "",
        "CLÁUSULA 2ª - DA RATIFICAÇÃO: Permanecem inalteradas e ratificadas todas as demais cláusulas e condições do instrumento original não expressamente modificadas por este termo.",
        "",
        "CLÁUSULA 3ª - ASSINATURA ELETRÔNICA: As partes reconhecem validade jurídica nos termos da MP nº 2.200-2/2001 e Lei nº 14.063/2020.",
      ].join("\n");

      const res = await fetch("/api/long-stays/signatures/envelopes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId: activeOrg.id,
          leaseId: lease.id,
          title: `Termo Aditivo - ${lease.tenantName}`,
          contractText: aditivoText,
          createdByName: activeOrg.name,
          signers: [
            {
              role: "locatario",
              name: lease.tenantName,
              cpf: lease.tenantCpf,
              email: lease.tenantEmail || "locatario@finhousebr.com.br",
              phone: lease.tenantPhone,
            },
            {
              role: "locador",
              name: lease.ownerName || activeOrg.legalName,
              cpf: activeOrg.cnpj,
              email: activeOrg.email,
              phone: activeOrg.phone,
            },
          ],
        }),
      });
      if (res.ok) {
        onClose();
        onGoToSignature();
      } else {
        alert("Não foi possível gerar o envelope do aditivo.");
      }
    } finally {
      setCreatingAditivo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-6 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#0F2744] text-white px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-blue-200">
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Pasta Digital do Contrato · Documentos e Aditivos</span>
            </div>
            <h3 className="text-base font-bold mt-0.5">
              {lease.tenantName} · {lease.propertyAddress}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 bg-slate-50">
          {/* Upload Form */}
          <form
            onSubmit={handleUpload}
            className="bg-white rounded-xl border border-slate-200 p-5 space-y-3.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-bold text-slate-900 uppercase tracking-wider">
                Anexar Novo Documento ou Aditivo
              </h4>
              <button
                type="button"
                disabled={creatingAditivo}
                onClick={handleGenerateAditivoEnvelope}
                className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0F2744] border border-blue-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {creatingAditivo
                  ? "Gerando Aditivo..."
                  : "Gerar Aditivo para Assinatura Eletrônica"}
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Categoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LeaseDocumentCategory)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Título / Identificação
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Aditivo #01 - Prorrogação 12 meses"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Arquivo (PDF, JPG, PNG, DOCX)
                </label>
                <label className="w-full h-9 px-3 rounded-lg border border-dashed border-slate-400 bg-slate-50 hover:bg-slate-100 flex items-center gap-2 cursor-pointer truncate">
                  <UploadCloud className="w-4 h-4 text-[#0F2744] shrink-0" />
                  <span className="truncate text-slate-700">
                    {selectedFile ? selectedFile.name : "Selecionar arquivo..."}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observação ou resumo do aditivo / laudo (opcional)"
                className="flex-1 min-w-[240px] h-9 px-3 rounded-lg border border-slate-300"
              />
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Salvar na Pasta do Contrato
              </button>
            </div>
          </form>

          {/* Documents List */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                Arquivos Vinculados ({leaseDocs.length})
              </span>
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="all">Todas as categorias</option>
                {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            {leaseDocs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Nenhum documento anexado nesta locação ainda. Suba o contrato assinado, laudos de
                vistoria, apólice de seguro incêndio ou termos aditivos acima.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {leaseDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50/70"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText className="w-3.5 h-3.5 text-[#0F2744]" />
                        <strong className="text-slate-900">{doc.title}</strong>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10.5px] font-semibold">
                          {CATEGORY_LABELS[doc.category]}
                        </span>
                      </div>
                      <div className="text-slate-500 pl-5">
                        {doc.fileName} ({doc.fileSizeKb} KB) · Enviado em {doc.uploadedAt}
                        {doc.notes ? ` · ${doc.notes}` : ""}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={doc.dataUrl}
                        download={doc.fileName}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Baixar
                      </a>
                      <button
                        type="button"
                        onClick={() => onDeleteDocument(doc.id)}
                        className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 text-slate-500 hover:text-red-600 cursor-pointer"
                        title="Excluir documento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
