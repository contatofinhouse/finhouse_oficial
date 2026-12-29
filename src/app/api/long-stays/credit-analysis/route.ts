import { NextResponse } from "next/server";
import { runPartnerCreditAndBackgroundAnalysis } from "@/lib/long-stays/partners";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      cpf,
      candidateName,
      declaredIncome,
      targetRent,
      propertyLabel,
      organizationId = "org-jl",
      issuedBy = "JL Gestão Imobiliária",
      tier = "completo",
    } = body;

    const cleanCpf = String(cpf || "").replace(/\D/g, "");
    if (cleanCpf.length !== 11) {
      return NextResponse.json(
        { error: "Informe um CPF válido com 11 dígitos." },
        { status: 400 }
      );
    }

    const report = await runPartnerCreditAndBackgroundAnalysis({
      cpf: cleanCpf,
      candidateName,
      declaredIncome: Number(declaredIncome) || 9500,
      targetRent: Number(targetRent) || 2500,
      propertyLabel,
      organizationId,
      issuedBy,
      tier: tier === "prefiltro" ? "prefiltro" : "completo",
    });

    // Persiste no Supabase caso a tabela ls_credit_analyses ja tenha sido migrada
    const admin = getSupabaseAdmin();
    if (admin) {
      try {
        const { data: orgRow } = await admin
          .from("ls_organizations")
          .select("id")
          .eq("slug", "jl-gestao")
          .maybeSingle();

        if (orgRow?.id) {
          await admin.from("ls_credit_analyses").insert({
            organization_id: orgRow.id,
            cpf: cleanCpf,
            candidate_name: report.personalInfo.fullName,
            declared_income: report.declaredIncome,
            target_rent: report.targetRent,
            score: report.financialRestrictions.score,
            score_band: report.financialRestrictions.scoreBand,
            risk_label: report.financialRestrictions.riskDescription,
            decision_status: report.decisionStatus,
            provider_mode: report.providerMode,
            report_payload: report,
            issued_by: report.issuedBy,
          });
        }
      } catch {
        // Silencioso caso a migration ainda nao tenha sido rodada no Supabase
      }
    }

    return NextResponse.json({ report });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Falha ao processar análise de crédito." },
      { status: 500 }
    );
  }
}
