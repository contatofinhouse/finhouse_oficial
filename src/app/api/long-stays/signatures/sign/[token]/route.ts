import { NextResponse } from "next/server";
import {
  appendAuditLog,
  findEnvelopeBySignToken,
  getRequestClientInfo,
} from "@/lib/long-stays/signatures";

export async function GET(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await findEnvelopeBySignToken(token);

  if (!found) {
    return NextResponse.json(
      { error: "Link de assinatura inválido ou expirado." },
      { status: 404 }
    );
  }

  const { ip, userAgent } = getRequestClientInfo(req);
  await appendAuditLog({
    envelope: found.envelope,
    signerId: found.signer.id,
    eventType: "document_viewed",
    actorLabel: `${found.signer.name} (${found.signer.role})`,
    ip,
    userAgent,
  });

  return NextResponse.json({
    envelope: {
      id: found.envelope.id,
      title: found.envelope.title,
      contract_text: found.envelope.contract_text,
      contract_pdf_data_url: found.envelope.contract_pdf_data_url || null,
      contract_pdf_filename: found.envelope.contract_pdf_filename || null,
      document_sha256: found.envelope.document_sha256,
      status: found.envelope.status,
      created_at: found.envelope.created_at,
      completed_at: found.envelope.completed_at,
      signers: found.envelope.signers.map((s) => ({
        id: s.id,
        role: s.role,
        name: s.name,
        cpf: s.cpf,
        status: s.status,
        signed_at: s.signed_at,
        signature_type: s.signature_type,
        signature_image_data: s.signature_image_data,
        signed_ip: s.signed_ip,
      })),
      audit_logs: found.envelope.audit_logs,
    },
    signer: {
      id: found.signer.id,
      role: found.signer.role,
      name: found.signer.name,
      cpf: found.signer.cpf,
      email: found.signer.email,
      status: found.signer.status,
      signed_at: found.signer.signed_at,
    },
  });
}
