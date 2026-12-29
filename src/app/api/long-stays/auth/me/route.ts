import { NextResponse } from "next/server";
import {
  LONG_STAYS_COOKIE_NAME,
  readCookieFromRequest,
  verifySessionToken,
} from "@/lib/long-stays/auth";

export async function GET(req: Request) {
  const token = readCookieFromRequest(req, LONG_STAYS_COOKIE_NAME);
  const check = verifySessionToken(token);
  if (!check.valid) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user: check.user });
}
