import { NextResponse } from "next/server";
import { Resend } from "resend";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      toEmail,
      tenantName,
      propertyAddress,
      competence,
      dueDate,
      totalAmount,
      pixKey,
      orgName,
    } = body;

    if (!toEmail || !tenantName) {
      return NextResponse.json(
        { error: "Informe o e-mail e o nome do locatário." },
        { status: 400 }
      );
    }

    const formattedValue = Number(totalAmount || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({
        sent: true,
        mode: "homologation",
        message: "RESEND_API_KEY não configurada. Cobrança preparada em modo teste.",
      });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || `${orgName || "finHouse"} <onboarding@resend.dev>`;

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      subject: `Cobrança de Locação ${competence} · Venc. ${dueDate}`,
      html: `<div style="font-family:Inter,sans-serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="color:#0F2744;margin-top:0;">${orgName || "finHouse Long Stays"}</h2>
        <p>Olá, <strong>${tenantName}</strong>.</p>
        <p>Segue o lembrete da parcela de locação referente a <strong>${propertyAddress || "seu imóvel"}</strong>:</p>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin:16px 0;">
          <p style="margin:4px 0;"><strong>Competência:</strong> ${competence}</p>
          <p style="margin:4px 0;"><strong>Vencimento:</strong> ${dueDate}</p>
          <p style="margin:4px 0;font-size:18px;color:#0F2744;"><strong>Valor: ${formattedValue}</strong></p>
          <p style="margin:12px 0 0;padding-top:10px;border-top:1px solid #e2e8f0;"><strong>Chave PIX para pagamento:</strong><br/><span style="font-family:monospace;font-size:14px;">${pixKey || "-"}</span></p>
        </div>
        <p style="font-size:12px;color:#64748b;">Após realizar o pagamento, encaminhe o comprovante em resposta a este e-mail ou pelo WhatsApp.</p>
      </div>`,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ sent: true, mode: "production" });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro ao enviar cobrança por e-mail." },
      { status: 500 }
    );
  }
}
