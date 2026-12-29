import { NextResponse } from "next/server";
import { Resend } from "resend";
import {
  appendAuditLog,
  findEnvelopeBySignToken,
  generateOtpCode,
  getRequestClientInfo,
  hashOtp,
  storeSignerOtp,
} from "@/lib/long-stays/signatures";

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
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
      { error: "Este signatário já assinou o documento." },
      { status: 400 }
    );
  }

  const code = generateOtpCode();
  const otpHash = hashOtp(code, token);
  const expiresAtIso = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await storeSignerOtp({
    envelope: found.envelope,
    signerId: found.signer.id,
    otpHash,
    expiresAtIso,
  });

  const { ip, userAgent } = getRequestClientInfo(req);
  await appendAuditLog({
    envelope: found.envelope,
    signerId: found.signer.id,
    eventType: "otp_sent",
    actorLabel: `${found.signer.name} (${found.signer.email})`,
    ip,
    userAgent,
  });

  let emailDelivered = false;
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const fromEmail =
        process.env.RESEND_FROM_EMAIL || "finHouse Assinaturas <onboarding@resend.dev>";
      const { error } = await resend.emails.send({
        from: fromEmail,
        to: [found.signer.email],
        subject: `Código de verificação para assinatura: ${code}`,
        html: `<div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#0F2744;margin-top:0;">Código de Assinatura Eletrônica</h2>
          <p>Use o código abaixo para confirmar sua identidade e assinar <strong>${found.envelope.title}</strong>:</p>
          <div style="font-size:32px;font-weight:900;letter-spacing:0.2em;text-align:center;padding:16px;background:#f1f5f9;border-radius:8px;color:#0F2744;">${code}</div>
          <p style="font-size:12px;color:#64748b;margin-top:16px;">Válido por 15 minutos. Não compartilhe este código.</p>
        </div>`,
      });
      if (!error) emailDelivered = true;
    } catch {
      emailDelivered = false;
    }
  }

  return NextResponse.json({
    sent: true,
    email: found.signer.email,
    emailDelivered,
    // Retorna preview quando em homologacao local sem dominio Resend verificado
    devOtpPreview: emailDelivered ? undefined : code,
  });
}
