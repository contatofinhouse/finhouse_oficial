import { NextResponse } from "next/server";
import {
  createSessionToken,
  LONG_STAYS_COOKIE_NAME,
  safeEqual,
} from "@/lib/long-stays/auth";

export async function POST(req: Request) {
  const expectedUser = process.env.LONG_STAYS_ADMIN_USER;
  const expectedPass = process.env.LONG_STAYS_ADMIN_PASSWORD;

  if (!expectedUser || !expectedPass) {
    return NextResponse.json(
      {
        error:
          "Login administrativo ainda não configurado no ambiente (LONG_STAYS_ADMIN_USER / LONG_STAYS_ADMIN_PASSWORD).",
      },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const user = String(body?.username || "").trim();
    const pass = String(body?.password || "");

    const userOk = safeEqual(user, expectedUser);
    const passOk = safeEqual(pass, expectedPass);

    if (!userOk || !passOk) {
      return NextResponse.json(
        { error: "Usuário ou senha inválidos." },
        { status: 401 }
      );
    }

    const token = createSessionToken(user);
    const res = NextResponse.json({ authenticated: true, user });
    res.cookies.set(LONG_STAYS_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Falha ao autenticar." },
      { status: 400 }
    );
  }
}
