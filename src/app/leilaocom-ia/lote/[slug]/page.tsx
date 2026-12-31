import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  MapPin,
  Calendar,
  Landmark,
  ExternalLink,
  ChevronRight,
  Lock,
  BarChart3,
  Scale,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import Footer from "@/components/Footer";
import { getSpLotsServerSnapshot } from "@/components/seo/SpRegionalSeoView";
import {
  buildLotSlug,
  isLotInSecondPraca,
  slugifyTerm,
  withFinhouseUtm,
  type ScrapedAuctionLot,
} from "@/lib/leiloes-utils";

export const revalidate = 3600;

function formatBRL(v: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(v);
}

function findLotBySlug(
  lots: ScrapedAuctionLot[],
  slug: string
): ScrapedAuctionLot | null {
  const normalized = slug.toLowerCase();
  const exact = lots.find((l) => buildLotSlug(l) === normalized);
  if (exact) return exact;

  const byId = lots.find((l) => slugifyTerm(l.id) === normalized);
  if (byId) return byId;

  const bySuffix = lots.find((l) => {
    const idSlug = slugifyTerm(l.id);
    return idSlug.length >= 4 && normalized.endsWith(idSlug);
  });
  return bySuffix || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { lots } = await getSpLotsServerSnapshot();
  const lot = findLotBySlug(lots, slug);

  if (!lot) {
    return {
      title: "Leilão Encerrado ou Atualizado — Oportunidades em SP",
      description:
        "Este lote foi encerrado ou atualizado pelo leiloeiro. Confira imóveis em leilão ativos hoje em São Paulo com análise de ROI e Lance Teto na finHouse.",
      alternates: {
        canonical: `/leilaocom-ia/lote/${slug}`,
      },
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  const canonicalSlug = buildLotSlug(lot);
  const discountLabel =
    lot.discountPct > 0 ? ` (-${lot.discountPct}%)` : "";
  const locationParts = [lot.neighborhood, lot.city].filter(Boolean).join(", ");
  const title = `${lot.title}${discountLabel} — Lote ${lot.code}`;
  const description = `Leilão em ${locationParts}/SP (${lot.source}, ${lot.modality}). Lance mínimo de ${
    lot.minBid > 0 ? formatBRL(lot.minBid) : "consulta no edital"
  }${
    lot.marketValue > lot.minBid
      ? ` vs. avaliação de ${formatBRL(lot.marketValue)}`
      : ""
  }. Veja custos de arrematação, Lance Teto e riscos do edital na finHouse.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/leilaocom-ia/lote/${canonicalSlug}`,
    },
    openGraph: {
      title: `${title} | finHouse`,
      description,
      url: `https://www.finhousebr.com.br/leilaocom-ia/lote/${canonicalSlug}`,
      type: "website",
      images: lot.imageUrl ? [{ url: lot.imageUrl, alt: lot.title }] : [],
    },
  };
}

