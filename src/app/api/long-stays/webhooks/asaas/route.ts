import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

/**
 * Webhook Oficial Asaas BaaS para Conciliacao Automatica de Boletos/PIX e Split D+1.
 * Configurar no painel Asaas: POST https://finhousebr.com.br/api/long-stays/webhooks/asaas
 * Header de seguranca: asaas-access-token = process.env.ASAAS_WEBHOOK_TOKEN
 */
export async function POST(req: Request) {
  try {
    const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
    if (expectedToken) {
      const receivedToken = req.headers.get("asaas-access-token");
      if (receivedToken !== expectedToken) {
        return NextResponse.json({ error: "Token de webhook inválido" }, { status: 401 });
      }
    }

    const payload = await req.json();
    const event = payload?.event as string | undefined;
    const payment = payload?.payment;

    const admin = getSupabaseAdmin();
    if (admin && payment?.id) {
      if (event === "PAYMENT_RECEIVED" || event === "PAYMENT_CONFIRMED") {
        await admin
          .from("ls_charges")
          .update({
            status: "paid",
            paid_at: new Date().toISOString(),
            serasa_negativated: false,
          })
          .eq("asaas_payment_id", payment.id);

        await admin
          .from("ls_payouts")
          .update({
            status: "completed",
            paid_at: new Date().toISOString(),
          })
          .eq("charge_id", payment.externalReference || null);
      } else if (event === "PAYMENT_OVERDUE") {
        await admin
          .from("ls_charges")
          .update({ status: "overdue" })
          .eq("asaas_payment_id", payment.id);
      }
    }

    return NextResponse.json({ received: true, event });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Erro no processamento do webhook Asaas" },
      { status: 500 }
    );
  }
}
