import type { MetadataRoute } from "next";
import { loadDailySnapshot } from "@/lib/leiloes-service";
import { buildLotSlug, slugifyTerm } from "@/lib/leiloes-utils";
import { SP_PRIORITY_CITIES } from "@/components/seo/SpRegionalSeoView";

export const dynamic = "force-dynamic";

const BASE_URL = "https://www.finhousebr.com.br";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Data real do snapshot diário para lastModified (evita lastmod artificial a cada request)
  let snapshotDate = new Date("2026-12-31T00:00:00Z");

  const citySlugs = new Set<string>(Object.keys(SP_PRIORITY_CITIES));
  const neighborhoodKeyCounts = new Map<string, number>();
  const lotSlugs: string[] = [];

  try {
    const snapshot = await loadDailySnapshot("sp");
    if (snapshot) {
      if (snapshot.timestamp && snapshot.timestamp > 0) {
        snapshotDate = new Date(snapshot.timestamp);
      }
      if (Array.isArray(snapshot.lots)) {
        const seenLotSlugs = new Set<string>();
        for (const lot of snapshot.lots) {
          const cSlug = slugifyTerm(lot.city);
          if (cSlug) {
            citySlugs.add(cSlug);

            const nRaw = (lot.neighborhood || "").trim();
            const nSlug = slugifyTerm(nRaw);
            if (nSlug && nSlug !== "centro-geral" && nRaw.length >= 3) {
              const key = `${cSlug}/${nSlug}`;
              neighborhoodKeyCounts.set(
                key,
                (neighborhoodKeyCounts.get(key) || 0) + 1
              );
            }
          }

          const lSlug = buildLotSlug(lot);
          if (lSlug && !seenLotSlugs.has(lSlug)) {
            seenLotSlugs.add(lSlug);
            lotSlugs.push(lSlug);
          }
        }
      }
    }
  } catch {
    // Segue com a semente de cidades principais de SP caso o snapshot não esteja disponível
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/leilaocom-ia`,
      lastModified: snapshotDate,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${BASE_URL}/leilaocom-ia/premium`,
      lastModified: snapshotDate,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/short-stays`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/long-stays`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/financiamento`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/credito-clt`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/imoveis`,
      lastModified: snapshotDate,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/parcerias`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${BASE_URL}/parceiros`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${BASE_URL}/anunciar`,
      lastModified: snapshotDate,
      changeFrequency: "weekly",
      priority: 0.75,
    },
    {
      url: `${BASE_URL}/lgpd`,
      lastModified: snapshotDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/termos-e-condicoes`,
      lastModified: snapshotDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const cityRoutes: MetadataRoute.Sitemap = Array.from(citySlugs).map(
    (cSlug) => ({
      url: `${BASE_URL}/leilaocom-ia/sp/${cSlug}`,
      lastModified: snapshotDate,
      changeFrequency: "daily",
      priority: cSlug === "sao-paulo" ? 0.9 : 0.85,
    })
  );

  // Inclui páginas de bairros que possuem pelo menos 2 imóveis ativos (evita thin content)
  const neighborhoodRoutes: MetadataRoute.Sitemap = Array.from(
    neighborhoodKeyCounts.entries()
  )
    .filter(([, count]) => count >= 2)
    .map(([pathPair]) => ({
      url: `${BASE_URL}/leilaocom-ia/sp/${pathPair}`,
      lastModified: snapshotDate,
      changeFrequency: "daily",
      priority: 0.78,
    }));

  // Inclui páginas individuais indexáveis dos lotes ativos
  const lotRoutes: MetadataRoute.Sitemap = lotSlugs.map((lSlug) => ({
    url: `${BASE_URL}/leilaocom-ia/lote/${lSlug}`,
    lastModified: snapshotDate,
    changeFrequency: "daily",
    priority: 0.75,
  }));

  return [...staticRoutes, ...cityRoutes, ...neighborhoodRoutes, ...lotRoutes];
}
