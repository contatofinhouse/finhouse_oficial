import { NextResponse } from "next/server";
import { Resend } from "resend";
import { buildBrazilianRentalContractText } from "@/lib/long-stays/partners";
import {
  createSignatureEnvelopeRecord,
  getRequestClientInfo,
  listSignatureEnvelopes,
  SignerRole,
} from "@/lib/long-stays/signatures";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orgId = searchParams.get("organizationId") || "org-jl";
  const envelopes = await listSignatureEnvelopes(orgId);
  return NextResponse.json({ envelopes });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { ip, userAgent } = getRequestClientInfo(req);

    const contractText =
      body.contractText ||
      buildBrazilianRentalContractText({
        orgLegalName:
          body.orgLegalName || "Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda",
        orgCnpj: body.orgCnpj || "48.912.340/0001-82",
        orgCreci: body.orgCreci || "CRECI-SP 42.810-J",
        ownerName:
          body.ownerName || "Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda",
        tenantName: body.tenantName,
        tenantCpf: body.tenantCpf,
        propertyAddress: body.propertyAddress,
        rentAmount: Number(body.rentAmount) || 0,
        dueDay: Number(body.dueDay) || 10,
        readjustmentIndex: body.readjustmentIndex || "IPCA",
        startDate: body.startDate || "01/01/2027",
        endDate: body.endDate || "01/07/2029",
        guaranteeType: body.guaranteeType || "Seguro Fiança",
      });

    const signersInput: {
      role: SignerRole;
      name: string;
      cpf: string;
      email: string;
      phone?: string;
    }[] = Array.isArray(body.signers) && body.signers.length > 0
      ? body.signers
      : [
          {
            role: "locatario",
            name: body.tenantName || "Locatário",
            cpf: body.tenantCpf || "000.000.000-00",
            email: body.tenantEmail || "locatario@finhousebr.com.br",
            phone: body.tenantPhone || "",
          },
          {
            role: "locador",
            name: body.ownerName || "Proprietário / SPE",
            cpf: body.ownerDocument || body.orgCnpj || "48.912.340/0001-82",
            email: body.ownerEmail || "phfmarcondes@gmail.com",
            phone: body.ownerPhone || "",
          },
        ];

    const envelope = await createSignatureEnvelopeRecord({
      organizationId: body.organizationId || "org-jl",
      leaseId: body.leaseId,
      title: body.title || `Contrato de Locação - ${body.tenantName}`,
      contractText,
      contractPdfDataUrl: body.contractPdfDataUrl || null,
      contractPdfFilename: body.contractPdfFilename || null,
      createdByName: body.createdByName || "JL Gestão Imobiliária",
      ip,
      userAgent,
      signers: signersInput,
    });

    // Dispara convite por e-mail via Resend (quando configurado)
    const origin =
      req.headers.get("origin") ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "https://finhousebr.com.br";

    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const fromEmail =
        process.env.RESEND_FROM_EMAIL || "finHouse Assinaturas <onboarding@resend.dev>";

      await Promise.allSettled(
        envelope.signers.map((signer) => {
          const signUrl = `${origin}/long-stays/assinar/${signer.sign_token}`;
          return resend.emails.send({
            from: fromEmail,
            to: [signer.email],
            subject: `Assinatura pendente: ${envelope.title}`,
            html: `<div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
              <h2 style="color:#0F2744;margin-top:0;">finHouse Assinatura Eletrônica</h2>
              <p>Olá, <strong>${signer.name}</strong>.</p>
              <p>Você recebeu o documento <strong>${envelope.title}</strong> para assinatura eletrônica com validade jurídica (MP nº 2.200-2/2001).</p>
              <p style="margin:24px 0;"><a href="${signUrl}" style="background:#0F2744;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Revisar e Assinar Documento</a></p>
              <p style="font-size:11px;color:#64748b;">Hash SHA-256 do documento: ${envelope.document_sha256}</p>
            </div>`,
          });
        })
      );
    }

    return NextResponse.json({ envelope });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao criar envelope de assinatura." },
      { status: 500 }
    );
  }
}
