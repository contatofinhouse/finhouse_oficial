"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import {
  Search,
  Scale,
  Landmark,
  FileText,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Calendar,
  ArrowUpRight,
  X,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Lock,
  BarChart3,
  Copy,
  Check,
  Printer,
  Compass,
  SlidersHorizontal,
  Percent,
  Sparkles,
  Heart,
  Share2,
  User as UserIcon,
  LogOut,
  ChevronDown,
  ChevronLeft,
  LayoutGrid,
  Map as MapIcon,
} from "lucide-react";
import type { ScrapedAuctionLot } from "@/app/api/leiloes/route";
import { slugifyTerm, withFinhouseUtm } from "@/lib/leiloes-utils";

const WA_NUMBER = "5511955842951";
const DOSSIE_PRICE = "R$ 59,90 / 6 meses";

const formatBRL = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);

// Versão leve da miniatura para cards/carrossel (evita baixar 1024x768 em miniaturas de 240px)
const toCardThumbUrl = (url?: string | null) =>
  url ? url.replace(/_1024x768(\.[a-z]+)$/i, "_670x380$1") : "";

// Helper para normalizar strings removendo acentos e pontuações
const normalizeTerm = (val: string) =>
  (val || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Helper para máscara de telefone (11) 99999-9999
const formatPhoneInput = (val: string) => {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : "";
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

// Helper para máscara de moeda BRL (recurso próprio e filtros)
const formatCurrencyInput = (val: string) => {
  const digits = val.replace(/\D/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(num);
};

// Fórmula Haversine para cálculo de distância em km entre dois pontos geográficos
function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Raio da Terra em km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Coordenadas centrais de Bairros e Cidades de SP para pesquisa e expansão inteligente de raio (5 a 10km)
const SEARCH_LOCATIONS_COORDS: Record<string, [number, number]> = {
  // Bairros SP Capital
  moema: [-23.5991, -46.6658],
  indianopolis: [-23.6032, -46.6621],
  "itaim bibi": [-23.5848, -46.6784],
  "vila olimpia": [-23.5955, -46.6848],
  brooklin: [-23.6122, -46.6895],
  "campo belo": [-23.6224, -46.6708],
  "jardim das acacias": [-23.6215, -46.6951],
  "planalto paulista": [-23.608, -46.649],
  "vila mariana": [-23.5815, -46.6382],
  "jardim paulista": [-23.5679, -46.6612],
  jardins: [-23.5679, -46.6612],
  pinheiros: [-23.5642, -46.6894],
  "vila madalena": [-23.5542, -46.6932],
  perdizes: [-23.5368, -46.6741],
  pompeia: [-23.5298, -46.6836],
  lapa: [-23.5236, -46.7022],
  "bela vista": [-23.5616, -46.649],
  consolacao: [-23.5535, -46.6582],
  "santa cecilia": [-23.5329, -46.6518],
  centro: [-23.5453, -46.636],
  republica: [-23.5432, -46.6426],
  mooca: [-23.5558, -46.5967],
  "alto da mooca": [-23.5614, -46.5924],
  tatuape: [-23.5402, -46.5766],
  "vila formosa": [-23.5665, -46.5469],
  penha: [-23.5234, -46.5409],
  itaquera: [-23.5418, -46.4539],
  "vila prudente": [-23.5835, -46.5819],
  ipiranga: [-23.5858, -46.6097],
  saude: [-23.6148, -46.6368],
  jabaquara: [-23.6461, -46.6411],
  "santo amaro": [-23.6528, -46.7074],
  morumbi: [-23.5972, -46.7201],
  "vila sonia": [-23.5988, -46.7375],
  butanta: [-23.5719, -46.7086],
  santana: [-23.5015, -46.6248],
  tucuruvi: [-23.4792, -46.6031],
  "vila curuca": [-23.4988, -46.4225],

  // Cidades do Estado de São Paulo (Litoral e Interior)
  campinas: [-22.9099, -47.0626],
  santos: [-23.9608, -46.3336],
  guaruja: [-23.9934, -46.2564],
  "sao vicente": [-23.9632, -46.3919],
  "praia grande": [-24.0058, -46.4028],
  itanhaem: [-24.1831, -46.7889],
  bertioga: [-23.8542, -46.1383],
  sorocaba: [-23.5015, -47.4526],
  "ribeirao preto": [-21.1775, -47.8103],
  "sao jose dos campos": [-23.2237, -45.9009],
  "sao jose do rio preto": [-20.8113, -49.3758],
  jundiai: [-23.1857, -46.8978],
  piracicaba: [-22.7253, -47.6492],
  bauru: [-22.3145, -49.0587],
  marilia: [-22.2139, -49.9458],
  indaiatuba: [-23.0903, -47.2181],
  "rio claro": [-22.4149, -47.5614],
  jaboticabal: [-21.2558, -48.3244],
  barueri: [-23.5105, -46.8761],
  osasco: [-23.5329, -46.792],
  "sao bernardo do campo": [-23.6914, -46.5646],
  "santo andre": [-23.6639, -46.5383],
  guarulhos: [-23.4542, -46.5333],
  aracatuba: [-21.2089, -50.4328],
  assis: [-22.6617, -50.4181],
  salto: [-23.2008, -47.2869],
  itatiba: [-23.0058, -46.8408],
  carapicuiba: [-23.5228, -46.8356],
  aruja: [-23.3967, -46.3203],
  "mogi mirim": [-22.4319, -46.9578],
  "mogi guacu": [-22.3686, -46.9425],
};

// Base referencial de m² em bairros e regiões de São Paulo para o Estudo de Viabilidade
const SP_M2_BENCHMARK: Record<string, number> = {
  "itaim bibi": 17800,
  "vila nova conceicao": 19500,
  jardins: 16200,
  "jardim paulista": 15900,
  pinheiros: 14800,
  moema: 14500,
  indianopolis: 13200,
  "vila olimpia": 15400,
  brooklin: 13600,
  "campo belo": 12400,
  "planalto paulista": 11900,
  "vila mariana": 12600,
  perdizes: 12200,
  pompeia: 11800,
  "bela vista": 10200,
  consolacao: 10800,
  "santa cecilia": 9800,
  tatuape: 9900,
  mooca: 9100,
  "alto da mooca": 8900,
  "vila prudente": 8700,
  ipiranga: 9200,
  saude: 9600,
  jabaquara: 7900,
  "santo amaro": 8600,
  morumbi: 8800,
  santana: 9100,
  lapa: 9500,
  centro: 7800,
  campinas: 8500,
  santos: 8800,
  guaruja: 7600,
  sorocaba: 6200,
  "sao jose dos campos": 7900,
  "ribeirao preto": 6800,
  indaiatuba: 7400,
  jundiai: 7800,
};

function computeLotViability(lot: ScrapedAuctionLot) {
  const normNeighborhood = normalizeTerm(lot.neighborhood);
  const normCity = normalizeTerm(lot.city);

  let benchmarkM2 = 9400;
  for (const [k, val] of Object.entries(SP_M2_BENCHMARK)) {
    if (
      normNeighborhood.includes(k) ||
      k.includes(normNeighborhood) ||
      normCity.includes(k)
    ) {
      benchmarkM2 = val;
      break;
    }
  }

  const estimatedArea =
    lot.areaM2 && lot.areaM2 >= 20
      ? lot.areaM2
      : Math.max(38, Math.round((lot.marketValue || lot.minBid * 1.4) / benchmarkM2));

  const bidM2 = Math.round(lot.minBid / estimatedArea);
  const marketResaleValue =
    lot.marketValue > lot.minBid
      ? lot.marketValue
      : Math.round(estimatedArea * benchmarkM2);

  // Custos reais de aquisição em leilão em SP
  const auctioneerFee = Math.round(lot.minBid * 0.05); // 5% Leiloeiro
  const itbiSp = Math.round(lot.minBid * 0.03); // 3% ITBI
  const registryAndDeed = Math.round(
    Math.min(18500, Math.max(4200, lot.minBid * 0.015))
  ); // Emolumentos Cartório SP
  const holdingAndLightReform = Math.round(lot.minBid * 0.045); // Reserva 6 meses condomínio/IPTU/reforma leve

  const totalAcquisitionCost =
    lot.minBid + auctioneerFee + itbiSp + registryAndDeed + holdingAndLightReform;

  const grossProfit = Math.max(0, marketResaleValue - totalAcquisitionCost);
  const capitalGainsTax = Math.round(grossProfit * 0.15); // 15% IR Ganho de Capital
  const netProfitFlip = Math.max(0, grossProfit - capitalGainsTax);
  const netRoiPct =
    totalAcquisitionCost > 0
      ? Math.round((netProfitFlip / totalAcquisitionCost) * 100)
      : 0;

  // Projeção de Renda Mensal
  const tradMonthlyRent = Math.round(marketResaleValue * 0.0052);
  const shortStayMonthlyNet = Math.round(tradMonthlyRent * 1.38);

  // Lance Teto Recomendado: valor máximo de lance que ainda preserva margem líquida segura após todos os custos
  const rawMaxBid = Math.round((marketResaleValue * 0.78 - registryAndDeed) / 1.125);
  const maxRecommendedBid = Math.max(
    Math.round(lot.minBid * 1.08),
    Math.min(rawMaxBid, Math.round(marketResaleValue * 0.82))
  );

  return {
    estimatedArea,
    bidM2,
    benchmarkM2,
    marketResaleValue,
    maxRecommendedBid,
    auctioneerFee,
    itbiSp,
    registryAndDeed,
    holdingAndLightReform,
    totalAcquisitionCost,
    grossProfit,
    capitalGainsTax,
    netProfitFlip,
    netRoiPct,
    tradMonthlyRent,
    shortStayMonthlyNet,
  };
}

function isLotSecondStage(lot: ScrapedAuctionLot): boolean {
  if (typeof lot.isSecondPraca === "boolean") return lot.isSecondPraca;
  return (
    lot.discountPct > 0 ||
    /2[ªa]\s*praça|segunda\s*praça|2[ºo]\s*leilão|segundo\s*leilão/i.test(
      `${lot.title} ${lot.aiSummary || ""} ${lot.modality || ""}`
    )
  );
}

export default function LeilaoComIaPage() {
  const router = useRouter();
  const { user, access, accessToken, loginWithGoogle, logout } = useAuth();
  const hasActiveUserTrial = Boolean(user && (!access || access.isActive));

  // Menu minimalista de conta e modais globais (login / plano semestral)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeWhatsapp, setUpgradeWhatsapp] = useState("");
  const [upgradeSubmitted, setUpgradeSubmitted] = useState(false);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [accountMenuOpen]);

  const [lots, setLots] = useState<ScrapedAuctionLot[]>([]);
  const [loadingLots, setLoadingLots] = useState(true);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analyzedCache, setAnalyzedCache] = useState<Record<string, boolean>>({});
  const [updatedAtLabel, setUpdatedAtLabel] = useState<string>("Hoje");

  // Controle de Visualização Mobile ("feed" = feed vertical contínuo padrão no mobile, "map" = mapa, "detail" = ficha detalhada)
  const [mobileTab, setMobileTab] = useState<"map" | "feed" | "detail">("feed");
  // Controle de Visualização Desktop ("list" = grade de lotes em lista como landing padrão, "map" = mapa + carrossel)
  const [desktopViewMode, setDesktopViewMode] = useState<"map" | "list">("list");
  const [sortOrder, setSortOrder] = useState<"discount" | "price_asc">("discount");
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [visibleListCount, setVisibleListCount] = useState(24);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);

  useEffect(() => {
    if (!shouldLoadMap && (desktopViewMode === "map" || mobileTab === "map")) {
      setShouldLoadMap(true);
    }
  }, [desktopViewMode, mobileTab, shouldLoadMap]);

  // Favoritos & Compartilhamento
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [filterFavoritesOnly, setFilterFavoritesOnly] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("finhouse_leiloes_favs");
      if (saved) {
        setFavorites(JSON.parse(saved));
      }
    } catch { }
  }, []);

  const toggleFavorite = (lotId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setFavorites((prev) => {
      const next = { ...prev };
      if (next[lotId]) {
        delete next[lotId];
      } else {
        next[lotId] = true;
      }
      try {
        localStorage.setItem("finhouse_leiloes_favs", JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  const handleShare = async (lot: ScrapedAuctionLot, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/leilaocom-ia?lote=${encodeURIComponent(lot.id)}`
        : "";
    const shareText = `Confira este imóvel em leilão: ${lot.title} (${lot.neighborhood || lot.city}/SP) por ${lot.minBid > 0 ? formatBRL(lot.minBid) : "Ver Edital"
      }${lot.discountPct > 0 ? ` com -${lot.discountPct}% OFF` : ""}.`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${lot.title} · finHouse`,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err.name === "AbortError") return;
      }
    }

    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        setToastMessage("Link copiado para a área de transferência!");
        setTimeout(() => setToastMessage(null), 3000);
        return;
      }
    } catch { }

    setToastMessage("Link: " + shareUrl);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Rastreia se o usuário já clicou/interagiu com algum lote (evita auto-zoom colado na abertura inicial)
  const hasUserInteractedRef = useRef(false);

  // Controle de Dossiês desbloqueados na sessão
  const [unlockedLots, setUnlockedLots] = useState<Record<string, boolean>>({});
  const [pixCopied, setPixCopied] = useState(false);

  // Filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [filterFinancing, setFilterFinancing] = useState(false);
  const [filterHighDiscount, setFilterHighDiscount] = useState(false);
  const [filterSecondStageOnly, setFilterSecondStageOnly] = useState(false);
  const [filterCity, setFilterCity] = useState<string>("");
  const [filterSource, setFilterSource] = useState<string>("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [minValue, setMinValue] = useState<string>("");
  const [maxValue, setMaxValue] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string>("");

  const availableCities = useMemo(() => {
    const citySet = new Set<string>();
    for (const lot of lots) {
      const clean = (lot.city || "").trim();
      if (clean) citySet.add(clean);
    }
    return Array.from(citySet).sort((a, b) =>
      a.localeCompare(b, "pt-BR", { sensitivity: "base" })
    );
  }, [lots]);

  const availableSources = useMemo(() => {
    const counts = new Map<string, number>();
    for (const lot of lots) {
      const src = (lot.source || "").trim();
      if (src) counts.set(src, (counts.get(src) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "pt-BR", { sensitivity: "base" })
    );
  }, [lots]);

  const [showAllCitiesBelow, setShowAllCitiesBelow] = useState(false);

  const cityMarketStats = useMemo(() => {
    const map = new Map<
      string,
      {
        city: string;
        count: number;
        secondStageCount: number;
        maxDiscount: number;
        minPrice: number;
        lat: number;
        lng: number;
      }
    >();

    for (const lot of lots) {
      const city = (lot.city || "").trim();
      if (!city) continue;
      const existing = map.get(city);
      const isSecond = isLotSecondStage(lot);
      if (!existing) {
        map.set(city, {
          city,
          count: 1,
          secondStageCount: isSecond ? 1 : 0,
          maxDiscount: lot.discountPct || 0,
          minPrice: lot.minBid || 0,
          lat: lot.lat,
          lng: lot.lng,
        });
      } else {
        existing.count += 1;
        if (isSecond) existing.secondStageCount += 1;
        if ((lot.discountPct || 0) > existing.maxDiscount) {
          existing.maxDiscount = lot.discountPct;
        }
        if (lot.minBid > 0 && (existing.minPrice === 0 || lot.minBid < existing.minPrice)) {
          existing.minPrice = lot.minBid;
        }
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.city.localeCompare(b.city, "pt-BR")
    );
  }, [lots]);

  const handleSelectCityFromHub = (
    cityName: string,
    coords?: { lat: number; lng: number }
  ) => {
    hasUserInteractedRef.current = true;
    const isSame = filterCity === cityName;
    const nextCity = isSame ? "" : cityName;
    setFilterCity(nextCity);

    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (mapInstanceRef.current) {
      try {
        if (!nextCity) {
          mapInstanceRef.current.setView([-23.5505, -46.6333], 9, {
            animate: true,
          });
        } else if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
          const zoom =
            nextCity.toLowerCase() === "são paulo" ||
              nextCity.toLowerCase() === "sao paulo"
              ? 11
              : 12;
          mapInstanceRef.current.setView([coords.lat, coords.lng], zoom, {
            animate: true,
          });
        }
      } catch { }
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filterFinancing) count++;
    if (filterHighDiscount) count++;
    if (filterSecondStageOnly) count++;
    if (filterCity) count++;
    if (filterSource) count++;
    if (minValue) count++;
    if (maxValue) count++;
    if (filterFavoritesOnly) count++;
    return count;
  }, [filterFinancing, filterHighDiscount, filterSecondStageOnly, filterCity, filterSource, minValue, maxValue, filterFavoritesOnly]);

  // Referência da coluna de detalhes para resetar scroll ao topo
  const rightColumnRef = useRef<HTMLDivElement | null>(null);

  const openLotDetail = (lotId: string) => {
    hasUserInteractedRef.current = true;
    setSelectedId(lotId);
    setMobileTab("detail");
    try {
      if (typeof window !== "undefined") {
        window.scrollTo(0, 0);
      }
      if (rightColumnRef.current) {
        rightColumnRef.current.scrollTop = 0;
      }
    } catch { }
  };

  const openDossieModal = (lotId: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    hasUserInteractedRef.current = true;
    setSelectedId(lotId);
    if (hasActiveUserTrial) {
      router.push(`/leilaocom-ia/premium/analise/${encodeURIComponent(lotId)}`);
      return;
    }
    setModalMode(unlockedLots[lotId] ? "dossie_view" : "dossie_checkout");
  };

  useEffect(() => {
    if (mobileTab === "detail") {
      try {
        if (typeof window !== "undefined") {
          window.scrollTo(0, 0);
        }
        if (rightColumnRef.current) {
          rightColumnRef.current.scrollTop = 0;
        }
      } catch { }
    }
  }, [mobileTab, selectedId]);

  // Modais: Advogado / Financiamento / Checkout Dossiê R$ 49,90 / Visualização Dossiê Completo
  const [modalMode, setModalMode] = useState<
    null | "lawyer" | "credit" | "dossie_checkout" | "dossie_view"
  >(null);
  const [mobileMapPreviewLotId, setMobileMapPreviewLotId] = useState<string | null>(null);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadBudget, setLeadBudget] = useState("");

  // Referências do Mapa Interativo (Leaflet + CARTO Voyager)
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<Record<string, any>>({});
  const [mapReady, setMapReady] = useState(false);

  const sharedLotTargetRef = useRef<{ lat: number; lng: number } | null>(null);

  // Busca os leilões de SP (com cache diário de 24h no servidor)
  const fetchLiveAuctions = async () => {
    setLoadingLots(true);
    try {
      const res = await fetch(`/api/leiloes?uf=sp`);
      const data = await res.json();
      if (data?.lots && Array.isArray(data.lots)) {
        setLots(data.lots);
        if (data.updatedAt) setUpdatedAtLabel(data.updatedAt);

        const searchParams =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : null;
        const urlLoteParam = searchParams?.get("lote")?.trim() || null;
        const urlCidadeParam = searchParams?.get("cidade")?.trim() || null;
        const urlBuscaParam = searchParams?.get("busca")?.trim() || null;

        if (urlBuscaParam) {
          setSearchQuery(urlBuscaParam);
        }

        if (urlCidadeParam) {
          const targetSlug = slugifyTerm(urlCidadeParam);
          const cityMatch = data.lots.find(
            (l: ScrapedAuctionLot) => slugifyTerm(l.city) === targetSlug
          );
          if (cityMatch) {
            hasUserInteractedRef.current = true;
            setFilterCity(cityMatch.city);
            setSelectedId(cityMatch.id);
            if (Number.isFinite(cityMatch.lat) && Number.isFinite(cityMatch.lng)) {
              sharedLotTargetRef.current = {
                lat: cityMatch.lat,
                lng: cityMatch.lng,
              };
              if (mapInstanceRef.current) {
                try {
                  mapInstanceRef.current.setView(
                    [cityMatch.lat, cityMatch.lng],
                    12,
                    { animate: false }
                  );
                } catch { }
              }
            }
          }
        }

        if (urlLoteParam) {
          const normParam = urlLoteParam.toLowerCase();
          const matchedLot = data.lots.find(
            (l: ScrapedAuctionLot) =>
              (l.id || "").toLowerCase() === normParam ||
              (l.code || "").toLowerCase() === normParam ||
              (l.id || "").toLowerCase().endsWith(`-${normParam}`)
          );
          if (matchedLot) {
            hasUserInteractedRef.current = true;
            setSelectedId(matchedLot.id);
            setMobileTab("detail");
            if (Number.isFinite(matchedLot.lat) && Number.isFinite(matchedLot.lng)) {
              sharedLotTargetRef.current = { lat: matchedLot.lat, lng: matchedLot.lng };
              if (mapInstanceRef.current) {
                try {
                  mapInstanceRef.current.setView([matchedLot.lat, matchedLot.lng], 14, {
                    animate: false,
                  });
                } catch { }
              }
            }
            return;
          }
        }

        if (data.lots.length > 0) {
          setSelectedId(data.lots[0].id);
        }
      }
    } catch (err) {
      console.error("Erro ao carregar leilões:", err);
    } finally {
      setLoadingLots(false);
    }
  };

  useEffect(() => {
    fetchLiveAuctions();
  }, []);

  // Quando o mapa termina de inicializar após abertura via link compartilhado (?lote=...), centraliza no lote
  useEffect(() => {
    if (mapReady && mapInstanceRef.current && sharedLotTargetRef.current) {
      const { lat, lng } = sharedLotTargetRef.current;
      try {
        mapInstanceRef.current.setView([lat, lng], 14, { animate: false });
      } catch { }
    }
  }, [mapReady]);

  // Busca inteligente por CEP via ViaCEP automática
  const [cepResolvedNeighborhood, setCepResolvedNeighborhood] = useState<string>("");
  const [cepResolvedCity, setCepResolvedCity] = useState<string>("");

  useEffect(() => {
    const rawDigits = searchQuery.replace(/\D/g, "");
    if (rawDigits.length === 8) {
      fetch(`https://viacep.com.br/ws/${rawDigits}/json/`)
        .then((res) => res.json())
        .then((data) => {
          if (data && data.bairro) {
            setCepResolvedNeighborhood(data.bairro);
            setCepResolvedCity(data.localidade || "");
          } else {
            setCepResolvedNeighborhood("");
            setCepResolvedCity("");
          }
        })
        .catch(() => {
          setCepResolvedNeighborhood("");
          setCepResolvedCity("");
        });
    } else {
      setCepResolvedNeighborhood("");
      setCepResolvedCity("");
    }
  }, [searchQuery]);

  // Filtragem com suporte a Bairro, CEP, Cidade e Expansão de Raio Automática (<= 6 km)
  const { filteredLots, proximityNotice, lotDistances } = useMemo(() => {
    const minNum = minValue ? parseInt(minValue.replace(/\D/g, ""), 10) : 0;
    const maxNum = maxValue ? parseInt(maxValue.replace(/\D/g, ""), 10) : Infinity;

    const normQuery = normalizeTerm(searchQuery);
    const normCepBairro = normalizeTerm(cepResolvedNeighborhood);
    const normCepCity = normalizeTerm(cepResolvedCity);

    const applySort = (list: ScrapedAuctionLot[]) => {
      const copy = [...list];
      if (sortOrder === "price_asc") {
        return copy.sort((a, b) => a.minBid - b.minBid);
      }
      return copy.sort((a, b) => b.discountPct - a.discountPct);
    };

    // 1. Aplica filtros base (Valor, Financiamento, ROI > 18%, 2ª Praça, Cidade, Leiloeiro e Favoritos)
    const baseLots = lots.filter((lot) => {
      const matchesFinancing = !filterFinancing || lot.acceptsFinancing;
      const matchesRoi18 =
        !filterHighDiscount || computeLotViability(lot).netRoiPct > 18;
      const matchesSecondStage = !filterSecondStageOnly || isLotSecondStage(lot);
      const matchesCity = !filterCity || (lot.city || "").trim() === filterCity;
      const matchesSource =
        !filterSource || (lot.source || "").trim() === filterSource;
      const matchesFavorite = !filterFavoritesOnly || Boolean(favorites[lot.id]);
      const matchesMin = isNaN(minNum) || minNum === 0 || lot.minBid >= minNum;
      const matchesMax = isNaN(maxNum) || maxNum === Infinity || lot.minBid <= maxNum;
      return (
        matchesFinancing &&
        matchesRoi18 &&
        matchesSecondStage &&
        matchesCity &&
        matchesSource &&
        matchesFavorite &&
        matchesMin &&
        matchesMax
      );
    });

    if (!normQuery && !normCepBairro) {
      return {
        filteredLots: applySort(baseLots),
        proximityNotice: null,
        lotDistances: {} as Record<string, number>,
      };
    }

    // 2. Tenta correspondência textual direta
    const directMatches = baseLots.filter((lot) => {
      const normNeighborhood = normalizeTerm(lot.neighborhood);
      const normTitle = normalizeTerm(lot.title);
      const normAddress = normalizeTerm(lot.address);
      const normCity = normalizeTerm(lot.city);
      const normCode = normalizeTerm(lot.code);
      const normSeller = normalizeTerm(lot.seller);

      return (
        (normQuery &&
          (normNeighborhood.includes(normQuery) ||
            normTitle.includes(normQuery) ||
            normAddress.includes(normQuery) ||
            normCity.includes(normQuery) ||
            normCode.includes(normQuery) ||
            normSeller.includes(normQuery))) ||
        (normCepBairro &&
          (normNeighborhood.includes(normCepBairro) ||
            normCepBairro.includes(normNeighborhood) ||
            normAddress.includes(normCepBairro))) ||
        (normCepCity && normCity.includes(normCepCity))
      );
    });

    if (directMatches.length > 0) {
      return {
        filteredLots: applySort(directMatches),
        proximityNotice: null,
        lotDistances: {} as Record<string, number>,
      };
    }

    // 3. REGRA DE EXPANSÃO DE RAIO QUANDO NÃO HÁ MATCH DIRETO (ex: "Moema" ou CEP sem lote estrito hoje)
    const termToLocate = normCepBairro || normQuery;
    let targetCoords: [number, number] | null = null;
    let locationLabel = cepResolvedNeighborhood || searchQuery.trim();

    for (const [name, coords] of Object.entries(SEARCH_LOCATIONS_COORDS)) {
      if (termToLocate.includes(name) || name.includes(termToLocate)) {
        targetCoords = coords;
        locationLabel = name.charAt(0).toUpperCase() + name.slice(1);
        break;
      }
    }

    if (targetCoords) {
      const distances: Record<string, number> = {};
      const nearby: { lot: ScrapedAuctionLot; dist: number }[] = [];

      baseLots.forEach((lot) => {
        const d = calculateDistanceKm(
          targetCoords![0],
          targetCoords![1],
          lot.lat,
          lot.lng
        );
        distances[lot.id] = Math.round(d * 10) / 10;
        if (d <= 12) {
          nearby.push({ lot, dist: d });
        }
      });

      nearby.sort((a, b) => a.dist - b.dist);

      if (nearby.length > 0) {
        // Seleciona preferencialmente os lotes dentro de até ~6.5km, ou os mais próximos até 10km
        const within6km = nearby.filter((item) => item.dist <= 6.5);
        const finalSelection = within6km.length >= 2 ? within6km : nearby.slice(0, 8);
        const lotsResult = finalSelection.map((item) => item.lot);

        const maxFoundDist = Math.max(...finalSelection.map((i) => i.dist));
        const radiusDisplay = Math.ceil(maxFoundDist);

        const nearbyNeighborhoods = Array.from(
          new Set(lotsResult.map((l) => l.neighborhood || l.city))
        ).slice(0, 4);

        return {
          filteredLots: applySort(lotsResult),
          proximityNotice: {
            term: locationLabel,
            radiusKm: Math.max(5, radiusDisplay),
            count: lotsResult.length,
            neighborhoods: nearbyNeighborhoods,
          },
          lotDistances: distances,
        };
      }
    }

    return {
      filteredLots: [],
      proximityNotice: null,
      lotDistances: {} as Record<string, number>,
    };
  }, [
    lots,
    searchQuery,
    cepResolvedNeighborhood,
    cepResolvedCity,
    filterFinancing,
    filterHighDiscount,
    filterSecondStageOnly,
    filterCity,
    filterSource,
    filterFavoritesOnly,
    favorites,
    minValue,
    maxValue,
    sortOrder,
  ]);

  const selectedLot = useMemo(() => {
    return (
      filteredLots.find((l) => l.id === selectedId) ||
      filteredLots[0] ||
      lots[0] ||
      null
    );
  }, [filteredLots, lots, selectedId]);

  const mobileMapPreviewLot = useMemo(() => {
    if (!mobileMapPreviewLotId) return null;
    return lots.find((l) => l.id === mobileMapPreviewLotId) || null;
  }, [lots, mobileMapPreviewLotId]);

  const viability = useMemo(() => {
    if (!selectedLot) return null;
    return computeLotViability(selectedLot);
  }, [selectedLot]);

  const selectedLotPhotos = useMemo(() => {
    if (!selectedLot) return [];
    const list: string[] = [];
    const addPhoto = (u?: string | null) => {
      if (!u || typeof u !== "string") return;
      const upgraded = u.trim().replace(/_(?:320x240|670x380)(\.[a-z]+)$/i, "_1024x768$1");
      if (upgraded && !list.includes(upgraded)) {
        list.push(upgraded);
      }
    };
    if (Array.isArray(selectedLot.images)) {
      selectedLot.images.forEach(addPhoto);
    }
    addPhoto(selectedLot.imageUrl);
    return list;
  }, [selectedLot?.id, selectedLot?.imageUrl, selectedLot?.images]);

  useEffect(() => {
    setActivePhotoIdx(0);
  }, [selectedLot?.id]);

  // Busca os dados factuais da página do lote (cacheado por 24h no servidor)
  const triggerDeepAnalysis = async (lot: ScrapedAuctionLot) => {
    if (!lot?.sourceUrl || analyzedCache[lot.id]) return;

    setAnalyzingId(lot.id);
    try {
      const res = await fetch("/api/leiloes/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceUrl: lot.sourceUrl,
          title: lot.title,
          modality: lot.modality,
          minBid: lot.minBid,
          marketValue: lot.marketValue,
        }),
      });

      if (!res.ok) return;
      const result = await res.json();

      setAnalyzedCache((prev) => ({ ...prev, [lot.id]: true }));
      setLots((prev) =>
        prev.map((item) => {
          if (item.id !== lot.id) return item;
          const safeLat =
            typeof result.exactLat === "number" && Number.isFinite(result.exactLat)
              ? result.exactLat
              : item.lat;
          const safeLng =
            typeof result.exactLng === "number" && Number.isFinite(result.exactLng)
              ? result.exactLng
              : item.lng;

          const rawChecklist = result.aiChecklist || {};
          const toSafeStr = (val: any, fallback: string) =>
            typeof val === "string" && val.trim()
              ? val.trim()
              : val && typeof val === "object"
                ? Object.values(val).filter(Boolean).join(" ") || fallback
                : fallback;

          return {
            ...item,
            imageUrl:
              typeof result.imageUrl === "string" && result.imageUrl
                ? result.imageUrl
                : item.imageUrl,
            images:
              Array.isArray(result.images) && result.images.length > 0
                ? result.images
                : item.images,
            lat: safeLat,
            lng: safeLng,
            minBid:
              typeof result.minBid === "number" && result.minBid > 0
                ? result.minBid
                : item.minBid,
            marketValue:
              typeof result.marketValue === "number" && result.marketValue > 0
                ? result.marketValue
                : item.marketValue,
            discountPct:
              typeof result.discountPct === "number"
                ? result.discountPct
                : item.discountPct,
            isSecondPraca:
              typeof result.isSecondPraca === "boolean"
                ? result.isSecondPraca
                : item.isSecondPraca,
            modality:
              typeof result.modality === "string" &&
              result.modality === "Extrajudicial" &&
              item.modality.toLowerCase().includes("extrajudicial")
                ? item.modality
                : typeof result.modality === "string" && result.modality
                  ? result.modality
                  : item.modality,
            riskLevel: result.riskLevel || item.riskLevel,
            riskScore:
              typeof result.riskScore === "number"
                ? result.riskScore
                : item.riskScore,
            occupancy: result.occupancy || item.occupancy,
            acceptsFinancing:
              typeof result.acceptsFinancing === "boolean"
                ? result.acceptsFinancing
                : item.acceptsFinancing,
            auctionDate:
              typeof result.auctionDate === "string" && result.auctionDate
                ? result.auctionDate
                : item.auctionDate,
            aiSummary: toSafeStr(result.aiSummary, item.aiSummary),
            aiChecklist: {
              debts: toSafeStr(rawChecklist.debts, item.aiChecklist?.debts || ""),
              matriculaStatus: toSafeStr(
                rawChecklist.matriculaStatus,
                item.aiChecklist?.matriculaStatus || ""
              ),
              paymentRule: toSafeStr(
                rawChecklist.paymentRule,
                item.aiChecklist?.paymentRule || ""
              ),
              lawyerAlert: toSafeStr(
                rawChecklist.lawyerAlert,
                item.aiChecklist?.lawyerAlert || ""
              ),
            },
            documentsRead: Array.isArray(result.documentsRead) && result.documentsRead.length > 0
              ? result.documentsRead
              : item.documentsRead,
          };
        })
      );
    } catch (e) {
      console.error("Erro na leitura do lote:", e);
    } finally {
      setAnalyzingId(null);
    }
  };

  useEffect(() => {
    if (selectedLot && !analyzedCache[selectedLot.id]) {
      triggerDeepAnalysis(selectedLot);
    }
  }, [selectedLot?.id]);

  useEffect(() => {
    setVisibleListCount(24);
  }, [
    searchQuery,
    filterCity,
    filterSource,
    filterFinancing,
    filterHighDiscount,
    filterSecondStageOnly,
    filterFavoritesOnly,
    minValue,
    maxValue,
    sortOrder,
  ]);

  // Inicializa Leaflet via CDN sob demanda (somente quando o usuário abre o Mapa)
  useEffect(() => {
    if (typeof window === "undefined" || !shouldLoadMap) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let handleResize: (() => void) | null = null;
    const SP_CENTER: [number, number] = [-23.5505, -46.6333];
    const SP_MACRO_ZOOM = 9;

    const ensureLeafletScript = (): Promise<any> => {
      if ((window as any).L) return Promise.resolve((window as any).L);
      if ((window as any).__leafletLoadingPromise) {
        return (window as any).__leafletLoadingPromise;
      }

      (window as any).__leafletLoadingPromise = new Promise<any>((resolve) => {
        if (!document.getElementById("leaflet-css")) {
          const link = document.createElement("link");
          link.id = "leaflet-css";
          link.rel = "stylesheet";
          link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
          document.head.appendChild(link);
        }

        const script = document.createElement("script");
        script.id = "leaflet-js-sdk";
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.async = true;
        script.onload = () => resolve((window as any).L);
        script.onerror = () => {
          const fallback = document.createElement("script");
          fallback.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js";
          fallback.async = true;
          fallback.onload = () => resolve((window as any).L);
          fallback.onerror = () => resolve(null);
          document.body.appendChild(fallback);
        };
        document.body.appendChild(script);
      });

      return (window as any).__leafletLoadingPromise;
    };

    const initMap = async () => {
      const L = await ensureLeafletScript();
      if (cancelled || !L || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      if ((mapContainerRef.current as any)._leaflet_id) {
        (mapContainerRef.current as any)._leaflet_id = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: SP_CENTER,
        zoom: SP_MACRO_ZOOM,
        zoomSnap: 1,
        zoomDelta: 1,
        minZoom: 5,
        maxZoom: 18,
        zoomControl: false,
      });

      L.tileLayer("/api/leiloes/tile?z={z}&x={x}&y={y}&r={r}", {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        maxZoom: 20,
      }).addTo(map);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      map.on("dragstart", () => {
        hasUserInteractedRef.current = true;
      });

      mapInstanceRef.current = map;
      setMapReady(true);

      const enforceSpFocus = () => {
        if (cancelled || !mapInstanceRef.current || !mapContainerRef.current) return;
        if (
          mapContainerRef.current.clientWidth === 0 ||
          mapContainerRef.current.clientHeight === 0
        ) {
          return;
        }
        try {
          mapInstanceRef.current.invalidateSize({ pan: false });
          if (!hasUserInteractedRef.current) {
            mapInstanceRef.current.setView(SP_CENTER, SP_MACRO_ZOOM, { animate: false });
          }
        } catch { }
      };

      enforceSpFocus();
      setTimeout(enforceSpFocus, 60);
      setTimeout(enforceSpFocus, 220);
      setTimeout(enforceSpFocus, 550);

      if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
        resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
              enforceSpFocus();
            }
          }
        });
        resizeObserver.observe(mapContainerRef.current);
      }

      handleResize = () => enforceSpFocus();
      window.addEventListener("resize", handleResize);
      window.addEventListener("orientationchange", handleResize);
    };

    initMap();

    return () => {
      cancelled = true;
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (handleResize) {
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("orientationchange", handleResize);
      }
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch { }
        mapInstanceRef.current = null;
      }
      setMapReady(false);
    };
  }, [shouldLoadMap]);

  // Quando o usuário alterna para o mapa (mobile ou desktop), força recálculo das dimensões do Leaflet sem alterar o zoom atual
  useEffect(() => {
    if (mapReady && mapInstanceRef.current && (mobileTab === "map" || desktopViewMode === "map")) {
      const fix = () => {
        if (!mapInstanceRef.current || !mapContainerRef.current) return;
        if (
          mapContainerRef.current.clientWidth === 0 ||
          mapContainerRef.current.clientHeight === 0
        ) {
          return;
        }
        try {
          mapInstanceRef.current.invalidateSize({ pan: false });
          if (!hasUserInteractedRef.current) {
            mapInstanceRef.current.setView([-23.5505, -46.6333], 9, { animate: false });
          }
        } catch { }
      };
      setTimeout(fix, 50);
      setTimeout(fix, 200);
      setTimeout(fix, 500);
    }
  }, [mobileTab, desktopViewMode, mapReady]);

  // Quando os lotes terminam de carregar da API, garante que o mapa permaneça perfeitamente focado em SP
  useEffect(() => {
    if (mapReady && mapInstanceRef.current && !hasUserInteractedRef.current && lots.length > 0) {
      setTimeout(() => {
        if (
          mapInstanceRef.current &&
          mapContainerRef.current &&
          mapContainerRef.current.clientWidth > 0 &&
          !hasUserInteractedRef.current
        ) {
          try {
            mapInstanceRef.current.invalidateSize({ pan: false });
            mapInstanceRef.current.setView([-23.5505, -46.6333], 9, { animate: false });
          } catch { }
        }
      }, 120);
    }
  }, [lots.length, mapReady]);

  // Renderiza pins harmoniosos no mapa (Paleta finHouse: Navy + Branco + Verde Esmeralda)
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    const L = (window as any).L;
    const map = mapInstanceRef.current;

    Object.values(markersRef.current).forEach((m: any) => {
      try {
        m.remove();
      } catch { }
    });
    markersRef.current = {};

    filteredLots.forEach((lot) => {
      const isSelected = lot.id === selectedLot?.id;
      const dotColor = lot.acceptsFinancing ? "#059669" : "#0F3B78";

      const bg = isSelected ? "#0F2744" : "#FFFFFF";
      const text = isSelected ? "#FFFFFF" : "#0F172A";
      const border = isSelected ? "#0F2744" : "#CBD5E1";
      const scale = isSelected ? "scale(1.08)" : "scale(1)";
      const zIndex = isSelected ? 900 : 100;

      const discountLabel =
        lot.discountPct > 0
          ? `-${lot.discountPct}%`
          : lot.source === "Portal Zuk"
            ? "ZUK"
            : lot.source === "Mega Leilões"
              ? "ML"
              : lot.source === "Sold Leilões"
                ? "SL"
                : lot.source === "Superbid"
                  ? "SB"
                  : lot.source === "Sodré Santoro"
                    ? "SS"
                    : lot.source === "Biasi Leilões"
                      ? "BS"
                      : lot.source === "Frazão Leilões"
                        ? "FZ"
                        : lot.source === "Grupo Lance"
                          ? "GL"
                          : lot.source === "Banco do Brasil"
                            ? "BB"
                            : lot.source === "Caixa"
                              ? "CEF"
                              : "LOTE";

      const icon = L.divIcon({
        className: "finhouse-auction-pin",
        html: `
          <div style="
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: ${bg};
            color: ${text};
            border: 1.5px solid ${border};
            border-radius: 9999px;
            padding: 5px 12px;
            font-family: Inter, system-ui, sans-serif;
            font-size: 11.5px;
            font-weight: 700;
            white-space: nowrap;
            box-shadow: 0 4px 12px rgba(15, 39, 68, 0.16);
            transform: ${scale};
            transition: all 0.18s ease;
            cursor: pointer;
          ">
            <span style="width: 7px; height: 7px; border-radius: 9999px; background: ${dotColor}; display: inline-block;"></span>
            <span>${discountLabel}</span>
            <span style="opacity: 0.35; font-weight: 400;">|</span>
            <span style="font-weight: 600;">R$ ${Math.round(lot.minBid / 1000)}k</span>
          </div>
        `,
        iconSize: [115, 32],
        iconAnchor: [57, 16],
      });

      if (!Number.isFinite(lot.lat) || !Number.isFinite(lot.lng)) return;

      try {
        const marker = L.marker([lot.lat, lot.lng], {
          icon,
          zIndexOffset: zIndex,
        })
          .addTo(map)
          .on("click", () => {
            hasUserInteractedRef.current = true;
            setSelectedId(lot.id);
            // No mobile, mantém o mapa exatamente como está (sem dar zoom) e abre o modal com o card do lote
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setMobileMapPreviewLotId(lot.id);
            }
          });

        markersRef.current[lot.id] = marker;
      } catch { }
    });
  }, [mapReady, filteredLots, selectedLot]);

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLot) return;

    if (modalMode === "dossie_checkout") {
      setUnlockedLots((prev) => ({ ...prev, [selectedLot.id]: true }));
      setModalMode("dossie_view");
      return;
    }

    const msg =
      modalMode === "lawyer"
        ? `Olá! Vi o lote *${selectedLot.code} (${selectedLot.title} - ${selectedLot.neighborhood})* de ${selectedLot.source} no /leilaocom-ia da finHouse.\n\n• Lance Mínimo: ${formatBRL(
          selectedLot.minBid
        )} (-${selectedLot.discountPct}%)\n• Link Oficial: ${selectedLot.sourceUrl
        }\n\nQuero falar com o Advogado Especialista parceiro para validar a due diligence processual antes do lance.\n\nNome: ${leadName}\nWhatsApp: ${leadPhone}`
        : `Olá, equipe finHouse! Quero simular Financiamento para arrematar o lote *${selectedLot.code} (${selectedLot.title} - ${selectedLot.neighborhood})* no valor de ${formatBRL(
          selectedLot.minBid
        )}.\n\nLink do Leilão: ${selectedLot.sourceUrl}\nNome: ${leadName}\nWhatsApp: ${leadPhone}\nCapital próprio para entrada: ${leadBudget || "A definir"
        }`;

    window.open(
      `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
    setModalMode(null);
  };

  const isSelectedUnlocked = Boolean(
    hasActiveUserTrial || (selectedLot && unlockedLots[selectedLot.id])
  );

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans antialiased">
      {/* ─── HEADER UNIFICADO FINHOUSE (OPÇÃO B) ─── */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] shadow-xs transition-shadow">
        <div className="h-14 sm:h-16 px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-5 sm:gap-7 min-w-0">
            {/* Logo Institucional finHouse */}
            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <Image
                src="/logo.png"
                alt="finHouse"
                width={30}
                height={30}
                className="rounded-lg"
              />
              <span className="text-[17px] sm:text-[19px] font-bold tracking-[-0.02em] text-[#0F172A]">
                finHouse
              </span>
            </Link>

            {/* Navegação Unificada Desktop */}
            <nav className="hidden lg:flex items-center gap-1" aria-label="Navegação principal">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-full text-xs font-bold text-[#0F2744] bg-[#F1F5F9] transition-colors"
              >
                Leilões
              </Link>
              <Link
                href="/imoveis"
                className="px-3.5 py-2 rounded-full text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                Imóveis
              </Link>
              <Link
                href="/financiamento"
                className="px-3.5 py-2 rounded-full text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                Financiamento
              </Link>
              <Link
                href="/parcerias"
                className="px-3.5 py-2 rounded-full text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
              >
                Parcerias
              </Link>
            </nav>
          </div>

          {/* Ações à Direita: Switch Mapa/Lista (Desktop) + Screener (Desktop) + Menu Minimalista de Conta/Login */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Switch Desktop: Lista de Lotes vs Mapa */}
            <div
              className="hidden lg:inline-flex items-center p-0.5 rounded-full bg-[#F1F5F9] border border-[#E2E8F0]"
              role="group"
              aria-label="Alternar visualização entre lista e mapa"
            >
              <button
                type="button"
                onClick={() => setDesktopViewMode("list")}
                className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${desktopViewMode === "list"
                  ? "bg-[#0F2744] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
                  }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Lista ({filteredLots.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDesktopViewMode("map");
                  setTimeout(() => {
                    if (mapInstanceRef.current) {
                      try {
                        mapInstanceRef.current.invalidateSize();
                      } catch { }
                    }
                  }, 120);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${desktopViewMode === "map"
                  ? "bg-[#0F2744] text-white shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
                  }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>Mapa</span>
              </button>
            </div>

            <Link
              href="/leilaocom-ia/premium"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F2744] hover:bg-[#0A1B30] text-white font-semibold text-xs transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Screener</span>
            </Link>

            {/* Pílula Única de Conta / Login */}
            <div ref={accountMenuRef} className="relative">
              {!user ? (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#CBD5E1] hover:border-[#0F2744] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5 text-[#475569]" />
                  <span>Entrar</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full border border-[#E2E8F0] hover:border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#0F172A] transition-colors cursor-pointer"
                    title="Minha conta e acesso"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#0F2744] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      {(user.fullName || user.email || "U")
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                    {access?.plan === "premium" || access?.plan === "admin" ? (
                      <span className="text-[10px] font-bold text-[#0F2744] bg-[#F1F5F9] px-1.5 py-0.5 rounded-full">
                        PRO
                      </span>
                    ) : access && !access.isActive ? (
                      <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-full">
                        Renovar
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">
                        {access?.daysLeft ?? 15}d
                      </span>
                    )}
                    <ChevronDown className="w-3 h-3 text-[#64748B]" />
                  </button>

                  {accountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-2 z-50">
                      <div className="px-3 py-2.5 border-b border-[#F1F5F9] space-y-1.5">
                        <div className="text-xs font-bold text-[#0F172A] truncate">
                          {user.fullName || user.username}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate">
                          {user.email}
                        </div>
                        <div className="pt-1">
                          {access?.plan === "premium" || access?.plan === "admin" ? (
                            <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50/80 border border-emerald-200/60 rounded-lg px-2 py-1">
                              Plano Semestral · Acesso ilimitado
                            </div>
                          ) : access && !access.isActive ? (
                            <div className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2 py-1">
                              Período grátis encerrado
                            </div>
                          ) : (
                            <div className="text-[11px] font-medium text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2 py-1">
                              Teste Grátis · <strong>{access?.daysLeft ?? 15} dias</strong> restantes (acesso ilimitado)
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="py-1.5 space-y-0.5">
                        <Link
                          href="/leilaocom-ia/premium"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <BarChart3 className="w-3.5 h-3.5 text-[#0F2744]" />
                            Screener &amp; Comparador
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                        </Link>
                        <Link
                          href="/leilaocom-ia/premium?tab=my_analyses"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <FileText className="w-3.5 h-3.5 text-[#0F2744]" />
                            Minhas Análises ({access?.analyzedLotIds?.length ?? 0})
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                        </Link>
                        <Link
                          href="/leilaocom-ia/premium/comparar"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Scale className="w-3.5 h-3.5 text-[#0F2744]" />
                            Comparar Lado a Lado
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                        </Link>
                      </div>

                      {access?.plan !== "premium" && access?.plan !== "admin" && (
                        <div className="px-1.5 pb-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              setUpgradeWhatsapp(access?.whatsapp || "");
                              setUpgradeModalOpen(true);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-left transition-colors cursor-pointer"
                          >
                            <div className="text-[11px] font-bold flex items-center justify-between">
                              <span>Assinar Plano Semestral</span>
                              <span>R$ 59,90</span>
                            </div>
                            <div className="text-[10px] text-slate-300 mt-0.5">
                              6 meses de acesso (&lt; R$ 10/mês)
                            </div>
                          </button>
                        </div>
                      )}

                      <div className="pt-1 border-t border-[#F1F5F9]">
                        <button
                          type="button"
                          onClick={async () => {
                            setAccountMenuOpen(false);
                            await logout();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#64748B] hover:text-rose-600 hover:bg-rose-50/50 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sair da conta</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Barra de Navegação Rápida no Mobile */}
        <nav
          className="lg:hidden px-3.5 py-1.5 border-t border-[#F1F5F9] flex items-center gap-1.5 overflow-x-auto bg-white"
          aria-label="Navegação principal mobile"
        >
          <Link
            href="/"
            className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#0F2744] text-white shrink-0"
          >
            Leilões
          </Link>
          <Link
            href="/imoveis"
            className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] shrink-0"
          >
            Imóveis
          </Link>
          <Link
            href="/financiamento"
            className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] shrink-0"
          >
            Financiamento
          </Link>
          <Link
            href="/parcerias"
            className="px-3 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] shrink-0"
          >
            Parcerias
          </Link>
        </nav>

        {/* Barra Compacta de Busca e Filtros (Desktop & Mobile) */}
        <div className="px-3.5 sm:px-6 py-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2 bg-white">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar bairro, CEP ou cidade em SP..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-full text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F3B78]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-[#94A3B8] hover:text-[#0F172A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowFilterModal(true)}
              className={`py-1.5 px-3 rounded-full text-xs font-semibold border flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${activeFilterCount > 0
                ? "bg-[#0F2744] text-white border-[#0F2744] shadow-xs"
                : "bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0F2744] hover:bg-slate-50"
                }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros</span>
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-white text-[#0F2744] text-[10px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setFilterSecondStageOnly(!filterSecondStageOnly)}
              className={`hidden md:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${filterSecondStageOnly
                ? "bg-[#0F2744] text-white border-[#0F2744]"
                : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                }`}
            >
              2ª Praça
            </button>

            <button
              type="button"
              onClick={() => setFilterFinancing(!filterFinancing)}
              className={`hidden md:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${filterFinancing
                ? "bg-[#0F2744] text-white border-[#0F2744]"
                : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                }`}
            >
              Financiável
            </button>

            <button
              type="button"
              onClick={() => setFilterFavoritesOnly(!filterFavoritesOnly)}
              className={`py-1.5 px-2.5 sm:px-3 rounded-full text-xs font-medium border flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer ${filterFavoritesOnly
                ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                : "bg-white text-[#475569] border-[#CBD5E1] hover:border-rose-400"
                }`}
              title="Ver imóveis favoritados"
            >
              <Heart
                className={`w-3.5 h-3.5 ${filterFavoritesOnly ? "fill-white text-white" : "text-rose-500"
                  }`}
              />
              <span className="hidden sm:inline">Salvos ({Object.keys(favorites).length})</span>
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterFinancing(false);
                  setFilterHighDiscount(false);
                  setFilterSecondStageOnly(false);
                  setFilterCity("");
                  setFilterSource("");
                  setFilterFavoritesOnly(false);
                  setMinValue("");
                  setMaxValue("");
                }}
                className="hidden sm:inline text-xs font-semibold text-rose-600 hover:text-rose-700 underline px-1 cursor-pointer shrink-0"
              >
                Limpar
              </button>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-2 shrink-0 text-xs text-[#64748B]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>Base SP ({updatedAtLabel})</span>
          </div>
        </div>
      </header>

      {/* ─── SELETOR DE ABA MOBILE (FEED DE IMÓVEIS VS MAPA) ─── */}
      <div className="lg:hidden flex items-center bg-white border-b border-[#E2E8F0] p-1.5 gap-1.5 z-20">
        <button
          type="button"
          onClick={() => setMobileTab("feed")}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${mobileTab === "feed" || mobileTab === "detail"
            ? "bg-[#0F2744] text-white shadow-xs"
            : "bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]"
            }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Ver Imóveis ({filteredLots.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setMobileTab("map");
            setTimeout(() => {
              if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
            }, 150);
          }}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${mobileTab === "map"
            ? "bg-[#0F2744] text-white shadow-xs"
            : "bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]"
            }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          Ver no Mapa
        </button>
      </div>

      {/* ─── BANNER DE EXPANSÃO DE RAIO QUANDO NÃO HÁ MATCH EXATO ─── */}
      {proximityNotice && (
        <div className="bg-blue-50/90 border-b border-blue-200/80 px-4 py-2.5 text-xs text-[#0F3B78] flex items-center gap-2.5 z-20">
          <Compass className="w-4 h-4 text-[#0F3B78] shrink-0 animate-pulse" />
          <div className="flex-1 leading-snug">
            <span>
              Não encontramos leilões com endereço exato em{" "}
              <strong>&ldquo;{proximityNotice.term}&rdquo;</strong> hoje.
            </span>{" "}
            <span className="font-semibold">
              Expandimos a busca para até {proximityNotice.radiusKm} km
            </span>{" "}
            <span>
              e encontramos <strong>{proximityNotice.count} leilões na vizinhança</strong>
              {proximityNotice.neighborhoods.length > 0 &&
                ` (${proximityNotice.neighborhoods.join(", ")})`}
              :
            </span>
          </div>
        </div>
      )}

      {/* ─── WORKSPACE SPLIT-VIEW: MAPA INTERATIVO + PAINEL DO LOTE ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 w-full max-w-full min-h-[calc(100vh-64px)] flex-1">
        {/* COLUNA ESQUERDA: MAPA INTERATIVO OU LISTA DE LOTES (DESKTOP) */}
        <div
          className={`w-full max-w-full min-w-0 overflow-hidden lg:col-span-7 relative flex-col border-b lg:border-b-0 lg:border-r border-[#E2E8F0] ${mobileTab === "map" ? "flex" : "hidden lg:flex"
            }`}
        >
          {/* MODO LISTA NO DESKTOP (GRADE 2 COLUNAS COM SCROLL DEDICADO) */}
          {desktopViewMode === "list" && (
            <div className="hidden lg:flex flex-col h-[calc(100vh-64px)] bg-[#F8FAFC]">
              {/* Barra Superior da Lista Desktop */}
              <div className="px-4 py-3 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0F172A]">
                    {filteredLots.length} imóveis em leilão em SP
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Clique em qualquer lote para abrir a ficha e o dossiê ao lado
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={sortOrder}
                    onChange={(e) =>
                      setSortOrder(e.target.value as "discount" | "price_asc")
                    }
                    className="text-xs font-medium bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg px-2.5 py-1.5 text-[#0F172A] focus:outline-none focus:border-[#0F3B78] cursor-pointer"
                    aria-label="Ordenar lotes"
                  >
                    <option value="discount">Maior desconto</option>
                    <option value="price_asc">Menor lance mínimo</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      setDesktopViewMode("map");
                      setTimeout(() => {
                        if (mapInstanceRef.current) {
                          try {
                            mapInstanceRef.current.invalidateSize();
                          } catch { }
                        }
                      }, 120);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-[#CBD5E1] text-xs font-semibold text-[#0F2744] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#0F3B78]" />
                    <span>Ver no Mapa</span>
                  </button>
                </div>
              </div>

              {/* Grade de Lotes no Desktop */}
              <div className="flex-1 overflow-y-auto p-4">
                {loadingLots ? (
                  <div className="flex items-center justify-center h-64 text-xs font-semibold text-[#0F3B78] gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Carregando leilões em SP...
                  </div>
                ) : filteredLots.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center space-y-2">
                    <p className="text-sm font-bold text-[#0F172A]">
                      Nenhum lote encontrado com esses filtros
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Tente limpar a busca ou ajustar o valor máximo / cidade selecionada.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3.5 pb-6 max-w-4xl mx-auto">
                    {filteredLots.slice(0, visibleListCount).map((lot) => {
                      const active = lot.id === selectedLot?.id;
                      const cardViability = computeLotViability(lot);
                      return (
                        <div
                          key={lot.id}
                          onClick={() => {
                            hasUserInteractedRef.current = true;
                            setSelectedId(lot.id);
                          }}
                          className={`group bg-white rounded-2xl border p-3 transition-all cursor-pointer flex flex-row gap-4 ${active
                            ? "border-[#0F2744] ring-2 ring-[#0F2744]/15 shadow-md"
                            : "border-[#E2E8F0] hover:border-[#CBD5E1] hover:shadow-sm"
                            }`}
                        >
                          {/* Foto horizontal estilo Airbnb com proporção 4:3 */}
                          <div className="relative w-52 xl:w-60 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 shrink-0 self-start">
                            {lot.imageUrl ? (
                              <img
                                src={toCardThumbUrl(lot.imageUrl)}
                                alt={lot.title}
                                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                loading="lazy"
                                decoding="async"
                                onError={(e) => {
                                  const el = e.currentTarget;
                                  if (el.src.includes("_670x380.")) {
                                    el.src = el.src.replace("_670x380.", "_320x240.");
                                  } else {
                                    el.style.display = "none";
                                  }
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                                <Landmark className="w-8 h-8 stroke-[1.5]" />
                                <span className="text-[11px] font-medium mt-1">
                                  Foto oficial no edital
                                </span>
                              </div>
                            )}

                            {/* Badges superiores */}
                            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-1.5 pointer-events-none">
                              <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                                {lot.discountPct > 0 && (
                                  <span className="bg-emerald-600/95 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-sm whitespace-nowrap">
                                    -{lot.discountPct}% OFF
                                  </span>
                                )}
                                <span className="bg-slate-900/75 backdrop-blur-md text-white text-[10px] font-medium px-2 py-0.5 rounded-full shadow-sm">
                                  {lot.source}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => toggleFavorite(lot.id, e)}
                                className="w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm cursor-pointer pointer-events-auto shrink-0 transition-transform active:scale-90"
                                title={
                                  favorites[lot.id]
                                    ? "Remover dos favoritos"
                                    : "Salvar nos favoritos"
                                }
                              >
                                <Heart
                                  className={`w-4 h-4 ${favorites[lot.id]
                                    ? "fill-rose-500 text-rose-500"
                                    : "text-[#0F172A] hover:text-rose-500"
                                    }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Conteúdo à direita estilo Airbnb */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-[#64748B] truncate">
                                  {lot.modality} · Lote {lot.code}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => handleShare(lot, e)}
                                  className="p-1.5 rounded-full hover:bg-slate-100 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer shrink-0"
                                  title="Compartilhar imóvel"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <h3 className="text-[15px] font-bold text-[#0F172A] line-clamp-1 leading-snug">
                                {lot.title}
                              </h3>

                              <div className="text-xs text-[#475569] truncate">
                                {lot.address}
                              </div>

                              {/* Linha sutil divisória estilo Airbnb + metadados */}
                              <div className="w-8 h-px bg-[#E2E8F0] my-1.5" />

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                                {lot.areaM2 && (
                                  <span className="font-medium text-[#334155]">
                                    {lot.areaM2} m²
                                  </span>
                                )}
                                <span>
                                  {isLotSecondStage(lot) ? "2ª Praça" : "1ª Praça"}
                                </span>
                                <span>
                                  {lot.acceptsFinancing
                                    ? "Financiável"
                                    : "Recursos próprios"}
                                </span>
                                <span>
                                  Encerra: {lot.auctionDate || "Ver no Edital"}
                                </span>
                              </div>
                            </div>

                            {/* Rodapé do card: ROI + Preço + Ações */}
                            <div className="pt-2.5 flex items-end justify-between gap-3">
                              <div
                                onClick={(e) => {
                                  if (!hasActiveUserTrial) openDossieModal(lot.id, e);
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] inline-flex items-center gap-3 text-[11px]"
                              >
                                {hasActiveUserTrial ? (
                                  <>
                                    <span className="text-[#475569]">
                                      ROI{" "}
                                      <strong className="text-emerald-700 font-bold">
                                        +{cardViability.netRoiPct}%
                                      </strong>
                                    </span>
                                    <span className="text-[#CBD5E1]">|</span>
                                    <span className="text-[#475569]">
                                      Teto{" "}
                                      <strong className="text-[#0F2744] font-bold">
                                        {formatBRL(cardViability.maxRecommendedBid)}
                                      </strong>
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <span className="flex items-center gap-1 text-[#475569]">
                                      <Lock className="w-3 h-3 text-[#0F2744] shrink-0" />
                                      <span>ROI e Lance Teto</span>
                                    </span>
                                    <span className="font-semibold text-emerald-700">
                                      15d grátis
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex items-end gap-3 shrink-0">
                                <div className="text-right">
                                  {lot.marketValue > lot.minBid && (
                                    <div className="text-[11px] text-[#94A3B8] line-through leading-none">
                                      {formatBRL(lot.marketValue)}
                                    </div>
                                  )}
                                  <div className="text-base font-bold text-[#0F172A] leading-tight mt-0.5">
                                    {lot.minBid > 0
                                      ? formatBRL(lot.minBid)
                                      : "Ver Edital"}
                                  </div>
                                  <div className="text-[10px] text-[#64748B]">
                                    lance mínimo
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      hasUserInteractedRef.current = true;
                                      setSelectedId(lot.id);
                                      setDesktopViewMode("map");
                                      setTimeout(() => {
                                        if (mapInstanceRef.current) {
                                          try {
                                            mapInstanceRef.current.invalidateSize();
                                            if (
                                              Number.isFinite(lot.lat) &&
                                              Number.isFinite(lot.lng)
                                            ) {
                                              mapInstanceRef.current.setView(
                                                [lot.lat, lot.lng],
                                                14,
                                                { animate: false }
                                              );
                                            }
                                          } catch { }
                                        }
                                      }, 140);
                                    }}
                                    className="p-2 rounded-xl border border-[#CBD5E1] text-[#0F2744] hover:bg-slate-50 transition-colors cursor-pointer"
                                    title="Localizar no mapa"
                                  >
                                    <MapPin className="w-4 h-4 text-[#0F3B78]" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => openDossieModal(lot.id, e)}
                                    className="px-3.5 py-2 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                                  >
                                    <span>Ver Dossiê</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {filteredLots.length > visibleListCount && (
                      <button
                        type="button"
                        onClick={() => setVisibleListCount((c) => c + 24)}
                        className="w-full py-3 rounded-xl bg-white hover:bg-slate-50 border border-[#CBD5E1] text-xs font-bold text-[#0F2744] transition-colors cursor-pointer"
                      >
                        Carregar mais imóveis ({filteredLots.length - visibleListCount} restantes)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Palco dedicado do Mapa com altura explícita no Mobile e flex-1 no Desktop */}
          <div className={`relative w-full h-[58vh] min-h-[400px] lg:h-auto lg:flex-1 lg:min-h-[600px] overflow-hidden bg-[#E2E8F0] ${desktopViewMode === "list" ? "lg:hidden" : ""}`}>
            <div
              ref={mapContainerRef}
              className="w-full h-full z-10"
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                width: "100%",
                height: "100%",
              }}
            />

            {/* Contador e Botão de Visão Macro no Topo do Mapa */}
            <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
              <div className="bg-white/95 backdrop-blur-sm border border-[#E2E8F0] rounded-full px-3.5 py-1.5 shadow-sm flex items-center gap-2.5 text-[11px] text-[#475569] pointer-events-auto">
                {loadingLots ? (
                  <span className="flex items-center gap-1.5 font-semibold text-[#0F3B78]">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Carregando leilões...
                  </span>
                ) : (
                  <>
                    <span className="font-semibold text-[#0F172A]">
                      {filteredLots.length} oportunidades em SP
                    </span>
                    <span className="text-[#CBD5E1]">|</span>
                    <span className="hidden sm:inline text-[#64748B]">
                      Mega, Zuk, Superbid, Sold &amp; Sodré
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (mapInstanceRef.current) {
                    hasUserInteractedRef.current = false;
                    try {
                      mapInstanceRef.current.setView([-23.5505, -46.6333], 9, { animate: false });
                    } catch { }
                  }
                }}
                className="bg-white/95 backdrop-blur-sm border border-[#CBD5E1] hover:border-[#0F2744] rounded-full px-3 py-1.5 shadow-sm text-[11px] font-semibold text-[#0F2744] hover:bg-slate-50 transition-colors pointer-events-auto flex items-center gap-1.5 cursor-pointer shrink-0"
                title="Centralizar na cidade de São Paulo com 5x zoom out"
              >
                <Compass className="w-3.5 h-3.5 text-[#0F3B78]" />
                <span>Visão Macro SP (5x)</span>
              </button>
            </div>
          </div>

          {/* Carrossel Inferior de Lotes no Mapa (renderizado somente quando o mapa está ativo) */}
          {(desktopViewMode === "map" || mobileTab === "map") && (
          <div className={`w-full max-w-full bg-white border-t border-[#E2E8F0] px-3 py-2.5 z-20 overflow-x-auto ${desktopViewMode === "list" ? "lg:hidden" : ""}`}>
            <div className="flex items-center gap-2.5">
              {filteredLots.slice(0, 40).map((lot) => {
                const active = lot.id === selectedLot?.id;
                const dist = lotDistances[lot.id];
                return (
                  <div
                    key={lot.id}
                    onClick={() => {
                      hasUserInteractedRef.current = true;
                      setSelectedId(lot.id);
                      if (typeof window !== "undefined" && window.innerWidth < 1024) {
                        setMobileMapPreviewLotId(lot.id);
                      }
                    }}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl border transition-all shrink-0 w-[295px] sm:w-[325px] cursor-pointer ${active
                      ? "bg-[#0F2744] text-white border-[#0F2744] shadow-md ring-2 ring-[#0F2744]/25"
                      : "bg-[#F8FAFC] hover:bg-white text-[#0F172A] border-[#E2E8F0]"
                      }`}
                  >
                    {/* Thumbnail com Foto Real do Lote */}
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                      {lot.imageUrl ? (
                        <img
                          src={toCardThumbUrl(lot.imageUrl)}
                          alt={lot.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-400">
                          <Landmark className="w-6 h-6 stroke-[1.5]" />
                        </div>
                      )}
                      {lot.discountPct > 0 && (
                        <span className="absolute bottom-1 left-1 bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-xs">
                          -{lot.discountPct}%
                        </span>
                      )}

                      {/* Botão Favoritar na Thumbnail */}
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(lot.id, e)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-white/90 hover:bg-white shadow-xs z-10 cursor-pointer active:scale-90 transition-transform"
                        title={favorites[lot.id] ? "Remover dos favoritos" : "Salvar nos favoritos"}
                      >
                        <Heart
                          className={`w-3 h-3 transition-colors ${favorites[lot.id]
                            ? "fill-rose-500 text-rose-500"
                            : "text-slate-600 hover:text-rose-500"
                            }`}
                        />
                      </button>
                    </div>

                    {/* Detalhes do Imóvel: Bairro, Cidade, Rua e Preço */}
                    <div className="min-w-0 flex-1 flex flex-col justify-between h-20 py-0.5">
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider opacity-85 truncate">
                            {lot.source} · {lot.neighborhood}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold opacity-95 truncate leading-tight">
                          {lot.city}/SP
                        </div>
                        <div className="text-[10px] opacity-70 truncate mt-0.5">
                          {lot.address}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-black/5 dark:border-white/10">
                        <div className="text-xs font-bold truncate">
                          {lot.minBid > 0 ? formatBRL(lot.minBid) : "Sob Consulta"}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleShare(lot, e)}
                            className={`p-1 rounded-lg border text-[10px] flex items-center justify-center transition-colors cursor-pointer ${active
                              ? "border-white/30 text-white hover:bg-white/10"
                              : "border-[#CBD5E1] text-[#0F2744] hover:bg-slate-100"
                              }`}
                            title="Compartilhar imóvel"
                          >
                            <Share2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => openDossieModal(lot.id, e)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-0.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer ${active
                              ? "bg-white text-[#0F2744] hover:bg-slate-100 shadow-xs"
                              : "bg-[#0F2744] text-white hover:bg-[#0A1B30]"
                              }`}
                          >
                            Ver Dossiê
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </div>

        {/* COLUNA DIREITA: FEED DE IMÓVEIS (MOBILE) OU DETALHES DO LOTE (DESKTOP & MOBILE DETAIL) */}
        <div
          ref={rightColumnRef}
          className={`w-full max-w-full min-w-0 overflow-x-hidden lg:col-span-5 bg-white flex-col h-full overflow-y-auto ${mobileTab !== "map" ? "flex" : "hidden lg:flex"
            }`}
        >
          {/* MODO 1 (MOBILE): FEED VERTICAL CONTÍNUO COM FOTOS GRANDES (ESTILO AIRBNB / QUINTOANDAR) */}
          {mobileTab === "feed" && (
            <div className="lg:hidden p-3.5 space-y-4 pb-24">
              {/* Topo do Feed com Contador, Comparador e Mapa */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0F172A] truncate">
                    {filteredLots.length} Imóveis em SP
                  </div>
                  <div className="text-[10px] text-[#64748B] truncate">
                    Toque no imóvel para ficha e documentos
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href="/leilaocom-ia/premium"
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0F2744] hover:bg-[#0A1B30] text-white flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <BarChart3 className="w-3 h-3 shrink-0" />
                    <span>Comparador</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileTab("map");
                      setTimeout(() => {
                        if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
                      }, 150);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F8FAFC] text-[#0F2744] border border-[#CBD5E1] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MapPin className="w-3 h-3 text-[#0F3B78] shrink-0" />
                    <span className="whitespace-nowrap">Mapa</span>
                  </button>
                </div>
              </div>

              {/* Lista Vertical de Cards no Feed */}
              {filteredLots.slice(0, visibleListCount).map((lot, idx) => {
                const cardViability = computeLotViability(lot);
                return (
                  <React.Fragment key={lot.id}>
                    <div
                      onClick={() => openLotDetail(lot.id)}
                      className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer"
                    >
                      {/* Foto Principal Limpa com Desconto + Favoritar/Share */}
                      <div className="relative h-48 sm:h-52 w-full bg-slate-100">
                        {lot.imageUrl ? (
                          <img
                            src={toCardThumbUrl(lot.imageUrl)}
                            alt={lot.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                            <Landmark className="w-10 h-10 stroke-[1.5]" />
                            <span className="text-[11px] font-medium mt-1">Foto oficial no edital</span>
                          </div>
                        )}

                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
                          <div className="flex items-center gap-1.5 pointer-events-auto">
                            {lot.discountPct > 0 && (
                              <span className="bg-emerald-600/95 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap">
                                -{lot.discountPct}% OFF
                              </span>
                            )}
                            <span className="bg-slate-900/75 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full shadow-sm">
                              {lot.source}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 pointer-events-auto">
                            <button
                              type="button"
                              onClick={(e) => handleShare(lot, e)}
                              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-md text-[#0F172A] flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                              title="Compartilhar imóvel"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleFavorite(lot.id, e)}
                              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-md flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                              title={favorites[lot.id] ? "Remover dos favoritos" : "Salvar nos favoritos"}
                            >
                              <Heart
                                className={`w-4 h-4 transition-colors ${favorites[lot.id]
                                  ? "fill-rose-500 text-rose-500"
                                  : "text-[#0F172A] hover:text-rose-500"
                                  }`}
                              />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Dados do Imóvel Limpos */}
                      <div className="p-4 space-y-2.5">
                        <div>
                          <div className="text-[11px] font-medium text-[#64748B]">
                            {lot.modality} · Lote {lot.code}
                          </div>
                          <h3 className="text-sm font-bold text-[#0F172A] line-clamp-2 leading-snug mt-0.5">
                            {lot.title}
                          </h3>
                          <div className="text-xs text-[#475569] truncate mt-1">
                            {lot.address}
                          </div>
                        </div>

                        {/* Data e Área */}
                        <div className="flex items-center justify-between text-xs text-[#64748B] pt-0.5">
                          <span className="truncate">
                            Encerramento: {lot.auctionDate || "Ver no Edital"}
                          </span>
                          {lot.areaM2 && (
                            <span className="font-semibold text-[#0F172A] shrink-0">
                              {lot.areaM2} m²
                            </span>
                          )}
                        </div>

                        {/* Micro-gatilho minimalista: ROI & Lance Teto */}
                        <div
                          onClick={(e) => {
                            if (!hasActiveUserTrial) openDossieModal(lot.id, e);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]/90 flex items-center justify-between gap-2 text-[11px]"
                        >
                          {hasActiveUserTrial ? (
                            <>
                              <span className="text-[#475569] truncate">
                                ROI estimado:{" "}
                                <strong className="text-emerald-700 font-bold">
                                  +{cardViability.netRoiPct}%
                                </strong>
                              </span>
                              <span className="text-[#475569] shrink-0">
                                Teto:{" "}
                                <strong className="text-[#0F2744] font-bold">
                                  {formatBRL(cardViability.maxRecommendedBid)}
                                </strong>
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="flex items-center gap-1.5 text-[#475569] truncate">
                                <Lock className="w-3 h-3 text-[#0F2744] shrink-0" />
                                <span className="truncate">ROI e Lance Teto calculados no Dossiê</span>
                              </span>
                              <span className="font-semibold text-emerald-700 shrink-0">
                                15d grátis
                              </span>
                            </>
                          )}
                        </div>

                        {/* Bloco de Preço e CTAs */}
                        <div className="pt-2.5 border-t border-[#F1F5F9] flex items-end justify-between gap-2">
                          <div>
                            <div className="text-[11px] text-[#64748B]">Lance Mínimo</div>
                            <div className="text-base font-bold text-[#0F172A]">
                              {lot.minBid > 0 ? formatBRL(lot.minBid) : "Ver Edital"}
                            </div>
                            {lot.marketValue > lot.minBid && (
                              <div className="text-[11px] text-[#94A3B8] line-through">
                                Avaliação: {formatBRL(lot.marketValue)}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                hasUserInteractedRef.current = true;
                                setSelectedId(lot.id);
                                setMobileTab("map");
                              }}
                              className="p-2 rounded-xl border border-[#CBD5E1] text-[#0F2744] hover:bg-slate-50 transition-colors cursor-pointer"
                              title="Localizar no mapa"
                            >
                              <MapPin className="w-4 h-4 text-[#0F3B78]" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => openDossieModal(lot.id, e)}
                              className="px-3.5 py-2 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-xs font-bold shadow-xs flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                            >
                              <span>Ver Dossiê</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Nativo In-Feed (após o 3º imóvel) apresentando Screener, ROI e Dossiê sem poluir o topo */}
                    {idx === 2 && access?.plan !== "premium" && access?.plan !== "admin" && (
                      <div className="bg-white rounded-2xl border border-[#CBD5E1] p-4 shadow-xs space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F2744] bg-[#F1F5F9] px-2.5 py-0.5 rounded-full">
                            <BarChart3 className="w-3 h-3" />
                            Screener &amp; Dossiê Completo
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            {!user ? "15 dias grátis" : `${access?.daysLeft ?? 15}d restantes`}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-[#0F172A] leading-snug">
                            Compare todos os imóveis de SP por ROI e Lance Teto
                          </h4>
                          <p className="text-xs text-[#475569] leading-relaxed">
                            Filtre mais de {lots.length || 500} imóveis pelo maior ROI já descontando custos, compare até 3 opções lado a lado e abra dossiês completos ilimitados.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-0.5">
                          {!user ? (
                            <>
                              <button
                                type="button"
                                onClick={() => loginWithGoogle("/leilaocom-ia/premium")}
                                className="flex-1 py-2.5 px-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-xs font-bold text-center transition-colors cursor-pointer"
                              >
                                Testar 15 dias grátis
                              </button>
                              <Link
                                href="/leilaocom-ia/premium"
                                className="py-2.5 px-3 rounded-xl border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] text-xs font-semibold transition-colors whitespace-nowrap"
                              >
                                Ver Painel
                              </Link>
                            </>
                          ) : (
                            <>
                              <Link
                                href="/leilaocom-ia/premium"
                                className="flex-1 py-2.5 px-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-xs font-bold text-center transition-colors"
                              >
                                Abrir Screener Comparativo
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setUpgradeWhatsapp(access?.whatsapp || "");
                                  setUpgradeModalOpen(true);
                                }}
                                className="py-2.5 px-3 rounded-xl border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                              >
                                Plano R$ 59,90
                              </button>
                            </>
                          )}
                        </div>

                        <div className="text-[10px] text-[#64748B]">
                          Sem cartão no teste · Após 15 dias, plano semestral único de R$ 59,90 (&lt; R$ 10/mês).
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {filteredLots.length > visibleListCount && (
                <button
                  type="button"
                  onClick={() => setVisibleListCount((c) => c + 24)}
                  className="w-full py-3 rounded-xl bg-white hover:bg-slate-50 border border-[#CBD5E1] text-xs font-bold text-[#0F2744] transition-colors cursor-pointer"
                >
                  Carregar mais imóveis ({filteredLots.length - visibleListCount} restantes)
                </button>
              )}
            </div>
          )}

          {/* MODO 2: FICHA LIMPA DO IMÓVEL (DESKTOP SEMPRE OU MOBILE QUANDO NO MODO "DETAIL") */}
          <div className={`${mobileTab === "feed" ? "hidden lg:flex" : "flex"} flex-col flex-1`}>
            {/* Barra de Retorno ao Feed no Mobile */}
            <div className="lg:hidden p-3 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileTab("feed")}
                className="py-1.5 px-3 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                ← Voltar para Imóveis
              </button>
              <button
                type="button"
                onClick={() => {
                  hasUserInteractedRef.current = true;
                  setMobileTab("map");
                }}
                className="py-1.5 px-3 rounded-xl border border-[#CBD5E1] text-[#0F2744] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#0F3B78]" />
                Ver no Mapa
              </button>
            </div>

            {selectedLot && viability ? (
              <>
                <div className="p-4 sm:p-6 flex-1 space-y-5">
                  {/* 1. Galeria de Fotos em Alta Definição (Proporção 4:3 sem esticar) */}
                  <div className="space-y-2">
                    <div className="relative w-full aspect-[4/3] max-h-[340px] rounded-2xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0]">
                      {selectedLotPhotos.length > 0 ? (
                        <img
                          key={selectedLotPhotos[activePhotoIdx] || selectedLotPhotos[0]}
                          src={selectedLotPhotos[activePhotoIdx] || selectedLotPhotos[0]}
                          alt={`${selectedLot.title} - Foto ${activePhotoIdx + 1}`}
                          className="w-full h-full object-contain bg-[#0F172A]/5"
                          loading="eager"
                          onError={(e) => {
                            const el = e.currentTarget;
                            if (el.src.includes("_1024x768.")) {
                              el.src = el.src.replace("_1024x768.", "_670x380.");
                            } else if (el.src.includes("_670x380.")) {
                              el.src = el.src.replace("_670x380.", "_320x240.");
                            } else {
                              el.style.display = "none";
                            }
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                          <Landmark className="w-10 h-10 stroke-[1.5]" />
                          <span className="text-xs font-medium mt-1">Foto oficial no edital</span>
                        </div>
                      )}

                      {/* Navegação da Galeria (quando houver 2+ fotos) */}
                      {selectedLotPhotos.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setActivePhotoIdx((prev) =>
                                prev === 0 ? selectedLotPhotos.length - 1 : prev - 1
                              )
                            }
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#0F172A] shadow-md flex items-center justify-center cursor-pointer transition-all"
                            aria-label="Foto anterior"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActivePhotoIdx((prev) =>
                                prev === selectedLotPhotos.length - 1 ? 0 : prev + 1
                              )
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#0F172A] shadow-md flex items-center justify-center cursor-pointer transition-all"
                            aria-label="Próxima foto"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <span className="absolute bottom-2.5 right-2.5 bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                            {activePhotoIdx + 1} / {selectedLotPhotos.length}
                          </span>
                        </>
                      )}

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                        <div className="flex items-center gap-1.5 pointer-events-auto">
                          {selectedLot.discountPct > 0 && (
                            <span className="bg-emerald-600/95 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm whitespace-nowrap">
                              -{selectedLot.discountPct}% OFF
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 pointer-events-auto">
                          <button
                            type="button"
                            onClick={(e) => handleShare(selectedLot, e)}
                            className="h-8 px-3 rounded-full bg-white/95 hover:bg-white backdrop-blur-md text-[#0F172A] flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer text-xs font-semibold"
                            title="Compartilhar imóvel"
                          >
                            <Share2 className="w-3.5 h-3.5 text-[#0F3B78]" />
                            <span className="hidden sm:inline">Compartilhar</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => toggleFavorite(selectedLot.id, e)}
                            className="h-8 px-3 rounded-full bg-white/95 hover:bg-white backdrop-blur-md flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer text-xs font-semibold"
                            title={favorites[selectedLot.id] ? "Remover dos favoritos" : "Salvar nos favoritos"}
                          >
                            <Heart
                              className={`w-4 h-4 transition-colors ${favorites[selectedLot.id]
                                ? "fill-rose-500 text-rose-500"
                                : "text-[#0F172A] hover:text-rose-500"
                                }`}
                            />
                            <span
                              className={`hidden sm:inline ${favorites[selectedLot.id]
                                ? "text-rose-600 font-bold"
                                : "text-[#0F172A]"
                                }`}
                            >
                              {favorites[selectedLot.id] ? "Salvo" : "Salvar"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Miniaturas clicáveis quando o lote possui múltiplas fotos */}
                    {selectedLotPhotos.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {selectedLotPhotos.map((photoUrl, pIdx) => (
                          <button
                            key={photoUrl}
                            type="button"
                            onClick={() => setActivePhotoIdx(pIdx)}
                            className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer bg-slate-100 ${pIdx === activePhotoIdx
                              ? "border-[#0F2744] opacity-100"
                              : "border-transparent opacity-70 hover:opacity-100"
                              }`}
                            aria-label={`Ver foto ${pIdx + 1}`}
                          >
                            <img
                              src={toCardThumbUrl(photoUrl)}
                              alt={`Miniatura ${pIdx + 1}`}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                const el = e.currentTarget;
                                if (el.src.includes("_670x380.")) {
                                  el.src = el.src.replace("_670x380.", "_320x240.");
                                }
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 2. Cabeçalho Unificado (Tipografia Única e Limpa) */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                      <span>
                        {selectedLot.source} · Lote {selectedLot.code} · {selectedLot.modality}
                      </span>
                      <a
                        href={withFinhouseUtm(selectedLot.sourceUrl, "ficha_imovel")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0F3B78] hover:underline"
                      >
                        Abrir leiloeiro
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <h1 className="text-lg sm:text-xl font-bold text-[#0F172A] leading-snug">
                      {selectedLot.title}
                    </h1>

                    <p className="text-xs sm:text-sm text-[#475569]">
                      {selectedLot.address}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                        <Calendar className="w-3.5 h-3.5 text-[#0F3B78]" />
                        <span>Encerramento: <strong className="text-[#0F172A]">{selectedLot.auctionDate || "Consultar no Edital"}</strong></span>
                      </span>
                      {lotDistances[selectedLot.id] !== undefined && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/60">
                          ~{lotDistances[selectedLot.id]} km da busca
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3. Resumo Financeiro Direto (3 Colunas Limpas) */}
                  <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div>
                      <div className="text-[11px] text-[#64748B]">Lance Mínimo</div>
                      <div className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                        {selectedLot.minBid > 0 ? formatBRL(selectedLot.minBid) : "Ver Edital"}
                      </div>
                      {selectedLot.marketValue > selectedLot.minBid && (
                        <div className="text-[11px] text-[#94A3B8] line-through mt-0.5">
                          {formatBRL(selectedLot.marketValue)}
                        </div>
                      )}
                    </div>

                    <div className="border-l border-[#E2E8F0] pl-3">
                      <div className="text-[11px] text-[#64748B]">Praça Atual</div>
                      <div className="text-sm sm:text-base font-bold text-[#0F2744] mt-0.5">
                        {isLotSecondStage(selectedLot)
                          ? selectedLot.discountPct > 0
                            ? `2ª Praça (-${selectedLot.discountPct}%)`
                            : "2ª Praça"
                          : "1ª Praça"}
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {selectedLot.acceptsFinancing ? "Financiável" : "Recursos próprios"}
                      </div>
                    </div>

                    <div className="border-l border-[#E2E8F0] pl-3">
                      <div className="text-[11px] text-[#64748B]">Preço / m²</div>
                      <div className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                        {formatBRL(viability.bidM2)}
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate mt-0.5">
                        Região: {formatBRL(viability.benchmarkM2)}
                      </div>
                    </div>
                  </div>

                  {/* 4. Card Único do Dossiê Completo (Sem Duplicação de Blocos Borrados) */}
                  <div className="rounded-2xl border border-[#CBD5E1] bg-white p-4 sm:p-5 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#0F172A]">
                          Dossiê Completo do Imóvel
                        </h2>
                        <p className="text-xs text-[#64748B]">
                          Viabilidade financeira, lance teto e leitura do edital
                        </p>
                      </div>
                      <span
                        className={`whitespace-nowrap shrink-0 text-xs font-bold px-3 py-1 rounded-full ${isSelectedUnlocked
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-[#0F2744] text-white"
                          }`}
                      >
                        {isSelectedUnlocked ? "Liberado" : "15 dias grátis"}
                      </span>
                    </div>

                    {/* Lista Limpa dos 3 Entregáveis do Dossiê */}
                    <div className="divide-y divide-[#F1F5F9] border-t border-b border-[#F1F5F9] text-xs">
                      {/* Item 1: Lance Teto */}
                      <div
                        onClick={() => !isSelectedUnlocked && setModalMode("dossie_checkout")}
                        className="py-3 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[#0F172A]">
                            Até Quanto Vale Pagar (Lance Teto)
                          </div>
                          <div className="text-[#64748B] text-[11px]">
                            Limite máximo mantendo margem de segurança pós-custos
                          </div>
                        </div>
                        {isSelectedUnlocked ? (
                          <span className="font-bold text-sm text-[#0F2744] whitespace-nowrap shrink-0">
                            {formatBRL(viability.maxRecommendedBid)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F2744] font-semibold text-[11px] whitespace-nowrap shrink-0">
                            <Lock className="w-3 h-3 text-[#0F3B78]" />
                            Bloqueado
                          </span>
                        )}
                      </div>

                      {/* Item 2: Lucro Líquido & ROI */}
                      <div
                        onClick={() => !isSelectedUnlocked && setModalMode("dossie_checkout")}
                        className="py-3 flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[#0F172A]">
                            Lucro Líquido & ROI Estimado
                          </div>
                          <div className="text-[#64748B] text-[11px]">
                            Descontando ITBI, comissão (5%), cartório e reforma
                          </div>
                        </div>
                        {isSelectedUnlocked ? (
                          <div className="text-right whitespace-nowrap shrink-0">
                            <div className="font-bold text-sm text-emerald-700">
                              {formatBRL(viability.netProfitFlip)}
                            </div>
                            <div className="text-[10px] font-semibold text-emerald-700">
                              ROI +{viability.netRoiPct}%
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F2744] font-semibold text-[11px] whitespace-nowrap shrink-0">
                            <Lock className="w-3 h-3 text-[#0F3B78]" />
                            Bloqueado
                          </span>
                        )}
                      </div>

                      {/* Item 3: Auditoria de Edital & Matrícula */}
                      <div
                        onClick={() => !isSelectedUnlocked && setModalMode("dossie_checkout")}
                        className="py-3 space-y-2 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="font-semibold text-[#0F172A]">
                              Auditoria de Dívidas, Edital & Matrícula
                            </div>
                            <div className="text-[#64748B] text-[11px]">
                              Regras de IPTU, condomínio, posse e gravames
                            </div>
                          </div>
                          {!isSelectedUnlocked && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F2744] font-semibold text-[11px] whitespace-nowrap shrink-0">
                              <Lock className="w-3 h-3 text-[#0F3B78]" />
                              Bloqueado
                            </span>
                          )}
                        </div>

                        {isSelectedUnlocked && (
                          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs text-[#334155]">
                            <div>
                              <strong className="text-[#0F172A]">Pagamento: </strong>
                              {String(selectedLot.aiChecklist?.paymentRule || "Consultar edital")}
                            </div>
                            <div>
                              <strong className="text-[#0F172A]">Dívidas (IPTU/Condomínio): </strong>
                              {String(selectedLot.aiChecklist?.debts || "Consultar edital")}
                            </div>
                            <div>
                              <strong className="text-[#0F172A]">Matrícula: </strong>
                              {String(selectedLot.aiChecklist?.matriculaStatus || "Consultar edital")}
                            </div>
                            <div className="text-amber-800 font-medium">
                              <strong>Atenção jurídica: </strong>
                              {String(selectedLot.aiChecklist?.lawyerAlert || "Validar certidões antes do lance")}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Botão Principal de Abertura Direta do Dossiê Interativo + Simulador */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Link
                        href={`/leilaocom-ia/premium/analise/${encodeURIComponent(selectedLot.id)}`}
                        className="sm:col-span-2 py-3.5 px-4 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-semibold text-xs sm:text-sm transition-all flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span>
                          Abrir Dossiê Completo e Simulador
                        </span>
                        <span className="whitespace-nowrap shrink-0 bg-white/15 text-white px-2.5 py-1 rounded-md text-xs font-medium">
                          Acessar →
                        </span>
                      </Link>
                      <Link
                        href={`/leilaocom-ia/premium/comparar?lotes=${encodeURIComponent(selectedLot.id)}`}
                        className="py-3.5 px-3 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5"
                      >
                        <span>Comparar</span>
                      </Link>
                    </div>
                  </div>

                  {/* 5. Serviços finHouse (Botões Secundários Sóbrios e Limpos) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setModalMode("credit")}
                      className="py-3 px-4 rounded-xl border border-[#CBD5E1] hover:border-[#0F2744] bg-white hover:bg-slate-50 text-[#0F172A] font-semibold text-xs transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>Simular Financiamento</span>
                      <ChevronRight className="w-4 h-4 text-[#64748B]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalMode("lawyer")}
                      className="py-3 px-4 rounded-xl border border-[#CBD5E1] hover:border-[#0F2744] bg-white hover:bg-slate-50 text-[#0F172A] font-semibold text-xs transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>Consultar Advogado</span>
                      <ChevronRight className="w-4 h-4 text-[#64748B]" />
                    </button>
                  </div>
                </div>

                {/* Sticky Bottom Action Bar no Mobile */}
                <div className="lg:hidden sticky bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#CBD5E1] p-3 z-30 shadow-lg flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] text-[#64748B] font-semibold uppercase tracking-wider">
                      Lance Mínimo
                    </div>
                    <div className="text-sm font-bold text-[#0F172A] truncate">
                      {selectedLot.minBid > 0 ? formatBRL(selectedLot.minBid) : "Ver Edital"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setModalMode("credit")}
                      className="px-3 py-2 rounded-xl border border-[#CBD5E1] text-[#0F2744] font-bold text-xs bg-white hover:bg-slate-50 transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                    >
                      Financiar
                    </button>
                    <Link
                      href={`/leilaocom-ia/premium/analise/${encodeURIComponent(selectedLot.id)}`}
                      className="px-3.5 py-2 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs shadow-xs flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Abrir Dossiê</span>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-sm text-[#64748B] m-auto space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#0F3B78]" />
                <div>Carregando oportunidades de leilão em São Paulo...</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── MODAL MOBILE DE PREVIEW DO LOTE NO MAPA (CARD IDÊNTICO À ABA VER IMÓVEIS) ─── */}
      {mobileMapPreviewLot && (
        <div
          onClick={() => setMobileMapPreviewLotId(null)}
          className="lg:hidden fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              setMobileMapPreviewLotId(null);
              openLotDetail(mobileMapPreviewLot.id);
            }}
            className="w-full max-w-sm bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-2xl transition-all cursor-pointer relative animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Foto Principal Limpa com Desconto + Favoritar/Share + Fechar */}
            <div className="relative h-48 sm:h-52 w-full bg-slate-100">
              {mobileMapPreviewLot.imageUrl ? (
                <img
                  src={mobileMapPreviewLot.imageUrl}
                  alt={mobileMapPreviewLot.title}
                  className="w-full h-full object-cover"
                  loading="eager"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                  <Landmark className="w-10 h-10 stroke-[1.5]" />
                  <span className="text-[11px] font-medium mt-1">Foto oficial no edital</span>
                </div>
              )}

              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
                <div className="flex items-center gap-1.5 pointer-events-auto">
                  {mobileMapPreviewLot.discountPct > 0 && (
                    <span className="bg-emerald-600/95 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm whitespace-nowrap">
                      -{mobileMapPreviewLot.discountPct}% OFF
                    </span>
                  )}
                  <span className="bg-slate-900/75 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full shadow-sm">
                    {mobileMapPreviewLot.source}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 pointer-events-auto">
                  <button
                    type="button"
                    onClick={(e) => handleShare(mobileMapPreviewLot, e)}
                    className="w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-md text-[#0F172A] flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                    title="Compartilhar imóvel"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(mobileMapPreviewLot.id, e)}
                    className="w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-md flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                    title={
                      favorites[mobileMapPreviewLot.id]
                        ? "Remover dos favoritos"
                        : "Salvar nos favoritos"
                    }
                  >
                    <Heart
                      className={`w-4 h-4 transition-colors ${favorites[mobileMapPreviewLot.id]
                        ? "fill-rose-500 text-rose-500"
                        : "text-[#0F172A] hover:text-rose-500"
                        }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileMapPreviewLotId(null);
                    }}
                    className="w-8 h-8 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                    title="Fechar card"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Dados do Imóvel Limpos (Idêntico à aba Ver Imóveis) */}
            <div className="p-4 space-y-2.5">
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">
                  {mobileMapPreviewLot.modality} · Lote {mobileMapPreviewLot.code}
                </div>
                <h3 className="text-sm font-bold text-[#0F172A] line-clamp-2 leading-snug mt-0.5">
                  {mobileMapPreviewLot.title}
                </h3>
                <div className="text-xs text-[#475569] truncate mt-1">
                  {mobileMapPreviewLot.address}
                </div>
              </div>

              {/* Data e Área */}
              <div className="flex items-center justify-between text-xs text-[#64748B] pt-0.5">
                <span className="truncate">
                  Encerramento: {mobileMapPreviewLot.auctionDate || "Ver no Edital"}
                </span>
                {mobileMapPreviewLot.areaM2 && (
                  <span className="font-semibold text-[#0F172A] shrink-0">
                    {mobileMapPreviewLot.areaM2} m²
                  </span>
                )}
              </div>

              {/* Bloco de Preço e CTAs */}
              <div className="pt-2.5 border-t border-[#F1F5F9] flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#64748B]">Lance Mínimo</div>
                  <div className="text-base font-bold text-[#0F172A]">
                    {mobileMapPreviewLot.minBid > 0
                      ? formatBRL(mobileMapPreviewLot.minBid)
                      : "Ver Edital"}
                  </div>
                  {mobileMapPreviewLot.marketValue > mobileMapPreviewLot.minBid && (
                    <div className="text-[11px] text-[#94A3B8] line-through">
                      Avaliação: {formatBRL(mobileMapPreviewLot.marketValue)}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMobileMapPreviewLotId(null);
                      openLotDetail(mobileMapPreviewLot.id);
                    }}
                    className="px-3 py-2 rounded-xl border border-[#CBD5E1] text-[#0F2744] hover:bg-slate-50 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    Detalhes
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      setMobileMapPreviewLotId(null);
                      openDossieModal(mobileMapPreviewLot.id, e);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white text-xs font-bold shadow-xs flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>Ver Dossiê</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL MINIMALISTA DE LOGIN / CADASTRO (BOTÃO ENTRAR NO HEADER) ─── */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4 relative">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                Acesso finHouse · 15 dias grátis
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">
                Descubra o lucro real e os riscos antes do lance
              </h3>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Entre com o Google para liberar 15 dias grátis (sem cartão) no painel completo:
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs text-[#334155]">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>ROI e Lance Teto real:</strong> saiba até quanto ofertar e quanto sobra de lucro já descontando ITBI, leiloeiro, cartório e reforma
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Dossiês completos ilimitados:</strong> leitura do edital e da matrícula apontando dívidas de condomínio/IPTU, ocupação e riscos jurídicos
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Ranking e Comparador:</strong> filtre os imóveis de SP pelo maior ROI e compare até 3 opções lado a lado
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => loginWithGoogle("/leilaocom-ia")}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.86-3c-.98.66-2.23 1.06-3.42 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
              </svg>
              <span>Continuar com Google</span>
            </button>

            <p className="text-[11px] text-center text-[#64748B] leading-relaxed">
              Sem cartão de crédito no teste. Após os 15 dias, plano opcional de{" "}
              <strong className="text-[#0F172A]">R$ 59,90 por 6 meses</strong> (&lt; R$ 10/mês), sem renovação automática.
            </p>
          </div>
        </div>
      )}

      {/* ─── MODAL INSTITUCIONAL PLANO SEMESTRAL (R$ 59,90 / 6 MESES) ─── */}
      {upgradeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4 relative">
            <button
              type="button"
              onClick={() => setUpgradeModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Acesso Completo finHouse
              </p>
              <h3 className="text-lg font-bold text-[#0F172A]">
                Plano Semestral — R$ 59,90 / 6 meses
              </h3>
              <p className="text-xs text-[#64748B]">
                Pagamento único equivalente a R$ 9,98/mês, sem renovação automática.
              </p>
            </div>

            <div className="border-t border-b border-[#E2E8F0] py-3.5 space-y-2 text-xs text-[#334155]">
              <div className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#0F2744] shrink-0 mt-0.5" />
                <span>
                  <strong>ROI e Lance Teto real:</strong> saiba até quanto ofertar e quanto sobra de lucro já descontando ITBI, leiloeiro, cartório e reforma
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#0F2744] shrink-0 mt-0.5" />
                <span>
                  <strong>Dossiês completos ilimitados:</strong> leitura do edital e matrícula apontando dívidas de condomínio/IPTU, ocupação e riscos
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="w-3.5 h-3.5 text-[#0F2744] shrink-0 mt-0.5" />
                <span>
                  <strong>Ranking e Comparador:</strong> filtre os imóveis de SP pelo maior ROI, compare até 3 opções lado a lado e baixe em PDF/CSV
                </span>
              </div>
            </div>

            {upgradeSubmitted ? (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs text-emerald-950 leading-relaxed">
                Recebemos sua solicitação do Plano Semestral. Enviaremos o link oficial de ativação no seu WhatsApp/e-mail cadastrado.
              </div>
            ) : (
              <div className="space-y-2.5">
                <input
                  type="tel"
                  placeholder="WhatsApp com DDD para ativação"
                  value={upgradeWhatsapp}
                  onChange={(e) => setUpgradeWhatsapp(formatPhoneInput(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#CBD5E1] focus:outline-none focus:border-[#0F2744]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (accessToken) {
                      await fetch("/api/me/upgrade-interest", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          Authorization: `Bearer ${accessToken}`,
                        },
                        body: JSON.stringify({
                          reason: "voluntary_cta",
                          whatsapp: upgradeWhatsapp,
                        }),
                      }).catch(() => { });
                    }
                    setUpgradeSubmitted(true);
                  }}
                  className="w-full py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Garantir 6 meses por R$ 59,90
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAIS DE CONVERSÃO & DOSSIÊ DE R$ 49,90 ─── */}
      {modalMode && selectedLot && viability && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* MODAL 1: DESBLOQUEIO DO DOSSIÊ — TESTE GRÁTIS 15 DIAS COM GOOGLE */}
          {modalMode === "dossie_checkout" && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4 relative max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="absolute top-4 right-4 p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  15 dias de teste grátis
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Desbloquear Dossiê Completo do Lote
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Lote:{" "}
                  <strong className="text-[#0F172A]">
                    {selectedLot.code} · {selectedLot.title}
                  </strong>
                </p>
              </div>

              {/* O que vem no Dossiê + Ecossistema Completo */}
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs text-[#334155]">
                <div className="font-semibold text-[#0F172A]">
                  Teste grátis por 15 dias (sem cartão) o acesso completo:
                </div>
                <ul className="space-y-1.5 text-[11px]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>ROI e Lance Teto real:</strong> saiba até quanto ofertar e quanto sobra de lucro já descontando ITBI, leiloeiro, cartório e reforma
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Dossiês completos ilimitados:</strong> leitura do edital e da matrícula apontando dívidas de condomínio/IPTU, ocupação e riscos jurídicos
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Ranking e Comparador:</strong> filtre os imóveis de SP pelo maior ROI, compare até 3 opções lado a lado e baixe em PDF
                    </span>
                  </li>
                </ul>
              </div>

              {hasActiveUserTrial ? (
                <button
                  type="button"
                  onClick={() => {
                    setModalMode(null);
                    router.push(
                      `/leilaocom-ia/premium/analise/${encodeURIComponent(
                        selectedLot.id
                      )}`
                    );
                  }}
                  className="w-full py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
                >
                  Abrir Meu Dossiê Completo Agora
                </button>
              ) : user && access && !access.isActive ? (
                <button
                  type="button"
                  onClick={() => {
                    setModalMode(null);
                    setUpgradeWhatsapp(access.whatsapp || "");
                    setUpgradeModalOpen(true);
                  }}
                  className="w-full py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
                >
                  Ativar Plano Semestral — {DOSSIE_PRICE}
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      loginWithGoogle(
                        `/leilaocom-ia/premium/analise/${encodeURIComponent(
                          selectedLot.id
                        )}`
                      )
                    }
                    className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.86-3c-.98.66-2.23 1.06-3.42 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                    </svg>
                    <span>Continuar com Google — 15 dias grátis</span>
                  </button>
                  <p className="text-[11px] text-center text-[#64748B]">
                    Sem pegadinha após os 15 dias: se quiser continuar, são apenas{" "}
                    <strong className="text-[#0F172A]">R$ 59,90 por 6 meses</strong> (menos de R$ 10/mês, sem renovação automática).
                  </p>
                </div>
              )}
            </div>
          )}

          {/* MODAL 2: DOSSIÊ DE VIABILIDADE COMPLETO DESBLOQUEADO (IMPRIMÍVEL / PDF) */}
          {modalMode === "dossie_view" && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-2xl w-full p-5 sm:p-8 shadow-xl space-y-6 relative max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#0F3B78]">
                    finHouse · Dossiê de Viabilidade Comercial & Financeira
                  </span>
                  <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    {selectedLot.code} · {selectedLot.title}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    {selectedLot.address} · Encerramento:{" "}
                    {selectedLot.auctionDate || "Ver Edital"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Salvar PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 1. Indicadores Estratégicos: Lance Teto, Preço m² e Lucro Líquido */}
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                  <div className="text-[11px] text-[#0F3B78] font-semibold">
                    Até Quanto Vale Pagar (Lance Teto)
                  </div>
                  <div className="text-base font-bold text-[#0F172A] mt-0.5">
                    {formatBRL(viability.maxRecommendedBid)}
                  </div>
                  <div className="text-[10px] text-[#475569] mt-0.5">
                    Teto p/ manter margem líquida segura
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">
                    Preço m² Leilão vs. Bairro
                  </div>
                  <div className="text-base font-bold text-[#0F172A] mt-0.5">
                    {formatBRL(viability.bidM2)}{" "}
                    <span className="text-xs font-normal text-[#64748B]">
                      vs. {formatBRL(viability.benchmarkM2)}/m²
                    </span>
                  </div>
                  <div className="text-[10px] text-[#64748B] mt-0.5">
                    Área estimada: {viability.estimatedArea} m²
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-[11px] text-emerald-900 font-medium">
                    Lucro Líquido Projetado (Pós-Custos)
                  </div>
                  <div className="text-base font-bold text-emerald-800 mt-0.5">
                    {formatBRL(viability.netProfitFlip)}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                    ROI Líquido Estimado: +{viability.netRoiPct}%
                  </div>
                </div>
              </div>

              {/* 1.5 Relatório Prévio de Análise dos Documentos */}
              <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-2.5 bg-[#F8FAFC] text-xs">
                <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#0F3B78]" />
                  Relatório Prévio de Análise Documental (Edital & Matrícula)
                </div>
                <p className="text-[#334155] leading-relaxed">
                  {String(selectedLot.aiSummary || "")}
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                  <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                    <span className="font-semibold text-[#0F172A] block mb-0.5">
                      Dívidas (IPTU / Condomínio):
                    </span>
                    <span className="text-[#475569]">
                      {String(selectedLot.aiChecklist?.debts || "Consultar edital")}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
                    <span className="font-semibold text-[#0F172A] block mb-0.5">
                      Matrícula & Gravames:
                    </span>
                    <span className="text-[#475569]">
                      {String(selectedLot.aiChecklist?.matriculaStatus || "Consultar edital")}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Planilha Completa de Custos Ocultos em SP */}
              <div className="rounded-xl border border-[#E2E8F0] overflow-hidden text-xs">
                <div className="bg-[#F8FAFC] px-4 py-2.5 font-bold text-[#0F172A] border-b border-[#E2E8F0]">
                  Demonstrativo de Custos de Aquisição e Revenda (São Paulo/SP)
                </div>
                <div className="divide-y divide-[#F1F5F9] px-4">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">1. Valor do Lance Mínimo</span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatBRL(selectedLot.minBid)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">
                      2. Comissão Oficial do Leiloeiro (5%)
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {formatBRL(viability.auctioneerFee)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">
                      3. ITBI Prefeitura (3%)
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {formatBRL(viability.itbiSp)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">
                      4. Registro Cartório de Imóveis / Carta de Arrematação
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {formatBRL(viability.registryAndDeed)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">
                      5. Reserva p/ Reforma Leve + 6 meses Condomínio/IPTU
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {formatBRL(viability.holdingAndLightReform)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between bg-[#F8FAFC] -mx-4 px-4 font-bold text-[#0F172A]">
                    <span>Investimento Total desembolsado</span>
                    <span>{formatBRL(viability.totalAcquisitionCost)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">
                      Valor Estimado de Revenda a Mercado
                    </span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatBRL(viability.marketResaleValue)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-[#475569]">
                      Provisão IR Ganho de Capital (15%)
                    </span>
                    <span className="font-medium text-rose-700">
                      - {formatBRL(viability.capitalGainsTax)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Comparativo de Renda Passiva */}
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-[#E2E8F0]">
                  <div className="text-[#64748B]">
                    Renda Mensal em Locação Tradicional
                  </div>
                  <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                    {formatBRL(viability.tradMonthlyRent)} / mês
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                  <div className="text-[#0F3B78] font-semibold">
                    Renda Mensal Short Stay (Gestão finHouse)
                  </div>
                  <div className="text-sm font-bold text-[#0F172A] mt-0.5">
                    {formatBRL(viability.shortStayMonthlyNet)} / mês líquido
                  </div>
                </div>
              </div>

              {/* 4. Checklist Obrigatório para o Advogado */}
              <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2.5 text-xs">
                <div className="font-bold text-[#78350F] flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-amber-700" />
                  Checklist que seu Advogado deve validar nos autos antes do lance:
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#78350F]">
                  <li>
                    Conferência de nulidades de intimação do executado/devedor fiduciante.
                  </li>
                  <li>
                    Levantamento atualizado de débitos condominiais junto à administradora.
                  </li>
                  <li>
                    Certidões forenses cíveis, trabalhistas e fiscais do proprietário anterior.
                  </li>
                  <li>
                    Estratégia de Imissão na Posse (desocupação) pós-expedição da Carta/Escritura.
                  </li>
                </ul>

                <div className="pt-2 flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => setModalMode("lawyer")}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#1E293B] text-white font-semibold text-xs cursor-pointer text-center"
                  >
                    Abater meus R$ 59,90 na Due Diligence com Advogado Parceiro
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalMode("credit")}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-white border border-[#CBD5E1] text-[#0F3B78] font-bold text-xs cursor-pointer text-center"
                  >
                    Simular Financiamento finHouse
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-[#94A3B8] leading-relaxed">
                <strong>Aviso Legal:</strong> Este documento é um estudo econômico-financeiro e mercadológico automatizado pela finHouse com base em indicadores médios da região e dados públicos do edital. Não constitui parecer jurídico, laudo pericial ou garantia de inexistência de passivos processuais ocultos.
              </p>
            </div>
          )}

          {/* MODAL 3: ADVOGADO ESPECIALISTA OU FINANCIAMENTO FINHOUSE */}
          {(modalMode === "lawyer" || modalMode === "credit") && (
            <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4 relative max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="absolute top-4 right-4 p-1.5 rounded-full text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <form onSubmit={handleLeadSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0F3B78]">
                    {modalMode === "lawyer" ? (
                      <>
                        <Scale className="w-3.5 h-3.5" />
                        Due Diligence & Desocupação
                      </>
                    ) : (
                      <>
                        <Landmark className="w-3.5 h-3.5" />
                        Mesa de Crédito finHouse
                      </>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A]">
                    {modalMode === "lawyer"
                      ? "Solicitar Proposta de Advogado Especialista"
                      : "Simular Financiamento para este Leilão"}
                  </h3>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Lote selecionado:{" "}
                    <strong className="text-[#0F172A]">
                      {selectedLot.code} · {selectedLot.title} (
                      {formatBRL(selectedLot.minBid)})
                    </strong>
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Seu Nome
                  </label>
                  <input
                    type="text"
                    required
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="Nome completo"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#CBD5E1] focus:outline-none focus:border-[#0F3B78]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={leadPhone}
                    onChange={(e) => setLeadPhone(formatPhoneInput(e.target.value))}
                    placeholder="(11) 99999-9999"
                    maxLength={15}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#CBD5E1] focus:outline-none focus:border-[#0F3B78]"
                  />
                </div>

                {modalMode === "credit" && (
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Recurso próprio disponível para entrada (Opcional)
                    </label>
                    <input
                      type="text"
                      value={leadBudget}
                      onChange={(e) =>
                        setLeadBudget(formatCurrencyInput(e.target.value))
                      }
                      placeholder="R$ 150.000"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#CBD5E1] focus:outline-none focus:border-[#0F3B78]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className={`w-full py-3 rounded-xl text-white font-bold text-xs transition-colors cursor-pointer shadow-sm ${modalMode === "credit"
                    ? "bg-[#0F3B78] hover:bg-[#0B2E60]"
                    : "bg-[#1E293B] hover:bg-[#0F172A]"
                    }`}
                >
                  {modalMode === "lawyer"
                    ? "Solicitar Proposta do Advogado Especialista"
                    : "Simular Financiamento na finHouse"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* ─── MODAL DE MENU DE FILTROS (ORGANIZADO & SEM POLUIÇÃO) ─── */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Header do Menu de Filtros */}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2 text-[#0F172A] font-bold text-base">
                <SlidersHorizontal className="w-4 h-4 text-[#0F3B78]" />
                <span>Filtros de Oportunidades</span>
                {activeFilterCount > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#0F2744] text-white">
                    {activeFilterCount} {activeFilterCount === 1 ? "ativo" : "ativos"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1.5 rounded-full text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. Modalidade de Leilão */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Modalidade do Leilão
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFilterFinancing(false)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${!filterFinancing
                    ? "bg-[#0F2744] text-white border-[#0F2744] shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                >
                  Todos os Leilões
                </button>
                <button
                  type="button"
                  onClick={() => setFilterFinancing(true)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${filterFinancing
                    ? "bg-[#0F2744] text-white border-[#0F2744] shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                >
                  <span>🏦 Bancos / Financiamento</span>
                </button>
              </div>
            </div>

            {/* 2. Praça do Leilão (1ª / 2ª Praça) */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Praça do Leilão
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFilterSecondStageOnly(false)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${!filterSecondStageOnly
                    ? "bg-[#0F2744] text-white border-[#0F2744] shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                >
                  Todas as Praças
                </button>
                <button
                  type="button"
                  onClick={() => setFilterSecondStageOnly(true)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${filterSecondStageOnly
                    ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                >
                  <span>🔥 Apenas 2ª Praça</span>
                </button>
              </div>
            </div>

            {/* 3. Retorno Estimado */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Retorno Estimado
              </label>
              <div className="grid grid-cols-[1fr_1.45fr] gap-2">
                <button
                  type="button"
                  onClick={() => setFilterHighDiscount(false)}
                  className={`py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${!filterHighDiscount
                    ? "bg-[#0F2744] text-white border-[#0F2744] shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                >
                  Qualquer Retorno
                </button>
                <button
                  type="button"
                  onClick={() => setFilterHighDiscount(true)}
                  className={`py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-semibold border transition-all cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${filterHighDiscount
                    ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                    : "bg-white text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]"
                    }`}
                >
                  <Percent className="w-3 h-3 shrink-0" />
                  <span>Retorno estimado acima 18%</span>
                </button>
              </div>
            </div>

            {/* 4. Leiloeiro */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Leiloeiro ({availableSources.length})
              </label>
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#0F3B78] cursor-pointer"
              >
                <option value="">Todos os Leiloeiros</option>
                {availableSources.map(([src, cnt]) => (
                  <option key={src} value={src}>
                    {src} ({cnt})
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Cidade */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Cidade ({availableCities.length})
              </label>
              <select
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#0F3B78] cursor-pointer"
              >
                <option value="">Todas as Cidades</option>
                {availableCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            {/* 6. Faixa de Preço (Lance Mínimo) */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Faixa de Preço (Lance Mínimo)
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="text-[11px] text-[#64748B] font-medium block mb-1">A partir de</span>
                  <input
                    type="text"
                    value={minValue ? formatCurrencyInput(minValue) : ""}
                    onChange={(e) => setMinValue(e.target.value.replace(/\D/g, ""))}
                    placeholder="R$ 0"
                    className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#0F3B78]"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-[#64748B] font-medium block mb-1">Até o teto de</span>
                  <input
                    type="text"
                    value={maxValue ? formatCurrencyInput(maxValue) : ""}
                    onChange={(e) => setMaxValue(e.target.value.replace(/\D/g, ""))}
                    placeholder="R$ Sem limite"
                    className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#0F3B78]"
                  />
                </div>
              </div>
            </div>

            {/* 6. Apenas Salvos */}
            <div className="p-3 rounded-xl bg-slate-50 border border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className={`w-4 h-4 ${filterFavoritesOnly ? "fill-rose-500 text-rose-500" : "text-[#64748B]"}`} />
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">Apenas Imóveis Salvos</div>
                  <div className="text-[10px] text-[#64748B]">
                    {Object.keys(favorites).length} imóveis favoritados na sua lista
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={filterFavoritesOnly}
                onChange={(e) => setFilterFavoritesOnly(e.target.checked)}
                className="w-4 h-4 text-[#0F3B78] rounded border-slate-300 focus:ring-[#0F3B78] cursor-pointer"
              />
            </div>

            {/* Rodapé Fixo de Ações do Modal */}
            <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setFilterFinancing(false);
                  setFilterHighDiscount(false);
                  setFilterSecondStageOnly(false);
                  setFilterCity("");
                  setFilterSource("");
                  setFilterFavoritesOnly(false);
                  setMinValue("");
                  setMaxValue("");
                }}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 underline cursor-pointer"
              >
                Limpar Filtros
              </button>

              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="flex-1 py-3 rounded-xl bg-[#0F2744] hover:bg-[#0A1B30] text-white font-bold text-xs shadow-md transition-colors cursor-pointer text-center"
              >
                Ver {filteredLots.length} Oportunidades
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── TOAST DE NOTIFICAÇÃO (COMPARTILHAMENTO / AÇÕES) ─── */}
      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#0F2744] text-white px-4 py-2.5 rounded-full shadow-xl text-xs font-semibold flex items-center gap-2 border border-white/10 pointer-events-none">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── CENTRAL REGIONAL DE LEILÕES SP, METODOLOGIA & GUIA TÉCNICO ─── */}
      <section className="bg-white border-t border-[#E2E8F0] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto space-y-12">
          {/* BLOCO 1: RADAR REGIONAL POR CIDADE (DADOS EM TEMPO REAL DA BASE SP) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  Radar Municipal · Estado de São Paulo
                </div>
                <h2 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#0F172A] mt-0.5">
                  Explorar Leilões de Imóveis por Cidade em SP
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Selecione um município para centralizar o mapa, filtrar os lotes ativos e comparar preços mínimos e descontos de 2ª praça.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {filterCity && (
                  <button
                    type="button"
                    onClick={() => handleSelectCityFromHub(filterCity)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                  >
                    Limpar filtro ({filterCity})
                  </button>
                )}
                {cityMarketStats.length > 12 && (
                  <button
                    type="button"
                    onClick={() => setShowAllCitiesBelow((v) => !v)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0F2744] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] transition-colors cursor-pointer"
                  >
                    {showAllCitiesBelow
                      ? "Mostrar principais polos (12)"
                      : `Ver todas as ${cityMarketStats.length} cidades`}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {(showAllCitiesBelow
                ? cityMarketStats
                : cityMarketStats.slice(0, 12)
              ).map((item) => {
                const isSelectedCity = filterCity === item.city;
                const citySlug = slugifyTerm(item.city);
                return (
                  <div
                    key={item.city}
                    onClick={() =>
                      handleSelectCityFromHub(item.city, {
                        lat: item.lat,
                        lng: item.lng,
                      })
                    }
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${isSelectedCity
                        ? "bg-[#0F2744] text-white border-[#0F2744] shadow-sm"
                        : "bg-[#F8FAFC] hover:bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#0F2744]/40 hover:shadow-xs"
                      }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="text-xs font-bold leading-snug line-clamp-1">
                        {item.city}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 tabular-nums ${isSelectedCity
                            ? "bg-white/15 text-white"
                            : "bg-white text-[#0F2744] border border-[#E2E8F0]"
                          }`}
                      >
                        {item.count} {item.count === 1 ? "lote" : "lotes"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div
                        className={`text-[11px] font-semibold tabular-nums ${isSelectedCity ? "text-slate-200" : "text-[#334155]"
                          }`}
                      >
                        {item.minPrice > 0
                          ? `A partir de ${formatBRL(item.minPrice)}`
                          : "Consultar edital"}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[10px] font-medium truncate ${isSelectedCity
                              ? "text-emerald-300"
                              : item.maxDiscount > 0
                                ? "text-emerald-700"
                                : "text-[#64748B]"
                            }`}
                        >
                          {item.maxDiscount > 0
                            ? `Até -${item.maxDiscount}%`
                            : `${item.secondStageCount} em 2ª praça`}
                        </span>
                        <Link
                          href={`/leilaocom-ia/sp/${citySlug}`}
                          onClick={(e) => e.stopPropagation()}
                          className={`text-[10px] font-semibold underline shrink-0 ${isSelectedCity
                              ? "text-white hover:text-slate-200"
                              : "text-[#0F3B78] hover:text-[#0F2744]"
                            }`}
                        >
                          Página →
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Links Regionais Estáticos no HTML (Garante rastreamento imediato pelo Googlebot antes da hidratação JS) */}
            <div className="pt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#64748B]">
              <span className="font-semibold text-[#334155]">
                Páginas Regionais SP:
              </span>
              {[
                ["São Paulo Capital", "/leilaocom-ia/sp/sao-paulo"],
                ["Campinas", "/leilaocom-ia/sp/campinas"],
                ["Guarulhos", "/leilaocom-ia/sp/guarulhos"],
                ["Santos", "/leilaocom-ia/sp/santos"],
                ["Santo André", "/leilaocom-ia/sp/santo-andre"],
                ["São Bernardo do Campo", "/leilaocom-ia/sp/sao-bernardo-do-campo"],
                ["São José dos Campos", "/leilaocom-ia/sp/sao-jose-dos-campos"],
                ["Sorocaba", "/leilaocom-ia/sp/sorocaba"],
                ["Ribeirão Preto", "/leilaocom-ia/sp/ribeirao-preto"],
                ["Jundiaí", "/leilaocom-ia/sp/jundiai"],
                ["Osasco", "/leilaocom-ia/sp/osasco"],
                ["Barueri", "/leilaocom-ia/sp/barueri"],
                ["Praia Grande", "/leilaocom-ia/sp/praia-grande"],
                ["Guarujá", "/leilaocom-ia/sp/guaruja"],
                ["Piracicaba", "/leilaocom-ia/sp/piracicaba"],
                ["Indaiatuba", "/leilaocom-ia/sp/indaiatuba"],
              ].map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="hover:text-[#0F2744] hover:underline"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {/* BLOCO 2: METODOLOGIA DE VIABILIDADE & AUDITORIA FINHOUSE (3 PILARES TÉCNICOS) */}
          <div className="pt-8 border-t border-[#E2E8F0] space-y-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                Metodologia Proprietária
              </div>
              <h3 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[#0F172A] mt-0.5">
                Como a Inteligência finHouse Calcula Viabilidade e Risco em Leilões
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                    01 · Monitoramento &amp; Triagem
                  </span>
                  <Compass className="w-4 h-4 text-[#0F2744]" />
                </div>
                <h4 className="text-sm font-bold text-[#0F172A]">
                  Consolidação Multileiloeiro e Filtro de 2ª Praça
                </h4>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Varredura diária de editais judiciais (TJSP e TRTs) e extrajudiciais de instituições financeiras (Lei nº 9.514/97) no Mega Leilões, Portal Zuk, Superbid, Sold, Sodré Santoro, Biasi Leilões, Frazão Leilões e Grupo Lance, priorizando lotes em 2ª praça com deságio real de 40% a 60% abaixo da avaliação.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                    02 · Auditoria Jurídica (Semáforo)
                  </span>
                  <Scale className="w-4 h-4 text-[#0F2744]" />
                </div>
                <h4 className="text-sm font-bold text-[#0F172A]">
                  Matriz de Risco em 8 Pontos do Edital e Matrícula
                </h4>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Inspeção estruturada de sub-rogação de IPTU (Art. 130, parágrafo único, do CTN), responsabilidade por passivo de condomínio (<em>propter rem</em>), situação ocupacional (imissão na posse), penhoras/usufruto na matrícula e blindagem da arrematação (Art. 903 do CPC).
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                    03 · Engenharia Reversa (DRE SP)
                  </span>
                  <BarChart3 className="w-4 h-4 text-[#0F2744]" />
                </div>
                <h4 className="text-sm font-bold text-[#0F172A]">
                  Cálculo Reverso de Lance Teto e Margem Líquida
                </h4>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Partimos do valor de mercado real no bairro (FipeZAP/ITBI SP com quartis P25–P75) e deduzimos comissão de 5% do leiloeiro, ITBI municipal, registro no CRI-SP, reforma CUB/SINAPI, vacância, corretagem (6%) e IR (15%) para cravar seu Lance Teto seguro.
                </p>
              </div>
            </div>
          </div>

          {/* BLOCO 3: GUIA TÉCNICO (FAQ APROFUNDADO) + ACESSO PREMIUM 15 DIAS GRÁTIS */}
          <div className="pt-8 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0F3B78]">
                  Guia Técnico de Arrematação
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[#0F172A] mt-0.5">
                  Perguntas Frequentes sobre Leilão de Imóveis em São Paulo
                </h3>
              </div>

              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-2xl bg-[#F8FAFC]/60 overflow-hidden">
                {[
                  {
                    q: "Como calcular o Lance Teto para não perder margem na disputa do leilão?",
                    a: "O Lance Teto deve ser calculado de trás para frente: parta do valor conservador de liquidez do imóvel no bairro (P25/Mediana FipeZAP) e subtraia a margem líquida alvo (ex.: 18%), comissão do leiloeiro (5% sobre o lance), ITBI (2% a 3% em SP), escritura/registro no Cartório de Registro de Imóveis, custo de reforma por m² (CUB/SINAPI-SP), meses de condomínio/IPTU durante o giro, corretagem de venda (6%) e Imposto de Renda sobre ganho de capital (15%). No Módulo Premium finHouse esse cálculo é atualizado em tempo real.",
                  },
                  {
                    q: "Qual a diferença prática entre Leilão Judicial e Leilão Extrajudicial de Bancos?",
                    a: "O Leilão Judicial decorre de processo cível, trabalhista ou execução fiscal (regido pelo Art. 881 e seguintes do CPC), geralmente oferecendo 50% ou 60% de desconto na 2ª praça e sub-rogação de IPTU no preço (Art. 130 do CTN). Já o Leilão Extrajudicial decorre na maioria dos casos de consolidação de propriedade por alienação fiduciária (Lei nº 9.514/97), costuma ter trâmite cartorário mais ágil e frequentemente aceita financiamento bancário ou parcelamento direto.",
                  },
                  {
                    q: "Quem responde pelas dívidas de IPTU e condomínio anteriores à arrematação?",
                    a: "Para o IPTU, o Art. 130, parágrafo único, do Código Tributário Nacional determina que nos leilões judiciais os créditos tributários sub-rogam-se no preço pago, entregando o imóvel livre de IPTU pretérito (salvo disposição expressa em contrário em leilões extrajudiciais). Já a dívida de condomínio tem natureza propter rem: se o edital prever expressamente que o passivo condominial corre por conta do arrematante, esse valor deve ser integralmente abatido do seu Lance Teto.",
                  },
                  {
                    q: "Como funciona a desocupação de imóvel ocupado adquirido em leilão?",
                    a: "Mais de 85% dos imóveis em leilão encontram-se ocupados — exatamente o que gera o deságio de 40% a 50%. Na alienação fiduciária (Lei nº 9.514/97, Art. 30), a lei prevê liminar de reintegração de posse em 60 dias após o registro. Em leilão judicial, o próprio juiz do processo expede o mandado de imissão na posse (Art. 901, § 1º, do CPC). Na prática, acordos amigáveis de saída costumam resolver a posse entre 30 e 90 dias.",
                  },
                  {
                    q: "Por que a avaliação do edital às vezes difere do valor real de mercado no bairro?",
                    a: "Em processos judiciais antigos, o laudo de avaliação pode ter sido homologado há anos (ficando defasado) ou pode ter avaliado a área total do terreno sem refletir a liquidez real da tipologia. Por isso o Dossiê finHouse confronta automaticamente a avaliação do edital com o R$/m² real do bairro (faixa P25, Mediana e P75 FipeZAP/SP) e sinaliza distorções superiores a 25%.",
                  },
                ].map((item) => (
                  <details key={item.q} className="group px-5 py-3.5 text-xs">
                    <summary className="font-bold text-[#0F172A] cursor-pointer list-none flex items-center justify-between gap-3">
                      <span>{item.q}</span>
                      <span className="w-5 h-5 rounded-full bg-white border border-[#E2E8F0] text-[#475569] flex items-center justify-center shrink-0 group-open:rotate-45 transition-transform font-semibold">
                        +
                      </span>
                    </summary>
                    <p className="text-[#475569] mt-2.5 leading-relaxed">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>

            {/* CARD LATERAL DE CONVERSÃO: MÓDULO PREMIUM (15 DIAS GRÁTIS) */}
            <div className="lg:col-span-4 rounded-2xl bg-[#0F2744] text-white p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-emerald-300 border border-white/15">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  15 dias de teste grátis
                </span>
                <span className="text-[11px] text-slate-300">Sem cartão</span>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-base font-bold tracking-[-0.01em] text-white">
                  Ranking de ROI &amp; Dossiês Completos em SP
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Acesse a tabela completa dos {lots.length || 500}+ imóveis ativos em SP com cálculo automático de ROI, Lance Teto e leitura do edital.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-slate-200 pt-1">
                {[
                  "ROI e Lance Teto real descontando ITBI, leiloeiro, cartório e reforma",
                  "Dossiês completos ilimitados (edital, matrícula, IPTU, condomínio e posse)",
                  "Ranking comparativo de todos os lotes de SP pelo maior retorno",
                  "Comparador lado a lado de até 3 opções + Exportação CSV e PDF",
                ].map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 space-y-2">
                <Link
                  href="/leilaocom-ia/premium"
                  className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-[#0F2744] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {hasActiveUserTrial
                      ? "Acessar Painel Premium Agora"
                      : "Liberar 15 Dias Grátis com Google"}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
                <p className="text-[11px] text-center text-slate-300">
                  Após os 15 dias: {DOSSIE_PRICE} (sem cobrança automática)
                </p>
              </div>
            </div>
          </div>

          {/* AVISO LEGAL E PREVENÇÃO A FRAUDES */}
          <div className="pt-6 border-t border-[#E2E8F0] flex items-start gap-2.5 text-[11px] text-[#64748B] leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong className="text-[#334155]">
                Aviso importante e prevenção a fraudes:
              </strong>{" "}
              Os dados, valores, datas e estimativas exibidos são coletados automaticamente e estão sujeitos a divergências ou atualizações. Verifique sempre o edital e a página oficial do leiloeiro antes de realizar qualquer cadastro ou ofertar um lance. Certifique-se da autenticidade do portal e do registro ativo do leiloeiro na Junta Comercial (JUCESP) para evitar sites falsos e fraudes.
            </p>
          </div>
        </div>
      </section>

      {/* ─── FOOTER OFICIAL FINHOUSE (RESPALDO INSTITUCIONAL) ─── */}
      <Footer />
    </div>
  );
}
