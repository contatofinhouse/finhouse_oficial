import { NextResponse } from "next/server";
import { createAsaasSplitCharge } from "@/lib/long-stays/partners";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      tenantName,
      tenantCpf,
      tenantEmail,
      dueDateIso,
      totalAmount,
      adminFeeAmount,
      netOwnerAmount,
      ownerAsaasWalletId,
      description,
    } = body;

    if (!tenantName || !tenantCpf || !totalAmount) {
      return NextResponse.json(
        { error: "Dados obrigatórios ausentes para emissão de cobrança Asaas." },
        { status: 400 }
      );
    }

    const result = await createAsaasSplitCharge({
      tenantName,
      tenantCpf,
      tenantEmail,
      dueDateIso: dueDateIso || new Date().toISOString().slice(0, 10),
      totalAmount: Number(totalAmount),
      adminFeeAmount: Number(adminFeeAmount || 0),
      netOwnerAmount: Number(netOwnerAmount || totalAmount),
      ownerAsaasWalletId,
      description: description || "Aluguel e Encargos - finHouse Long Stays Manager",
    });

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Falha ao emitir cobrança via Asaas." },
      { status: 500 }
    );
  }
}
