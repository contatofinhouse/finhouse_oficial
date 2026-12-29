import { NextResponse } from "next/server";
import {
  buildBrazilianRentalContractText,
  dispatchContractToZapSign,
} from "@/lib/long-stays/partners";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const contractText = buildBrazilianRentalContractText({
      orgLegalName: body.orgLegalName || "Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda",
      orgCnpj: body.orgCnpj || "48.912.340/0001-82",
      orgCreci: body.orgCreci || "CRECI-SP 42.810-J",
      ownerName: body.ownerName || "Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda",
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

    const zapsign = await dispatchContractToZapSign({
      title: `Contrato de Locação - ${body.tenantName}`,
      tenantName: body.tenantName,
      tenantEmail: body.tenantEmail || "locatario@finhousebr.com.br",
      tenantPhone: body.tenantPhone || "11999999999",
      ownerName: body.ownerName || "Jfc Empreendimentos E Gestao Imobiliaria Spe Ltda",
      ownerEmail: body.ownerEmail || "phfmarcondes@gmail.com",
      contractText,
    });

    return NextResponse.json({
      ...zapsign,
      contractText,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Falha ao enviar contrato para ZapSign." },
      { status: 500 }
    );
  }
}