export default async function LeilaoLotePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { lots, updatedAt } = await getSpLotsServerSnapshot();
  const lot = findLotBySlug(lots, slug);

  if (!lot) {
    const similarLots = [...lots]
      .sort((a, b) => (b.discountPct || 0) - (a.discountPct || 0))
      .slice(0, 6);

    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans antialiased">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
          <div className="max-w-[1140px] mx-auto h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/logo.png"
                alt="finHouse"
                width={28}
                height={28}
                className="rounded-lg"
              />
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#222222]">
                finHouse
              </span>
            </Link>
            <Link
              href="/leilaocom-ia"
              className="px-3.5 py-1.5 rounded-full bg-[#0F2744] text-white text-xs font-semibold"
            >
              Ver mapa de leilões
            </Link>
          </div>
        </header>

        <main className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 py-10 space-y-8 flex-1">
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 sm:p-8 text-center space-y-3">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
              Leilão encerrado ou atualizado
            </h1>
            <p className="text-sm text-[#475569] max-w-xl mx-auto">
              Este imóvel não consta mais na praça ativa do snapshot diário.
              Confira abaixo outras oportunidades em leilão com alto desconto em
              São Paulo.
            </p>
            <div className="pt-2">
              <Link
                href="/leilaocom-ia"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F2744] text-white text-xs font-bold"
              >
                <span>Explorar todos os leilões ativos em SP</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>

          {similarLots.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Oportunidades em destaque hoje em SP
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {similarLots.map((s) => (
                  <Link
                    key={s.id}
                    href={`/leilaocom-ia/lote/${buildLotSlug(s)}`}
                    className="bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 overflow-hidden shadow-2xs transition-all"
                  >
                    <div className="relative h-40 bg-slate-100">
                      {s.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={s.imageUrl}
                          alt={s.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      )}
                      {s.discountPct > 0 && (
                        <span className="absolute top-2.5 left-2.5 bg-emerald-600/95 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                          -{s.discountPct}% OFF
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="text-[11px] text-[#64748B]">
                        {s.city}/SP · {s.source}
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A] line-clamp-2">
                        {s.title}
                      </h3>
                      <div className="text-sm font-bold text-[#0F2744]">
                        {s.minBid > 0 ? formatBRL(s.minBid) : "Ver edital"}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>

        <Footer />
      </div>
    );
  }

  const citySlug = slugifyTerm(lot.city);
  const bairroSlug =
    lot.neighborhood && lot.neighborhood.trim().length >= 3
      ? slugifyTerm(lot.neighborhood)
      : "";
  const canonicalSlug = buildLotSlug(lot);
  const pageUrl = `https://www.finhousebr.com.br/leilaocom-ia/lote/${canonicalSlug}`;
  const secondStage = isLotInSecondPraca(lot);

  // Custos básicos estimados de referência (transparentes e educativos)
  const auctioneerFee = lot.minBid > 0 ? Math.round(lot.minBid * 0.05) : 0;
  const itbiEstimate = lot.minBid > 0 ? Math.round(lot.minBid * 0.03) : 0;
  const totalBaseEstimate = lot.minBid + auctioneerFee + itbiEstimate;

  const similarLots = lots
    .filter((other) => other.id !== lot.id)
    .sort((a, b) => {
      const aSameCity = slugifyTerm(a.city) === citySlug ? 1 : 0;
      const bSameCity = slugifyTerm(b.city) === citySlug ? 1 : 0;
      if (bSameCity !== aSameCity) return bSameCity - aSameCity;
      return (b.discountPct || 0) - (a.discountPct || 0);
    })
    .slice(0, 6);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "finHouse",
            item: "https://www.finhousebr.com.br",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Leilões em SP",
            item: "https://www.finhousebr.com.br/leilaocom-ia",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: lot.city,
            item: `https://www.finhousebr.com.br/leilaocom-ia/sp/${citySlug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: lot.title,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "RealEstateListing",
        name: lot.title,
        url: pageUrl,
        image: lot.imageUrl ? [lot.imageUrl] : undefined,
        description: `${lot.title} em ${lot.address}. Leilão ${lot.modality} (${lot.source}).`,
        ...(lot.minBid > 0
          ? {
              offers: {
                "@type": "Offer",
                price: lot.minBid,
                priceCurrency: "BRL",
                availability: "https://schema.org/InStock",
                url: pageUrl,
              },
            }
          : {}),
        contentLocation: {
          "@type": "Place",
          name: lot.address,
          address: {
            "@type": "PostalAddress",
            streetAddress: lot.address,
            addressLocality: lot.city,
            addressRegion: lot.state || "SP",
            addressCountry: "BR",
          },
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-[1140px] mx-auto h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <Image
                src="/logo.png"
                alt="finHouse"
                width={28}
                height={28}
                className="rounded-lg"
              />
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#222222]">
                finHouse
              </span>
            </Link>
            <span className="h-4 w-px bg-[#E2E8F0]" aria-hidden="true" />
            <Link
              href={`/leilaocom-ia/sp/${citySlug}`}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Leilões em {lot.city}</span>
            </Link>
          </div>

          <Link
            href={`/leilaocom-ia/premium/analise/${encodeURIComponent(lot.id)}`}
            className="px-3.5 py-1.5 rounded-full bg-[#0F2744] hover:bg-[#0A1B30] text-white text-xs font-semibold transition-colors"
          >
            Dossiê IA (15d grátis)
          </Link>
        </div>
      </header>

      <main className="max-w-[1140px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 flex-1">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]"
        >
          <Link href="/leilaocom-ia" className="hover:text-[#0F172A]">
            Leilões SP
          </Link>
          <span>/</span>
          <Link
            href={`/leilaocom-ia/sp/${citySlug}`}
            className="hover:text-[#0F172A]"
          >
            {lot.city}
          </Link>
          {bairroSlug && bairroSlug !== "centro-geral" && (
            <>
              <span>/</span>
              <Link
                href={`/leilaocom-ia/sp/${citySlug}/${bairroSlug}`}
                className="hover:text-[#0F172A]"
              >
                {lot.neighborhood}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-semibold text-[#0F172A]">Lote {lot.code}</span>
        </nav>

        {/* Grid Principal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda: Foto + Detalhes */}
          <div className="lg:col-span-7 space-y-5">
            <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-100 border border-[#E2E8F0]">
              {lot.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={lot.imageUrl}
                  alt={`Leilão ${lot.title} em ${lot.city}/SP - Lote ${lot.code}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                  <Landmark className="w-12 h-12 stroke-[1.5]" />
                  <span className="text-xs mt-2">
                    Foto oficial disponível no edital do leiloeiro
                  </span>
                </div>
              )}

              <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                {lot.discountPct > 0 && (
                  <span className="bg-emerald-600/95 text-white text-xs font-bold px-3 py-1 rounded-full">
                    -{lot.discountPct}% OFF
                  </span>
                )}
                {secondStage && (
                  <span className="bg-[#0F2744]/95 text-white text-xs font-semibold px-3 py-1 rounded-full">
                    2ª Praça
                  </span>
                )}
              </div>
            </div>

            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] font-semibold text-[#0F2744]">
                  {lot.source}
                </span>
                <span>Lote {lot.code}</span>
                <span>·</span>
                <span>{lot.modality}</span>
                {lot.areaM2 && (
                  <>
                    <span>·</span>
                    <span className="font-semibold text-[#0F172A]">
                      {lot.areaM2} m²
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#0F172A] leading-snug">
                {lot.title}
              </h1>

              <p className="text-sm text-[#475569] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#0F3B78] shrink-0 mt-0.5" />
                <span>{lot.address}</span>
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Encerramento</div>
                  <div className="font-bold text-[#0F172A] mt-0.5 inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0F3B78]" />
                    <span>{lot.auctionDate || "Ver edital"}</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Ocupação</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">
                    {lot.occupancy}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[#64748B]">Financiamento</div>
                  <div className="font-bold text-[#0F172A] mt-0.5">
                    {lot.acceptsFinancing
                      ? "Possível (validar edital)"
                      : "À vista / Parcelado CPC"}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F1F5F9] space-y-2">
                <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-[#0F3B78]" />
                  <span>Estimativa preliminar de custos na arrematação</span>
                </h2>
                <p className="text-xs text-[#64748B]">
                  Simulação educativa considerando o lance mínimo atual. Valide
                  sempre as regras específicas de IPTU, condomínio e registro no
                  edital oficial.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs pt-1">
                  <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[#64748B]">Lance mínimo</div>
                    <div className="font-bold text-[#0F172A] mt-0.5">
                      {lot.minBid > 0 ? formatBRL(lot.minBid) : "No edital"}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[#64748B]">Comissão (5%)</div>
                    <div className="font-bold text-[#0F172A] mt-0.5">
                      {auctioneerFee > 0 ? formatBRL(auctioneerFee) : "—"}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="text-[#64748B]">ITBI est. (3%)</div>
                    <div className="font-bold text-[#0F172A] mt-0.5">
                      {itbiEstimate > 0 ? formatBRL(itbiEstimate) : "—"}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div className="text-emerald-900">Base aquisição</div>
                    <div className="font-bold text-emerald-800 mt-0.5">
                      {lot.minBid > 0 ? formatBRL(totalBaseEstimate) : "—"}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Coluna Direita: Preço & Conversão */}
          <aside className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4">
              <div className="space-y-1">
                <div className="text-xs text-[#64748B]">
                  Lance mínimo atual · Atualizado em {updatedAt}
                </div>
                <div className="text-3xl font-bold text-[#0F172A] tracking-tight tabular-nums">
                  {lot.minBid > 0 ? formatBRL(lot.minBid) : "Ver no edital"}
                </div>
                {lot.marketValue > lot.minBid && (
                  <div className="text-xs text-[#64748B]">
                    Valor de avaliação:{" "}
                    <span className="line-through">
                      {formatBRL(lot.marketValue)}
                    </span>
                    {lot.discountPct > 0 && (
                      <span className="ml-2 font-bold text-emerald-700">
                        (-{lot.discountPct}%)
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs text-[#475569]">
                <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#0F2744]" />
                  <span>Análise Jurídica &amp; ROI com IA</span>
                </div>
                <p>
                  Destrave o <strong>Dossiê Completo</strong> com leitura do
                  edital e matrícula, Semáforo de Risco, custo de reforma SP,
                  Lance Teto seguro e projeção de lucro líquido.
                </p>
              </div>

              <div className="space-y-2.5">
                <Link
                  href={`/leilaocom-ia/premium/analise/${encodeURIComponent(
                    lot.id
                  )}`}
                  className="w-full px-4 py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>Abrir Dossiê IA (15 dias grátis)</span>
                </Link>

                <a
                  href={withFinhouseUtm(lot.sourceUrl, `lote_${citySlug}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#CBD5E1] hover:border-[#0F2744] bg-white text-[#0F172A] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Abrir edital no {lot.source}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <Link
                  href={`/financiamento?origem=leilao&valor=${
                    lot.minBid || 450000
                  }&lote=${encodeURIComponent(lot.code)}`}
                  className="w-full px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Simular financiamento para este imóvel</span>
                </Link>
              </div>

              <div className="pt-2 border-t border-[#F1F5F9] text-[11px] text-[#64748B] flex items-start gap-1.5 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  A finHouse não é leiloeiro oficial. Confira sempre a
                  autenticidade do site do leiloeiro na JUCESP e o edital antes
                  de ofertar lance.
                </span>
              </div>
            </div>
          </aside>
        </div>

        {/* Lotes Relacionados */}
        {similarLots.length > 0 && (
          <section className="space-y-4 pt-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Outros imóveis em leilão em {lot.city} e região
              </h2>
              <Link
                href={`/leilaocom-ia/sp/${citySlug}`}
                className="text-xs font-semibold text-[#0F3B78] hover:underline shrink-0"
              >
                Ver todos →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {similarLots.map((s) => (
                <Link
                  key={s.id}
                  href={`/leilaocom-ia/lote/${buildLotSlug(s)}`}
                  className="bg-white rounded-2xl border border-[#E2E8F0] hover:border-[#0F2744]/40 overflow-hidden shadow-2xs transition-all flex flex-col justify-between"
                >
                  <div className="relative h-40 bg-slate-100">
                    {s.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.imageUrl}
                        alt={s.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {s.discountPct > 0 && (
                      <span className="absolute top-2.5 left-2.5 bg-emerald-600/95 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        -{s.discountPct}% OFF
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-[11px] text-[#64748B]">
                      {s.city}/SP · {s.source}
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A] line-clamp-2">
                      {s.title}
                    </h3>
                    <div className="text-sm font-bold text-[#0F2744]">
                      {s.minBid > 0 ? formatBRL(s.minBid) : "Ver edital"}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
