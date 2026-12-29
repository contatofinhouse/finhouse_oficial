"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import {
  CheckCircle2,
  Loader2,
  PenTool,
  Printer,
  ShieldCheck,
  Type,
} from "lucide-react";
import {
  openPrintableSignedContractPdf,
  PrintableEnvelopeData,
} from "@/components/long-stays/SignatureAuditPdf";

export default function SignDocumentPage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<PrintableEnvelopeData | null>(null);
  const [signer, setSigner] = useState<any>(null);

  // OTP state
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");

  // Signature state
  const [docExpanded, setDocExpanded] = useState(false);
  const [sigMode, setSigMode] = useState<"drawn" | "typed">("drawn");
  const [typedName, setTypedName] = useState("");
  const [hasDrawn, setHasDrawn] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [signedSuccess, setSignedSuccess] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const loadDocument = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/long-stays/signatures/sign/${encodeURIComponent(token)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Link inválido.");
      setEnvelope(data.envelope);
      setSigner(data.signer);
      setTypedName(data.signer?.name || "");
      if (data.signer?.status === "signed") {
        setSignedSuccess(true);
      }
    } catch (err: any) {
      setError(err?.message || "Erro ao carregar documento.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadDocument();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Canvas drawing handlers
  const getPoint = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0F2744";
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasDrawn(false);
    }
  };

  const buildTypedSignatureDataUrl = (text: string): string => {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 120;
    const ctx = c.getContext("2d");
    if (!ctx) return "";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#0F2744";
    ctx.font = 'italic 36px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text || signer?.name || "Assinatura", c.width / 2, c.height / 2);
    return c.toDataURL("image/png");
  };

  const handleSendOtp = async () => {
    setSendingOtp(true);
    setSubmitError(null);
    try {
      const res = await fetch(
        `/api/long-stays/signatures/sign/${encodeURIComponent(token)}/otp`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao enviar código.");
      setOtpSent(true);
      if (data.devOtpPreview) setDevOtpPreview(data.devOtpPreview);
    } catch (err: any) {
      setSubmitError(err?.message || "Erro ao enviar código.");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmitSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    let signatureImageData = "";
    if (sigMode === "drawn") {
      if (!hasDrawn || !canvasRef.current) {
        setSubmitError("Desenhe sua assinatura no quadro antes de confirmar.");
        return;
      }
      signatureImageData = canvasRef.current.toDataURL("image/png");
    } else {
      signatureImageData = buildTypedSignatureDataUrl(typedName);
    }

    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/long-stays/signatures/sign/${encodeURIComponent(token)}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            otpCode,
            signatureType: sigMode,
            signatureImageData,
            acceptedLegalTerms: acceptedTerms,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao concluir assinatura.");
      setSignedSuccess(true);
      await loadDocument();
    } catch (err: any) {
      setSubmitError(err?.message || "Erro ao assinar.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-700">
          <Loader2 className="w-5 h-5 animate-spin text-[#0F2744]" />
          Carregando documento seguro para assinatura...
        </div>
      </div>
    );
  }

  if (error || !envelope || !signer) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Link indisponível</h1>
          <p className="text-sm text-slate-600">{error || "Documento não encontrado."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top brand bar */}
        <div className="bg-[#0F2744] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="finHouse"
              width={32}
              height={32}
              className="rounded-lg bg-white p-0.5"
            />
            <div>
              <div className="text-sm font-extrabold tracking-tight">
                finHouse Assinatura Eletrônica
              </div>
              <div className="text-xs text-blue-200">{envelope.title}</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] bg-white/10 border border-white/15 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            MP 2.200-2/2001 · Lei 14.063/2020
          </span>
        </div>

        {/* Integrity hash bar */}
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>
            Signatário: <strong className="text-slate-900">{signer.name}</strong> (CPF{" "}
            {signer.cpf})
          </span>
          <span className="font-mono text-slate-500 truncate max-w-[320px]">
            SHA-256: {envelope.document_sha256}
          </span>
        </div>

        {/* Contract text or uploaded PDF */}
        <div
          id="documento-contrato"
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {envelope.contract_pdf_data_url
                  ? `Documento Original (${envelope.contract_pdf_filename || "contrato.pdf"})`
                  : "Documento do Contrato"}
              </h2>
              <p className="text-[11px] text-slate-500">
                Envio e rastreio exclusivamente por e-mail verificado.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDocExpanded((prev) => !prev)}
                className="px-3.5 py-2 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-bold cursor-pointer"
              >
                {docExpanded ? "Recolher Documento" : "Visualizar Documento"}
              </button>
              {envelope.contract_pdf_data_url && (
                <a
                  href={envelope.contract_pdf_data_url}
                  download={envelope.contract_pdf_filename || "contrato.pdf"}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
                >
                  Baixar PDF
                </a>
              )}
            </div>
          </div>
          {docExpanded && (
            envelope.contract_pdf_data_url ? (
              <iframe
                src={envelope.contract_pdf_data_url}
                title={envelope.title}
                className="w-full h-[520px] rounded-xl border border-slate-200 bg-slate-50"
              />
            ) : (
              <pre className="text-xs sm:text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-[420px] overflow-y-auto pr-2 border border-slate-100 rounded-xl p-4 bg-slate-50">
                {envelope.contract_text}
              </pre>
            )
          )}
        </div>

        {/* Signing card OR Completed state */}
        {signedSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <div>
              <h2 className="text-lg font-extrabold text-emerald-900">
                Assinatura registrada com sucesso
              </h2>
              <p className="text-xs text-emerald-800 mt-1">
                Sua assinatura, IP, data/hora e verificação por OTP foram gravados na trilha de
                auditoria junto ao hash SHA-256 do documento.
              </p>
            </div>
            <button
              onClick={() => openPrintableSignedContractPdf(envelope)}
              className="px-5 py-2.5 rounded-xl bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Baixar / Imprimir PDF com Trilha de Auditoria
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitSignature}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xs"
          >
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Confirmar Identidade e Assinar
            </h2>

            {submitError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {submitError}
              </div>
            )}

            {/* Step 1: OTP */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-700">
                  <strong>Passo 1:</strong> Confirme seu e-mail (<strong>{signer.email}</strong>)
                  com um código de 6 dígitos.
                </div>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp}
                  className="px-3.5 py-2 rounded-lg bg-[#0F2744] hover:bg-[#173963] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {sendingOtp
                    ? "Enviando..."
                    : otpSent
                      ? "Reenviar Código"
                      : "Enviar Código de Verificação"}
                </button>
              </div>
              {devOtpPreview && (
                <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Modo de teste local (e-mail externo não entregue): use o código{" "}
                  <strong className="font-mono text-sm">{devOtpPreview}</strong>
                </div>
              )}
              {otpSent && (
                <input
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Digite o código de 6 dígitos"
                  className="w-full sm:w-56 h-10 px-3 rounded-lg border border-slate-300 bg-white font-mono text-sm tracking-widest text-center"
                />
              )}
            </div>

            {/* Step 2: Signature pad */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Passo 2: Sua Assinatura
                </span>
                <div className="flex gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSigMode("drawn")}
                    className={`px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      sigMode === "drawn"
                        ? "bg-blue-50 border-[#2563EB] text-[#0F2744]"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" /> Desenhar
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("typed")}
                    className={`px-3 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      sigMode === "typed"
                        ? "bg-blue-50 border-[#2563EB] text-[#0F2744]"
                        : "bg-white border-slate-200 text-slate-600"
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" /> Digitar
                  </button>
                </div>
              </div>

              {sigMode === "drawn" ? (
                <div className="space-y-2">
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={160}
                    onMouseDown={startDraw}
                    onMouseMove={moveDraw}
                    onMouseUp={endDraw}
                    onMouseLeave={endDraw}
                    onTouchStart={startDraw}
                    onTouchMove={moveDraw}
                    onTouchEnd={endDraw}
                    className="w-full h-[150px] border-2 border-dashed border-slate-300 rounded-xl bg-white touch-none cursor-crosshair"
                  />
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                  >
                    Limpar assinatura
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    value={typedName}
                    onChange={(e) => setTypedName(e.target.value)}
                    placeholder="Seu nome completo"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                  <div className="h-[110px] border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-center px-4">
                    <span className="font-serif italic text-3xl text-[#0F2744]">
                      {typedName || signer.name}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Legal consent */}
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#0F2744]"
              />
              <span>
                Declaro que li integralmente o documento acima e concordo em assiná-lo
                eletronicamente com validade jurídica (MP nº 2.200-2/2001, art. 10, § 2º e Lei nº
                14.063/2020), autorizando o registro do meu IP, data/hora e código OTP na trilha de
                auditoria.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting || !otpSent}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              {submitting
                ? "Registrando Aprovação e Assinatura..."
                : "Aprovar Documento e Assinar"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
