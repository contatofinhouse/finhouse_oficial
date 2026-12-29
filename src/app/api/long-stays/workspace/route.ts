import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({
      connected: false,
      reason: "missing_service_role_key",
      message:
        "Adicione SUPABASE_SERVICE_ROLE_KEY no .env.local e na Vercel para ativar leitura e gravação direta nas tabelas ls_* com RLS protegido.",
      counts: null,
    });
  }

  try {
    const [orgsRes, ownersRes, propsRes, leasesRes, chargesRes, payoutsRes, creditsRes] =
      await Promise.all([
        admin.from("ls_organizations").select("*").order("created_at", { ascending: true }),
        admin.from("ls_owners").select("*").order("created_at", { ascending: false }),
        admin.from("ls_properties").select("*").order("created_at", { ascending: false }),
        admin.from("ls_leases").select("*").order("created_at", { ascending: false }),
        admin.from("ls_charges").select("*").order("created_at", { ascending: false }),
        admin.from("ls_payouts").select("*").order("created_at", { ascending: false }),
        admin.from("ls_credit_analyses").select("*").order("created_at", { ascending: false }),
      ]);

    const firstError =
      orgsRes.error ||
      ownersRes.error ||
      propsRes.error ||
      leasesRes.error ||
      chargesRes.error ||
      payoutsRes.error ||
      creditsRes.error;

    if (firstError) {
      return NextResponse.json({
        connected: false,
        reason: "table_error",
        message: firstError.message,
        counts: null,
      });
    }

    return NextResponse.json({
      connected: true,
      counts: {
        organizations: orgsRes.data?.length || 0,
        owners: ownersRes.data?.length || 0,
        properties: propsRes.data?.length || 0,
        leases: leasesRes.data?.length || 0,
        charges: chargesRes.data?.length || 0,
        payouts: payoutsRes.data?.length || 0,
        creditAnalyses: creditsRes.data?.length || 0,
      },
      data: {
        organizations: orgsRes.data || [],
        owners: ownersRes.data || [],
        properties: propsRes.data || [],
        leases: leasesRes.data || [],
        charges: chargesRes.data || [],
        payouts: payoutsRes.data || [],
        creditAnalyses: creditsRes.data || [],
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        connected: false,
        reason: "exception",
        message: err?.message || "Erro ao conectar ao Supabase.",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        persisted: false,
        reason: "missing_service_role_key",
      },
      { status: 200 }
    );
  }

  try {
    const body = await req.json();
    const { action, payload } = body;

    // Resolve UUID real da organizacao no Supabase
    const { data: orgRow } = await admin
      .from("ls_organizations")
      .select("id")
      .eq("slug", payload?.orgSlug || "jl-gestao")
      .maybeSingle();

    const orgUuid = orgRow?.id;
    if (!orgUuid) {
      return NextResponse.json({ persisted: false, reason: "org_not_found" });
    }

    if (action === "create_owner") {
      const { error } = await admin.from("ls_owners").insert({
        organization_id: orgUuid,
        name: payload.name,
        person_type: payload.personType === "PF" ? "PF" : "PJ",
        document: payload.document,
        email: payload.email || null,
        phone: payload.phone || null,
        pix_key: payload.pixKey || null,
        bank_info: payload.bankLabel || null,
        admin_fee_pct: Number(payload.adminFeePct) || 10,
        asaas_wallet_id: payload.asaasWalletId || null,
      });
      return NextResponse.json({ persisted: !error, error: error?.message });
    }

    if (action === "create_property") {
      const { error } = await admin.from("ls_properties").insert({
        organization_id: orgUuid,
        title: payload.title,
        property_type: payload.propertyType || "Apartamento",
        address: payload.address,
        neighborhood: payload.neighborhood || "São Paulo",
        city: payload.city || "São Paulo",
        state: payload.state || "SP",
        cep: payload.cep || null,
        area_m2: Number(payload.areaM2) || null,
        bedrooms: Number(payload.bedrooms) || 1,
        parking_spots: Number(payload.parkingSpots) || 0,
        target_rent: Number(payload.targetRent) || 0,
        condominium_amount: Number(payload.condominiumAmount) || 0,
        iptu_amount: Number(payload.iptuAmount) || 0,
        occupancy_status: payload.occupancyStatus || "disponivel",
      });
      return NextResponse.json({ persisted: !error, error: error?.message });
    }

    if (action === "create_lease") {
      const { error } = await admin.from("ls_leases").insert({
        organization_id: orgUuid,
        tenant_name: payload.tenantName,
        tenant_cpf: payload.tenantCpf,
        tenant_email: payload.tenantEmail || null,
        tenant_phone: payload.tenantPhone || null,
        property_address: payload.propertyAddress,
        rent_amount: Number(payload.rentAmount) || 0,
        condominium_amount: Number(payload.condominiumAmount) || 0,
        iptu_amount: Number(payload.iptuAmount) || 0,
        admin_fee_pct: Number(payload.adminFeePct) || 10,
        due_day: Number(payload.dueDay) || 10,
        readjustment_index: payload.readjustmentIndex || "IPCA",
        start_date: payload.startDate || "2027-01-10",
        end_date: payload.endDate || "2029-07-10",
        next_readjustment_date: payload.nextReadjustmentDate || "2028-01-10",
        guarantee_type: payload.guaranteeType || "Seguro Fiança",
        billing_status: payload.billingStatus || "aprovacao_pendente",
      });
      return NextResponse.json({ persisted: !error, error: error?.message });
    }

    return NextResponse.json({ persisted: false, reason: "unknown_action" });
  } catch (err: any) {
    return NextResponse.json(
      { persisted: false, error: err?.message },
      { status: 500 }
    );
  }
}
