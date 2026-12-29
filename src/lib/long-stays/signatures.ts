import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export type SignerRole = "locatario" | "locador" | "fiador" | "testemunha";

export interface SignatureSigner {
  id: string;
  envelope_id: string;
  role: SignerRole;
  name: string;
  cpf: string;
  email: string;
  phone?: string | null;
  sign_token: string;
  status: "pending" | "signed";
  otp_code_hash?: string | null;
  otp_expires_at?: string | null;
  otp_verified_at?: string | null;
  signature_type?: "drawn" | "typed" | null;
  signature_image_data?: string | null;
  signed_ip?: string | null;
  signed_user_agent?: string | null;
  signed_at?: string | null;
  created_at: string;
}

export interface SignatureAuditLog {
  id: string;
  envelope_id: string;
  signer_id?: string | null;
  event_type: string;
  actor_label: string;
  ip_address?: string | null;
  user_agent?: string | null;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface SignatureEnvelope {
  id: string;
  organization_id: string;
  lease_id?: string | null;
  title: string;
  contract_text: string;
  contract_pdf_data_url?: string | null;
  contract_pdf_filename?: string | null;
  document_sha256: string;
  status: "pending" | "completed" | "cancelled";
  created_by_name?: string | null;
  created_at: string;
  completed_at?: string | null;
  signers: SignatureSigner[];
  audit_logs: SignatureAuditLog[];
  storage_mode: "supabase" | "memory_fallback";
}

// Memoria de fallback caso as tabelas de assinatura ou SUPABASE_SERVICE_ROLE_KEY ainda nao estejam ativas
const globalForSig = globalThis as unknown as {
  __finhouseSigEnvelopes?: Map<string, SignatureEnvelope>;
};
function getMemoryStore() {
  if (!globalForSig.__finhouseSigEnvelopes) {
    globalForSig.__finhouseSigEnvelopes = new Map();
  }
  return globalForSig.__finhouseSigEnvelopes;
}

export function sha256Hex(content: string): string {
  return crypto.createHash("sha256").update(content, "utf-8").digest("hex");
}

export function generateSignToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function hashOtp(code: string, token: string): string {
  return crypto.createHash("sha256").update(`${token}:${code}`).digest("hex");
}

export function getRequestClientInfo(req: Request): { ip: string; userAgent: string } {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || "Navegador Web";
  return { ip, userAgent };
}

export async function createSignatureEnvelopeRecord(params: {
  organizationId: string;
  leaseId?: string;
  title: string;
  contractText: string;
  contractPdfDataUrl?: string | null;
  contractPdfFilename?: string | null;
  createdByName: string;
  ip: string;
  userAgent: string;
  signers: { role: SignerRole; name: string; cpf: string; email: string; phone?: string }[];
}): Promise<SignatureEnvelope> {
  const nowIso = new Date().toISOString();
  const hashPayload = params.contractPdfDataUrl
    ? `${params.contractPdfFilename || "contrato.pdf"}::${params.contractPdfDataUrl}`
    : params.contractText;
  const documentSha256 = sha256Hex(hashPayload);
  const admin = getSupabaseAdmin();

  if (admin) {
    try {
      const { data: envRow, error: envErr } = await admin
        .from("ls_signature_envelopes")
        .insert({
          organization_id: params.organizationId,
          lease_id: params.leaseId || null,
          title: params.title,
          contract_text: params.contractText,
          document_sha256: documentSha256,
          status: "pending",
          created_by_name: params.createdByName,
        })
        .select("*")
        .single();

      if (!envErr && envRow) {
        const signerInserts = params.signers.map((s) => ({
          envelope_id: envRow.id,
          role: s.role,
          name: s.name,
          cpf: s.cpf,
          email: s.email,
          phone: s.phone || null,
          sign_token: generateSignToken(),
          status: "pending",
        }));

        const { data: signerRows, error: sErr } = await admin
          .from("ls_signature_signers")
          .insert(signerInserts)
          .select("*");

        if (!sErr && signerRows) {
          const auditInsert = {
            envelope_id: envRow.id,
            event_type: "envelope_created",
            actor_label: params.createdByName,
            ip_address: params.ip,
            user_agent: params.userAgent,
            metadata: { document_sha256: documentSha256, signers_count: signerRows.length },
          };
          const { data: auditRow } = await admin
            .from("ls_signature_audit_logs")
            .insert(auditInsert)
            .select("*")
            .single();

          return {
            ...envRow,
            signers: signerRows,
            audit_logs: auditRow ? [auditRow] : [],
            storage_mode: "supabase",
          };
        }
      }
    } catch (err) {
      console.warn("[Signatures] Fallback em memoria:", err);
    }
  }

  // Fallback local em memoria
  const envId = crypto.randomUUID();
  const signers: SignatureSigner[] = params.signers.map((s) => ({
    id: crypto.randomUUID(),
    envelope_id: envId,
    role: s.role,
    name: s.name,
    cpf: s.cpf,
    email: s.email,
    phone: s.phone || null,
    sign_token: generateSignToken(),
    status: "pending",
    created_at: nowIso,
  }));

  const auditLog: SignatureAuditLog = {
    id: crypto.randomUUID(),
    envelope_id: envId,
    event_type: "envelope_created",
    actor_label: params.createdByName,
    ip_address: params.ip,
    user_agent: params.userAgent,
    metadata: { document_sha256: documentSha256, signers_count: signers.length },
    created_at: nowIso,
  };

  const envelope: SignatureEnvelope = {
    id: envId,
    organization_id: params.organizationId,
    lease_id: params.leaseId || null,
    title: params.title,
    contract_text: params.contractText,
    contract_pdf_data_url: params.contractPdfDataUrl || null,
    contract_pdf_filename: params.contractPdfFilename || null,
    document_sha256: documentSha256,
    status: "pending",
    created_by_name: params.createdByName,
    created_at: nowIso,
    signers,
    audit_logs: [auditLog],
    storage_mode: "memory_fallback",
  };

  getMemoryStore().set(envId, envelope);
  return envelope;
}

export async function listSignatureEnvelopes(
  organizationId: string
): Promise<SignatureEnvelope[]> {
  const admin = getSupabaseAdmin();
  if (admin) {
    try {
      const { data: envs, error } = await admin
        .from("ls_signature_envelopes")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (!error && envs) {
        const results: SignatureEnvelope[] = [];
        for (const env of envs) {
          const [{ data: signers }, { data: logs }] = await Promise.all([
            admin
              .from("ls_signature_signers")
              .select("*")
              .eq("envelope_id", env.id)
              .order("created_at", { ascending: true }),
            admin
              .from("ls_signature_audit_logs")
              .select("*")
              .eq("envelope_id", env.id)
              .order("created_at", { ascending: true }),
          ]);
          results.push({
            ...env,
            signers: signers || [],
            audit_logs: logs || [],
            storage_mode: "supabase",
          });
        }
        return results;
      }
    } catch {
      // ignore and fall back
    }
  }

  return Array.from(getMemoryStore().values())
    .filter((e) => e.organization_id === organizationId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function findEnvelopeBySignToken(
  token: string
): Promise<{ envelope: SignatureEnvelope; signer: SignatureSigner } | null> {
  const admin = getSupabaseAdmin();
  if (admin) {
    try {
      const { data: signerRow } = await admin
        .from("ls_signature_signers")
        .select("*")
        .eq("sign_token", token)
        .maybeSingle();

      if (signerRow) {
        const [{ data: envRow }, { data: signers }, { data: logs }] = await Promise.all([
          admin
            .from("ls_signature_envelopes")
            .select("*")
            .eq("id", signerRow.envelope_id)
            .single(),
          admin
            .from("ls_signature_signers")
            .select("*")
            .eq("envelope_id", signerRow.envelope_id)
            .order("created_at", { ascending: true }),
          admin
            .from("ls_signature_audit_logs")
            .select("*")
            .eq("envelope_id", signerRow.envelope_id)
            .order("created_at", { ascending: true }),
        ]);

        if (envRow) {
          return {
            envelope: {
              ...envRow,
              signers: signers || [],
              audit_logs: logs || [],
              storage_mode: "supabase",
            },
            signer: signerRow,
          };
        }
      }
    } catch {
      // ignore
    }
  }

  for (const env of getMemoryStore().values()) {
    const signer = env.signers.find((s) => s.sign_token === token);
    if (signer) return { envelope: env, signer };
  }
  return null;
}

export async function appendAuditLog(params: {
  envelope: SignatureEnvelope;
  signerId?: string;
  eventType: string;
  actorLabel: string;
  ip: string;
  userAgent: string;
  metadata?: Record<string, any>;
}) {
  const nowIso = new Date().toISOString();
  const admin = getSupabaseAdmin();
  if (admin && params.envelope.storage_mode === "supabase") {
    try {
      await admin.from("ls_signature_audit_logs").insert({
        envelope_id: params.envelope.id,
        signer_id: params.signerId || null,
        event_type: params.eventType,
        actor_label: params.actorLabel,
        ip_address: params.ip,
        user_agent: params.userAgent,
        metadata: params.metadata || {},
      });
      return;
    } catch {
      // fallback
    }
  }

  const mem = getMemoryStore().get(params.envelope.id);
  if (mem) {
    mem.audit_logs.push({
      id: crypto.randomUUID(),
      envelope_id: mem.id,
      signer_id: params.signerId || null,
      event_type: params.eventType,
      actor_label: params.actorLabel,
      ip_address: params.ip,
      user_agent: params.userAgent,
      metadata: params.metadata || {},
      created_at: nowIso,
    });
  }
}

export async function storeSignerOtp(params: {
  envelope: SignatureEnvelope;
  signerId: string;
  otpHash: string;
  expiresAtIso: string;
}) {
  const admin = getSupabaseAdmin();
  if (admin && params.envelope.storage_mode === "supabase") {
    await admin
      .from("ls_signature_signers")
      .update({
        otp_code_hash: params.otpHash,
        otp_expires_at: params.expiresAtIso,
      })
      .eq("id", params.signerId);
    return;
  }
  const mem = getMemoryStore().get(params.envelope.id);
  const s = mem?.signers.find((x) => x.id === params.signerId);
  if (s) {
    s.otp_code_hash = params.otpHash;
    s.otp_expires_at = params.expiresAtIso;
  }
}

export async function finalizeSignerSignature(params: {
  envelope: SignatureEnvelope;
  signerId: string;
  signatureType: "drawn" | "typed";
  signatureImageData: string;
  ip: string;
  userAgent: string;
}): Promise<{ envelopeCompleted: boolean; signedAt: string }> {
  const nowIso = new Date().toISOString();
  const admin = getSupabaseAdmin();

  if (admin && params.envelope.storage_mode === "supabase") {
    await admin
      .from("ls_signature_signers")
      .update({
        status: "signed",
        otp_verified_at: nowIso,
        signature_type: params.signatureType,
        signature_image_data: params.signatureImageData,
        signed_ip: params.ip,
        signed_user_agent: params.userAgent,
        signed_at: nowIso,
      })
      .eq("id", params.signerId);

    const { data: allSigners } = await admin
      .from("ls_signature_signers")
      .select("status")
      .eq("envelope_id", params.envelope.id);

    const allSigned =
      Boolean(allSigners?.length) &&
      allSigners!.every((s: any) => s.status === "signed");

    if (allSigned) {
      await admin
        .from("ls_signature_envelopes")
        .update({ status: "completed", completed_at: nowIso })
        .eq("id", params.envelope.id);
    }

    return { envelopeCompleted: allSigned, signedAt: nowIso };
  }

  const mem = getMemoryStore().get(params.envelope.id);
  if (mem) {
    const s = mem.signers.find((x) => x.id === params.signerId);
    if (s) {
      s.status = "signed";
      s.otp_verified_at = nowIso;
      s.signature_type = params.signatureType;
      s.signature_image_data = params.signatureImageData;
      s.signed_ip = params.ip;
      s.signed_user_agent = params.userAgent;
      s.signed_at = nowIso;
    }
    const allSigned = mem.signers.every((x) => x.status === "signed");
    if (allSigned) {
      mem.status = "completed";
      mem.completed_at = nowIso;
    }
    return { envelopeCompleted: allSigned, signedAt: nowIso };
  }

  return { envelopeCompleted: false, signedAt: nowIso };
}
