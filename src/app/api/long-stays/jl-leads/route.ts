import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { supabase } from "@/lib/supabase";

export interface JlFormLeadRecord {
  cpf: string;
  nome_completo?: string | null;
  email?: string | null;
  telefone_celular?: string | null;
  profissao?: string | null;
  situacao_profissional?: string | null;
  empresa?: string | null;
  renda_mensal_bruta?: number | string | null;
  estado_civil?: string | null;
  conjuge_nome_completo?: string | null;
  conjuge_renda_mensal_bruta?: number | string | null;
  unidade_pretendida?: string | null;
  quem_vai_morar?: string | null;
  endereco_cidade?: string | null;
  endereco_bairro?: string | null;
  documentos?: Record<string, string> | null;
  status?: string | null;
  updated_at?: string | null;
}

export async function GET() {
  try {
    const client = getSupabaseAdmin() || supabase;
    const usingAdmin = Boolean(getSupabaseAdmin());

    const { data, error } = await client
      .from("leads_jl")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        {
          leads: [],
          usingAdmin,
          error: error.message,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      leads: (data || []) as JlFormLeadRecord[],
      usingAdmin,
      total: data?.length || 0,
    });
  } catch (err: any) {
    return NextResponse.json(
      { leads: [], error: err?.message || "Erro ao buscar fichas do /jl-form." },
      { status: 500 }
    );
  }
}
