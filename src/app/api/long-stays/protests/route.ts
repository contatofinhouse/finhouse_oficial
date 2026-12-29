import { NextResponse } from "next/server";
import { triggerAsaasDunningOrProtest } from "@/lib/long-stays/partners";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { asaasPaymentId, actionType } = body;

    if (!asaasPaymentId || !actionType) {
      return NextResponse.json(
        { error: "Informe o identificador da cobrança e o tipo de medida." },
        { status: 400 }
      );
    }

    const result = await triggerAsaasDunningOrProtest({
      asaasPaymentId,
      actionType: actionType === "cartorio_cenprot" ? "cartorio_cenprot" : "serasa",
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Falha ao acionar medida restritiva." },
      { status: 500 }
    );
  }
}
