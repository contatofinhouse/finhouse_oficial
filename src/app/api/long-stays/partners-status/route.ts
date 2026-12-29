import { NextResponse } from "next/server";
import {
  fetchBcbInflationIndices,
  getPartnerIntegrationStatus,
} from "@/lib/long-stays/partners";

export async function GET() {
  const [partners, indices] = await Promise.all([
    Promise.resolve(getPartnerIntegrationStatus()),
    fetchBcbInflationIndices(),
  ]);

  return NextResponse.json({
    partners,
    indices,
  });
}
