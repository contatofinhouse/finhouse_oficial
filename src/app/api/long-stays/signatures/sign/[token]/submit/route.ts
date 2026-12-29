import { NextResponse } from "next/server";
import {
  appendAuditLog,
  finalizeSignerSignature,
  findEnvelopeBySignToken,
  getRequestClientInfo,
  hashOtp,
} from "@/lib/long-stays/signatures";

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const found = await findEnvelopeBySignToken(token);

    if (!found) {
      return NextResponse.json(
        { error: "Link de assinatura inválido." },
        { status: 404 }
      );
    }

    if (found.signer.status === "signed") {
      return NextResponse.json(
        { error: "Este documento já foi assinado por você." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { otpCode, signatureType, signatureImageData, acceptedLegalTerms } = body;

    if (!acceptedLegalTerms) {
      return NextResponse.json(
        { error: "É necessário concordar com os termos de assinatura eletrônica." },
        { status: 400 }
      );
    }

    const cleanOtp = String(otpCode || "").replace(/\D/g, "");
    if (!found.signer.otp_code_hash || !found.signer.otp_expires_at) {
      return NextResponse.json(
        { error: "Solicite o código de verificação antes de assinar." },
        { status: 400 }
      );
    }

    if (new Date(found.signer.otp_expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Código expirado. Solicite um novo código." },
        { status: 400 }
      );
    }

    if (hashOtp(cleanOtp, token) !== found.signer.otp_code_hash) {
      return NextResponse.json(
        { error: "Código de verificação incorreto." },
        { status: 400 }
      );
    }

    if (!signatureImageData) {
      return NextResponse.json(
        { error: "Desenhe ou digite sua assinatura antes de concluir." },
        { status: 400 }
      );
    }

    const { ip, userAgent } = getRequestClientInfo(req);

    await appendAuditLog({
      envelope: found.envelope,
      signerId: found.signer.id,
      eventType: "otp_verified",
      actorLabel: `${found.signer.name} (${found.signer.email})`,
      ip,
      userAgent,
    });

    const result = await finalizeSignerSignature({
      envelope: found.envelope,
      signerId: found.signer.id,
      signatureType: signatureType === "drawn" ? "drawn" : "typed",
      signatureImageData,
      ip,
      userAgent,
    });

    await appendAuditLog({
      envelope: found.envelope,
      signerId: found.signer.id,
      eventType: "document_signed",
      actorLabel: `${found.signer.name} (${found.signer.role})`,
      ip,
      userAgent,
      metadata: {
        document_sha256: found.envelope.document_sha256,
        signature_type: signatureType,
      },
    });

    if (result.envelopeCompleted) {
      await appendAuditLog({
        envelope: found.envelope,
        eventType: "envelope_completed",
        actorLabel: "Sistema finHouse Assinatura Eletrônica",
        ip,
        userAgent,
        metadata: { document_sha256: found.envelope.document_sha256 },
      });
    }

    return NextResponse.json({
      success: true,
      signedAt: result.signedAt,
      envelopeCompleted: result.envelopeCompleted,
      documentSha256: found.envelope.document_sha256,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao registrar assinatura." },
      { status: 500 }
    );
  }
}
