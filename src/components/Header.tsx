"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Menu, X, User } from "lucide-react";

const NAV_ITEMS = [
  { label: "Leilões IA", href: "/leilaocom-ia" },
  { label: "Short Stays", href: "/short-stays" },
  { label: "Long Stays", href: "/long-stays" },
  { label: "Imóveis", href: "/imoveis" },
  { label: "Financiamento", href: "/financiamento" },
  { label: "Parcerias", href: "/parcerias" },
];

export default function Header() {
  const { user, logout } = useAuth();
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const isActive = (href: string) => {
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled
          ? "bg-white/95 backdrop-blur-md shadow-[0_1px_0_0_rgba(15,23,42,0.08)]"
          : "bg-white border-b border-[#E2E8F0]"
      }`}
    >
      <div className="max-w-[1280px] mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
        <div className="flex items-center gap-6 sm:gap-8">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <Image
              src="/logo.png"
              alt="finHouse"
              width={30}
              height={30}
              className="rounded-lg"
            />
            <span className="text-[18px] font-bold tracking-[-0.02em] text-[#0F172A]">
              finHouse
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#F1F5F9] text-[#0F2744]"
                      : "text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/anunciar"
            className="px-3.5 py-1.5 rounded-full text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
          >
            Anunciar imóvel
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 border border-[#CBD5E1] rounded-full py-1 px-2.5 hover:border-[#0F2744] transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-[#0F2744] flex items-center justify-center">
                  <span className="text-white text-[11px] font-bold">
                    {(user.fullName || user.username || "U").charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#0F172A]">Conta</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-xs text-[#64748B] hover:text-[#0F172A] cursor-pointer px-1"
              >
                Sair
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 border border-[#CBD5E1] hover:border-[#0F2744] rounded-full py-1.5 px-3.5 text-xs font-semibold text-[#0F172A] transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#475569]" />
              <span>Entrar</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 rounded-full hover:bg-[#F8FAFC] text-[#0F172A] cursor-pointer"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Abrir menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#E2E8F0]">
          <nav className="flex flex-col p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? "bg-[#F1F5F9] text-[#0F2744]"
                      : "text-[#334155] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/anunciar"
              onClick={() => setMobileOpen(false)}
              className="px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Anunciar imóvel
            </Link>
            <div className="pt-2 mt-2 border-t border-[#E2E8F0]">
              {user ? (
                <div className="flex items-center justify-between px-3.5 py-2">
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="text-sm font-semibold text-[#0F2744]"
                  >
                    Minha conta
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="text-xs font-medium text-[#64748B]"
                  >
                    Sair
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="block px-3.5 py-2.5 rounded-xl bg-[#0F2744] text-white text-center text-sm font-semibold"
                >
                  Entrar
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
