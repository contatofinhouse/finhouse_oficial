import { NextResponse } from "next/server";
import { LONG_STAYS_COOKIE_NAME } from "@/lib/long-stays/auth";

export async function POST() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(LONG_STAYS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
