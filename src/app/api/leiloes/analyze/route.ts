import { NextResponse } from "next/server";
import { isAuctionUpcoming } from "@/lib/leiloes-service";

function parseBRLNumber(raw?: string | null): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d,]/g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  return isNaN(val) ? 0 : val;
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/id="[^"]*"/gi, " ")
    .replace(/class="[^"]*"/gi, " ")
    .replace(/data-[a-z0-9-]+="[^"]*"/gi, " ")
    .replace(/[a-z0-9-]+="[^"]*"/gi, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function scrapeLotDetailPage(sourceUrl: string) {
  const seenUrls = new Set<string>();
  const documentsRead: { label: string; url: string }[] = [];

  // 1. Caso Superbid / Sold Leilões (SPA -> consulta direta na API offer-query)
  const sbMatch = sourceUrl.match(/superbid\.net\/oferta\/(\d+)/i);
  if (sbMatch?.[1]) {
    const sbRes = await fetch(
      `https://offer-query.superbid.net/offers/?portalId=[2,15]&filter=id:${sbMatch[1]}`,
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
      }
    );
    if (sbRes.ok) {
      const sbData = await sbRes.json().catch(() => ({}));
      const offer = sbData?.offers?.[0];
      if (offer) {
        if (Array.isArray(offer.product?.attachments)) {
          for (const att of offer.product.attachments) {
            if (att?.link && !seenUrls.has(att.link)) {
              seenUrls.add(att.link);
              const fname = String(att.originalFileName || "Anexo Oficial").trim();
              documentsRead.push({
                label: /mat/i.test(fname) ? "Matrícula do Imóvel" : fname,
                url: att.link,
              });
            }
          }
        }
        if (documentsRead.length === 0) {
          documentsRead.push({ label: "Página Oficial e Edital", url: sourceUrl });
        }
        const desc = stripTags(
          `${offer.offerDescription?.offerDescription || ""} ${
            offer.product?.detailedDescription || ""
          }`
        ).slice(0, 7500);
        const sbLivePrice =
          typeof offer.price === "number" && offer.price > 0
            ? Math.round(offer.price)
            : null;
        const sbImages: string[] = [];
        if (Array.isArray(offer.product?.galleryJson)) {
          for (const g of offer.product.galleryJson) {
            const u =
              typeof g?.link === "string"
                ? g.link.trim()
                : typeof g?.thumbnailUrl === "string"
                ? g.thumbnailUrl.trim()
                : "";
            if (u && (!g.type || g.type === "photo") && !sbImages.includes(u)) {
              sbImages.push(u);
            }
          }
        }
        if (
          offer.product?.thumbnailUrl &&
          !sbImages.includes(offer.product.thumbnailUrl)
        ) {
          sbImages.unshift(offer.product.thumbnailUrl);
        }
        return {
          legalText: desc,
          documentsRead,
          exactLat: null,
          exactLng: null,
          exactAuctionDate: null,
          lotImage: sbImages[0] || offer.product?.thumbnailUrl || null,
          lotImages: sbImages,
          liveMinBid: sbLivePrice,
          liveMarketValue: null,
          liveDiscountPct: null,
          liveIsSecondPraca: null,
          liveModality: null,
        };
      }
    }
  }

  // 2. Caso Sodré Santoro (consulta API de anexos e condições de venda)
  const ssMatch = sourceUrl.match(/sodresantoro\.com\.br\/leilao\/(\d+)\/lote\/(\d+)/i);
  if (ssMatch?.[1]) {
    const auctionId = ssMatch[1];
    const [attRes, condRes] = await Promise.allSettled([
      fetch(
        `https://prd-api.sodresantoro.com.br/api/v1/site/attachments?auctionId=${auctionId}`,
        { headers: { "User-Agent": "Mozilla/5.0" } }
      ),
      fetch(
        `https://prd-api.sodresantoro.com.br/api/v1/site/conditions-of-sale?auctionId=${auctionId}`,
        { headers: { "User-Agent": "Mozilla/5.0" } }
      ),
    ]);
    let condText = "";
    if (attRes.status === "fulfilled" && attRes.value.ok) {
      const attData = await attRes.value.json().catch(() => ({}));
      if (Array.isArray(attData?.data)) {
        for (const a of attData.data) {
          if (a?.link && !seenUrls.has(a.link)) {
            seenUrls.add(a.link);
            documentsRead.push({
              label: a.name || "Edital e Condições",
              url: a.link,
            });
          }
        }
      }
    }
    if (condRes.status === "fulfilled" && condRes.value.ok) {
      const condData = await condRes.value.json().catch(() => ({}));
      if (condData?.data?.text) {
        condText = stripTags(condData.data.text).slice(0, 7500);
      }
    }
    if (documentsRead.length === 0) {
      documentsRead.push({ label: "Página Oficial e Edital", url: sourceUrl });
    }
    return {
      legalText: condText,
      documentsRead,
      exactLat: null,
      exactLng: null,
      exactAuctionDate: null,
      lotImage: null,
      lotImages: [] as string[],
      liveMinBid: null,
      liveMarketValue: null,
      liveDiscountPct: null,
      liveIsSecondPraca: null,
      liveModality: null,
    };
  }

  const res = await fetch(sourceUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    },
  });

  if (!res.ok) {
    throw new Error(`Não foi possível acessar a página do leilão (${res.status})`);
  }

  let html = await res.text();

  // Se for Frazão Leilões, anexa o HTML de /Sale/LotDocs para capturar Edital, Matrícula e Laudo
  const frazaoDocsMatch = html.match(
    /id="LotDocs"[^>]*data-leilao-id="(\d+)"[^>]*data-lote-id="(\d+)"/i
  );
  if (frazaoDocsMatch?.[1] && frazaoDocsMatch?.[2]) {
    try {
      const fzRes = await fetch(
        `https://www.frazaoleiloes.com.br/Sale/LotDocs?loteId=${frazaoDocsMatch[2]}&leilaoId=${frazaoDocsMatch[1]}`,
        { headers: { "User-Agent": "Mozilla/5.0" } }
      );
      if (fzRes.ok) {
        html += "\n" + (await fzRes.text());
      }
    } catch {}
  }

  // Extrai links reais de PDFs (Edital, Matrícula, Laudo) priorizando o texto âncora e nome real
  const anchorMatches = [
    ...html.matchAll(
      /<a[^>]*href=["']([^"']+\.pdf(?:\?[^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi
    ),
  ];

  for (const match of anchorMatches) {
    const rawUrl = match[1].replace(/&amp;/g, "&").trim();
    const fullUrl = rawUrl.startsWith("http")
      ? rawUrl
      : rawUrl.startsWith("//")
      ? `https:${rawUrl}`
      : new URL(rawUrl, sourceUrl).toString();

    const lower = fullUrl.toLowerCase();
    if (
      lower.includes("privacidade") ||
      lower.includes("modelo-de-proposta") ||
      seenUrls.has(fullUrl)
    ) {
      continue;
    }
    seenUrls.add(fullUrl);

    // Texto âncora visível no HTML (ex: "Edital de venda do imóvel", "Laudo de Avaliação", "Matricula")
    const anchorText = stripTags(match[2] || "").trim();

    let label = "";
    const anchorLower = anchorText.toLowerCase();

    if (anchorText && anchorText.length > 2 && anchorText.length < 50 && !anchorLower.includes("clique aqui")) {
      label = anchorText;
    } else if (anchorLower.includes("edital") || lower.includes("edital")) {
      label = "Edital de Venda / Leilão";
    } else if (anchorLower.includes("matr") || lower.includes("matricula")) {
      label = "Matrícula do Imóvel";
    } else if (anchorLower.includes("laudo") || lower.includes("laudo")) {
      label = "Laudo de Avaliação";
    } else {
      // Tenta extrair do nome do arquivo (ex: "I37795lote001Editaldevendadoimovel...pdf")
      const filename = fullUrl.split("/").pop()?.split("?")[0] || "";
      if (/edital/i.test(filename)) {
        label = "Edital de Venda";
      } else if (/matricula/i.test(filename)) {
        label = "Matrícula do Imóvel";
      } else if (/laudo/i.test(filename)) {
        label = "Laudo de Avaliação";
      } else {
        label = "Edital e Regulamento";
      }
    }

    // Normaliza acentos comuns
    if (label.toLowerCase() === "matricula") label = "Matrícula do Imóvel";
    if (label.toLowerCase() === "edital") label = "Edital de Venda";
    if (label.toLowerCase() === "laudo") label = "Laudo de Avaliação";

    documentsRead.push({ label, url: fullUrl });
  }

  // Fallback caso algum link de PDF não estivesse em tag <a> comum
  const rawPdfMatches = [
    ...new Set(html.match(/https?:\/\/[^"'\s>]+\.pdf/gi) || []),
  ];
  for (const url of rawPdfMatches) {
    const lower = url.toLowerCase();
    if (
      lower.includes("privacidade") ||
      lower.includes("modelo-de-proposta") ||
      seenUrls.has(url)
    ) {
      continue;
    }
    seenUrls.add(url);

    let label = "Edital de Venda";
    if (lower.includes("matricula")) label = "Matrícula do Imóvel";
    else if (lower.includes("laudo")) label = "Laudo de Avaliação";
    else if (lower.includes("edital")) label = "Edital de Venda";

    documentsRead.push({ label, url });
  }

  if (documentsRead.length === 0) {
    documentsRead.push({ label: "Página Oficial e Edital", url: sourceUrl });
  }

  // 1. Data oficial, praça ativa e lance mínimo em tempo real direto da página do lote
  let exactAuctionDate: string | null = null;
  let liveMinBid: number | null = null;
  let liveMarketValue: number | null = null;
  let liveDiscountPct: number | null = null;
  let liveIsSecondPraca: boolean | null = null;
  let liveModality: string | null = null;

  // Portal Zuk: extrai da tag de data e blocos de praça do próprio lote (antes de similares)
  const zukSemIdx = html.indexOf("semelhantes");
  const topZukHtml = zukSemIdx > -1 ? html.slice(0, zukSemIdx) : html.slice(0, 45000);
  const zukActionMatch = topZukHtml.match(
    /class="card-action-item-date"[^>]*>([\s\S]*?)<\/span>/i
  );
  if (zukActionMatch?.[1]) {
    const rawZukDate = stripTags(zukActionMatch[1]).trim();
    exactAuctionDate = rawZukDate
      .replace(/(\d{2}\/\d{2}\/)(\d{2})(\s*(?:às|as)\s*\d{2})h(\d{2})/i, "$120$2$3:$4")
      .replace(/h(\d{2})/i, ":$1");
  }

  // Mega Leilões: extrai 1ª e 2ª praça em tempo real (cortando antes dos cards de lotes relacionados)
  const megaCardsIdx = html.indexOf('<div class="card open">');
  const topMegaHtml = megaCardsIdx > -1 ? html.slice(0, megaCardsIdx) : html;
  if (sourceUrl.includes("megaleiloes.com.br")) {
    const megaFirstMatch = topMegaHtml.match(
      /class="card-first-instance-date">[\s\S]*?<b>[^<]*<\/b>\s*([^<]+)/i
    );
    const megaSecondMatch = topMegaHtml.match(
      /class="card-second-instance-date">[\s\S]*?<b>[^<]*<\/b>\s*([^<]+)/i
    );
    const megaFirstValMatch = topMegaHtml.match(
      /class="instance\s+first[^"]*"[\s\S]{0,650}?class="card-instance-value">\s*R\$\s*([\d.,]+)/i
    );
    const megaSecondValMatch = topMegaHtml.match(
      /class="card-second-instance-date"[\s\S]{0,650}?class="card-instance-value">\s*R\$\s*([\d.,]+)/i
    );
    const megaHeaderPriceMatch = topMegaHtml.match(
      /class="[^"]*\bprice\b[^"]*"[\s\S]{0,300}?class="value">\s*R\$\s*([\d.,]+)/i
    );
    const batchTypeMatch = topMegaHtml.match(/class="batch-type">\s*([^<]+)\s*</i);

    const firstDate = (megaFirstMatch?.[1] || "").replace(/\s+/g, " ").trim();
    const secondDate = (megaSecondMatch?.[1] || "").replace(/\s+/g, " ").trim();
    const firstVal = parseBRLNumber(megaFirstValMatch?.[1]);
    const secondVal = parseBRLNumber(megaSecondValMatch?.[1]);
    const headerVal = parseBRLNumber(megaHeaderPriceMatch?.[1]);
    const hasSecond = Boolean(secondDate) && secondVal > 0;
    const firstPassed =
      /class="instance\s+first\s+passed"/i.test(topMegaHtml) ||
      (Boolean(firstDate) && hasSecond && !isAuctionUpcoming(firstDate));

    liveIsSecondPraca = hasSecond && firstPassed;
    exactAuctionDate = liveIsSecondPraca
      ? secondDate
      : firstDate || secondDate || exactAuctionDate;

    if (liveIsSecondPraca) {
      const activeBid = Math.round(
        headerVal > 0 && (firstVal <= 0 || headerVal < firstVal * 0.98)
          ? headerVal
          : secondVal || headerVal
      );
      if (activeBid > 0) {
        liveMinBid = activeBid;
        liveMarketValue = Math.round(firstVal > activeBid ? firstVal : activeBid);
        liveDiscountPct =
          liveMarketValue > activeBid
            ? Math.round((1 - activeBid / liveMarketValue) * 100)
            : 0;
      }
    } else if (headerVal > 0 || firstVal > 0) {
      liveMinBid = Math.round(headerVal || firstVal);
      if (hasSecond) {
        liveMarketValue = Math.round(firstVal > liveMinBid ? firstVal : liveMinBid);
        liveDiscountPct = 0;
      }
    }

    if (batchTypeMatch?.[1]) {
      const bt = batchTypeMatch[1].trim().toLowerCase();
      if (bt.includes("extrajudicial")) {
        liveModality = "Extrajudicial";
      } else if (bt.includes("judicial")) {
        liveModality = "Leilão Judicial";
      }
    }
  }

  // Fallback seguro: busca tags card-property-price-data ANTES de qualquer carrossel (Portal Zuk)
  if (sourceUrl.includes("portalzuk.com.br")) {
    const priceDataMatches = [
      ...topZukHtml.matchAll(/class="card-property-price-data"[^>]*>([^<]+)/gi),
    ].map((m) => m[1].trim());
    const priceValMatches = [
      ...topZukHtml.matchAll(
        /card-property-price-value">R\$\s*(?:<span[^>]*>)?([\d.,]+)/gi
      ),
    ].map((m) => parseBRLNumber(m[1]));

    const zFirstDate = priceDataMatches[0] || "";
    const zSecondDate = priceDataMatches[1] || "";
    const zp1 = priceValMatches[0] || 0;
    const zp2 = priceValMatches[1] || 0;
    const zFirstOpen =
      Boolean(zFirstDate) && Boolean(zSecondDate) && isAuctionUpcoming(zFirstDate);
    if (zp1 > 0) {
      liveIsSecondPraca = !zFirstOpen && zp2 > 0 && zp2 < zp1;
      liveMinBid = liveIsSecondPraca ? Math.round(zp2) : Math.round(zp1);
      liveMarketValue = liveIsSecondPraca ? Math.round(zp1) : liveMinBid;
      liveDiscountPct =
        liveIsSecondPraca && liveMarketValue > liveMinBid
          ? Math.round((1 - liveMinBid / liveMarketValue) * 100)
          : 0;
      if (!exactAuctionDate) {
        exactAuctionDate = zFirstOpen ? zFirstDate : zSecondDate || zFirstDate || null;
      }
    }
  }

  // Coordenadas exatas se disponíveis no HTML (ex: Portal Zuk)
  const latMatch = html.match(/var\s+maps_lat\s*=\s*(-?\d+\.\d+)/);
  const lngMatch = html.match(/var\s+maps_lng\s*=\s*(-?\d+\.\d+)/);
  const exactLat = latMatch ? parseFloat(latMatch[1]) : null;
  const exactLng = lngMatch ? parseFloat(lngMatch[1]) : null;

  // Extrai o texto jurídico relevante de forma ESTRITAMENTE ISOLADA (sem vazamento de outros lotes)
  let legalText = "";

  const megaDescIdx = html.indexOf('id="tab-description"');
  if (megaDescIdx > -1) {
    const sliceEnd = html.indexOf("</div>", megaDescIdx + 2000);
    const rawSlice = html.slice(megaDescIdx, sliceEnd > -1 ? sliceEnd + 3000 : megaDescIdx + 7000);
    // Remove a tag de abertura <div id="tab-description" ...> inteira antes de limpar
    const cleanTag = rawSlice.replace(/^[^>]*>/, "");
    legalText += stripTags(cleanTag) + "\n\n";
  }

  const zukDescIdx = html.indexOf("Descrição do imóvel");
  if (zukDescIdx > -1) {
    // Corta antes do carrossel ("card-property", "swiper-slide" ou "semelhantes")
    const nextCardIdx = html.indexOf('class="card-property', zukDescIdx + 150);
    const endSlice = nextCardIdx > -1 ? nextCardIdx : zukDescIdx + 5000;
    const rawSlice = html.slice(zukDescIdx, endSlice);
    const cleanTag = rawSlice.replace(/^[^>]*>/, "");
    legalText += stripTags(cleanTag) + "\n\n";
  }

  if (!legalText) {
    const semIdx = html.indexOf("semelhantes");
    const safeHtml = semIdx > -1 ? html.slice(0, semIdx) : html.slice(0, 15000);
    legalText = stripTags(safeHtml).slice(0, 6000);
  }

  // Extrai todas as fotos oficiais em alta definição do lote (sem capturar logos/ícones ou lotes relacionados)
  const lotImages: string[] = [];
  const addLotImg = (raw?: string | null) => {
    if (!raw) return;
    let url = raw.replace(/&amp;/g, "&").trim();
    if (!url) return;
    if (url.startsWith("//")) url = `https:${url}`;
    if (!url.startsWith("http")) return;
    const low = url.toLowerCase();
    if (
      low.includes("logo") ||
      low.includes("icon") ||
      low.includes("bank_icons") ||
      low.includes("avatar") ||
      low.includes("placeholder") ||
      low.endsWith(".svg")
    ) {
      return;
    }
    // Upgrade automático de miniaturas do Mega Leilões para 1024x768
    url = url.replace(/_(?:320x240|670x380)(\.[a-z]+)$/i, "_1024x768$1");
    if (!lotImages.includes(url)) {
      lotImages.push(url);
    }
  };

  if (sourceUrl.includes("megaleiloes.com.br")) {
    for (const m of topMegaHtml.matchAll(/data-mfp-src=["']([^"']+)["']/gi)) {
      addLotImg(m[1]);
    }
    const owlIdx = topMegaHtml.indexOf('class="owl-carousel"');
    if (owlIdx > -1) {
      const owlEnd = topMegaHtml.indexOf("</div>", owlIdx + 40);
      const owlSlice = topMegaHtml.slice(owlIdx, owlEnd > -1 ? owlEnd + 500 : owlIdx + 6000);
      for (const m of owlSlice.matchAll(/https:\/\/cdn\d*\.megaleiloes\.com\.br\/batches\/[^"'\s>]+/gi)) {
        addLotImg(m[0]);
      }
    }
  } else if (sourceUrl.includes("portalzuk.com.br")) {
    for (const m of topZukHtml.matchAll(/https:\/\/imagens\.portalzuk\.com\.br\/(?:detalhe|fotos|imovel)\/[^"'\s>)]+/gi)) {
      addLotImg(m[0]);
    }
  } else if (sourceUrl.includes("frazaoleiloes.com.br")) {
    const fzCut = html.search(/Outros lotes|Lotes semelhantes/i);
    const fzSlice = fzCut > -1 ? html.slice(0, fzCut) : html.slice(0, 60000);
    for (const m of fzSlice.matchAll(/https:\/\/cdn\.frazaoleiloes\.com\.br\/images\/lot\/[^"'\s>)]+/gi)) {
      addLotImg(m[0]);
    }
  } else if (sourceUrl.includes("biasileiloes.com.br")) {
    const bsCut = html.search(/Outros lotes|Lotes semelhantes/i);
    const bsSlice = bsCut > -1 ? html.slice(0, bsCut) : html.slice(0, 60000);
    for (const m of bsSlice.matchAll(/https?:\/\/[^"'\s>)]*biasileiloes[^"'\s>)]*\.(?:jpg|jpeg|png|webp)/gi)) {
      addLotImg(m[0]);
    }
  } else if (sourceUrl.includes("grupolance.com.br")) {
    const glCut = html.search(/Outros lotes|Lotes semelhantes/i);
    const glSlice = glCut > -1 ? html.slice(0, glCut) : html.slice(0, 60000);
    for (const m of glSlice.matchAll(/https?:\/\/[^"'\s>)]*(?:grupolance|cloudfront)[^"'\s>)]*\.(?:jpg|jpeg|png|webp)/gi)) {
      addLotImg(m[0]);
    }
  }

  // Fallback / complemento com og:image de alta resolução
  const ogImageMatch =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
  addLotImg(ogImageMatch?.[1]);

  const lotImage = lotImages[0] || ogImageMatch?.[1]?.trim() || null;

  return {
    legalText: legalText.slice(0, 7500),
    documentsRead,
    exactLat,
    exactLng,
    exactAuctionDate,
    lotImage,
    lotImages: lotImages.slice(0, 20),
    liveMinBid,
    liveMarketValue,
    liveDiscountPct,
    liveIsSecondPraca,
    liveModality,
  };
}

function buildSmartExtractionFromLegalText(
  legalText: string,
  title: string,
  modality: string,
  exactAuctionDate?: string | null
) {
  const lower = legalText.toLowerCase();

  // Matrícula
  const matMatch = legalText.match(/matr[íi]cula\s*n?[º°]?\s*([\d.]+[^,.;\n]{0,55})/i);
  const matriculaStatus = matMatch
    ? `Extraído do edital: Matrícula ${matMatch[1].trim()}.`
    : "Matrícula referenciada nos documentos oficiais do lote (ver PDF anexo).";

  // Ocupação
  const isDesocupado = lower.includes("desocupad");
  const isOcupado = lower.includes("ocupad") && !isDesocupado;
  const occupancy: "Desocupado" | "Ocupado" | "Ver no Edital" = isDesocupado
    ? "Desocupado"
    : isOcupado
    ? "Ocupado"
    : "Ocupado";

  // Dívidas (IPTU e Condomínio): extrai sentença factual de responsabilidade do edital
  let debts =
    "Verificar no edital a regra de quitação ou sub-rogação de débitos tributários e condominiais.";
  const debtMatch =
    legalText.match(
      /((?:eventuais débitos|débitos de condomínio|débitos de iptu|débitos condominiais)[^.]*\.(?:[^.]*pelo banco[^.]*\.)?)/i
    ) ||
    legalText.match(
      /((?:débitos|iptu)[^.]*(?:serão quitados|quitação|sub-roga|responsabilidade)[^.]*\.)/i
    );
  if (debtMatch?.[1] && !debtMatch[1].toLowerCase().includes("condomínio edifício")) {
    debts = debtMatch[1].trim();
  }

  // Alertas de gravames
  const hasUsufruto = lower.includes("usufruto");
  const hasAlienacao =
    lower.includes("alienação fiduciária") ||
    lower.includes("alienacao fiduciaria") ||
    lower.includes("cdhu");
  const hasPenhora = lower.includes("penhora") || lower.includes("indisponibilidade");

  let riskLevel: "baixo" | "medio" | "alto" = "baixo";
  let riskScore = 88;
  let lawyerAlert =
    "Recomendada conferência das certidões atualizadas e estratégia de imissão na posse por advogado especialista antes do lance.";

  if (hasUsufruto) {
    riskLevel = "alto";
    riskScore = 62;
    lawyerAlert =
      "Atenção: O texto do lote menciona USUFRUTO. É indispensável que o advogado verifique a baixa ou óbito do usufrutuário antes de ofertar lance.";
  } else if (hasAlienacao) {
    riskLevel = "medio";
    riskScore = 74;
    lawyerAlert =
      "Consta menção a Alienação Fiduciária / Direitos Aquisitivos no histórico do imóvel. O advogado deve validar se o saldo fiduciário é extinto ou assumido pelo arrematante.";
  } else if (hasPenhora || isOcupado) {
    riskLevel = "medio";
    riskScore = 79;
    lawyerAlert =
      "Imóvel requer diligência processual para baixa de eventuais gravames na matrícula e protocolo de imissão na posse pós-arrematação.";
  }

  const modalityLower = modality.toLowerCase();
  const isStrictlyJudicial =
    modalityLower.includes("judicial") && !modalityLower.includes("extrajudicial");

  const acceptsFinancing =
    lower.includes("financiamento") || (!isStrictlyJudicial && !hasAlienacao);

  const paymentRule =
    lower.includes("parcela") || isStrictlyJudicial
      ? "À vista ou parcelamento (consulte regras do Art. 895 CPC ou parcelamento do comitente no edital)."
      : "À vista, recursos próprios ou financiamento imobiliário finHouse conforme regras do comitente.";

  // Data de encerramento: usa prioritariamente a data extraída do cabeçalho oficial do lote
  let finalAuctionDate = exactAuctionDate || "";
  if (!finalAuctionDate) {
    const dateMatch =
      legalText.match(/(?:encerramento|2ª praça|1ª praça|leilão dia)[^.\n]{0,60}?(\d{1,2}\/\d{1,2}\/\d{2,4}(?:\s*às\s*\d{1,2}[:h]\d{2})?)/i);
    if (dateMatch?.[1]) {
      finalAuctionDate = dateMatch[1].trim();
    }
  }

  const cleanText = legalText
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Divide em frases completas para não cortar no meio com "..."
  const sentences = cleanText.split(/(?<=[.!?])\s+/);
  let summary = "";
  for (const s of sentences) {
    if ((summary + " " + s).trim().length <= 480) {
      summary = (summary + " " + s).trim();
    } else {
      break;
    }
  }

  if (!summary) {
    summary = cleanText.slice(0, 360).trim();
    if (!summary.endsWith(".")) summary += ".";
  }

  return {
    usedAiModel: null,
    riskLevel,
    riskScore,
    occupancy,
    acceptsFinancing,
    auctionDate: finalAuctionDate || undefined,
    aiSummary: summary,
    aiChecklist: {
      debts,
      matriculaStatus,
      paymentRule,
      lawyerAlert,
    },
  };
}

async function analyzeWithGemini(apiKey: string, prompt: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro Gemini API (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawJson) throw new Error("Resposta vazia do Gemini");
  return {
    ...JSON.parse(rawJson),
    usedAiModel: "Gemini 2.5 Flash",
  };
}

async function analyzeWithOpenRouter(apiKey: string, prompt: string) {
  const model =
    process.env.OPENROUTER_MODEL?.trim() || "google/gemini-2.5-flash";

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "HTTP-Referer": "https://www.finhousebr.com.br",
      "X-Title": "finHouse Leilao com IA",
    },
    body: JSON.stringify({
      model,
      temperature: 0.15,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Você é um advogado especialista em leilões de imóveis no Brasil. Responda estritamente em JSON válido, sem blocos markdown.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro OpenRouter API (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawContent = data?.choices?.[0]?.message?.content || "";
  const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Resposta sem JSON válido do OpenRouter");
  return {
    ...JSON.parse(jsonMatch[0]),
    usedAiModel: `OpenRouter (${model})`,
  };
}

async function analyzeWithOpenAI(apiKey: string, prompt: string) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Você é um advogado especialista em leilões de imóveis no Brasil. Responda estritamente em JSON válido.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro OpenAI API (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawJson = data?.choices?.[0]?.message?.content;
  if (!rawJson) throw new Error("Resposta vazia da OpenAI");
  return {
    ...JSON.parse(rawJson),
    usedAiModel: "OpenAI GPT-4o-mini",
  };
}

// Cache de 1h por lote para refletir rapidamente viradas de 1ª -> 2ª praça mantendo consumo mínimo de tokens
const DAILY_ANALYSIS_CACHE_TTL = 60 * 60 * 1000;
const dailyLotAnalysisCache = new Map<
  string,
  { timestamp: number; payload: Record<string, any> }
>();

const ALLOWED_AUCTIONEER_HOSTS = [
  "megaleiloes.com.br",
  "portalzuk.com.br",
  "superbid.net",
  "sodresantoro.com.br",
  "biasileiloes.com.br",
  "frazaoleiloes.com.br",
  "grupolance.com.br",
  "caixa.gov.br",
  "seuimovelbb.com.br",
  "bb.com.br",
];

function isAllowedAuctioneerUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_AUCTIONEER_HOSTS.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

const analyzeIpRateMap = new Map<string, { windowStart: number; count: number }>();

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sourceUrl, title, modality, minBid, marketValue } = body;

    if (!sourceUrl || typeof sourceUrl !== "string") {
      return NextResponse.json(
        { error: "URL do leilão é obrigatória" },
        { status: 400 }
      );
    }

    if (!isAllowedAuctioneerUrl(sourceUrl)) {
      return NextResponse.json(
        { error: "Domínio de leiloeiro não permitido" },
        { status: 400 }
      );
    }

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      "anon";
    const now = Date.now();
    const ipWindow = analyzeIpRateMap.get(clientIp);
    if (!ipWindow || now - ipWindow.windowStart > 60_000) {
      analyzeIpRateMap.set(clientIp, { windowStart: now, count: 1 });
    } else {
      ipWindow.count += 1;
      if (ipWindow.count > 25) {
        return NextResponse.json(
          { error: "Muitas requisições seguidas. Aguarde um instante." },
          { status: 429 }
        );
      }
    }
    const cached = dailyLotAnalysisCache.get(sourceUrl);
    if (cached && now - cached.timestamp < DAILY_ANALYSIS_CACHE_TTL) {
      return NextResponse.json({
        ...cached.payload,
        cachedDaily: true,
      });
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim() || "";
    const geminiKey = process.env.GEMINI_API_KEY?.trim() || "";
    const openAiKey =
      process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 10
        ? process.env.OPENAI_API_KEY.trim()
        : "";
    const apiKey = openRouterKey || geminiKey || openAiKey;

    // 1. Raspa o texto oficial da matrícula/edital, data oficial, valores de praça ao vivo, galeria de fotos e os PDFs na página do leiloeiro
    const {
      legalText,
      documentsRead,
      exactLat,
      exactLng,
      exactAuctionDate,
      lotImage,
      lotImages,
      liveMinBid,
      liveMarketValue,
      liveDiscountPct,
      liveIsSecondPraca,
      liveModality,
    } = await scrapeLotDetailPage(sourceUrl);

    const effectiveModality = liveModality || modality || "";
    const effectiveMinBid = liveMinBid || minBid || 0;

    // 2. Extração factual determinística como base (custo zero de tokens e zero alucinação)
    const factualBase = buildSmartExtractionFromLegalText(
      legalText,
      title || "",
      effectiveModality,
      exactAuctionDate
    );

    const livePricingPatch = {
      ...(typeof liveMinBid === "number" && liveMinBid > 0 ? { minBid: liveMinBid } : {}),
      ...(typeof liveMarketValue === "number" && liveMarketValue > 0
        ? { marketValue: liveMarketValue }
        : {}),
      ...(typeof liveDiscountPct === "number" ? { discountPct: liveDiscountPct } : {}),
      ...(typeof liveIsSecondPraca === "boolean"
        ? { isSecondPraca: liveIsSecondPraca }
        : {}),
      ...(liveModality ? { modality: liveModality } : {}),
    };

    // 3. Se houver chave no servidor (.env.local), roda com prompt enxuto e factual
    if (apiKey) {
      const compactText = legalText.slice(0, 2200);
      const prompt = `Resuma de forma estritamente factual (sem emitir parecer jurídico opinativo) os dados extraídos deste edital de leilão em JSON:
{
  "occupancy": "Ocupado" | "Desocupado",
  "acceptsFinancing": boolean,
  "aiSummary": "Resumo factual objetivo em 2 frases descrevendo o imóvel e o que consta textualmente na descrição oficial.",
  "aiChecklist": {
    "debts": "O que o texto informa sobre responsabilidade de IPTU e Condomínio.",
    "matriculaStatus": "Número da matrícula, Cartório (CRI) e averbações citadas no texto.",
    "paymentRule": "Condições de pagamento mencionadas (à vista, parcelamento ou financiamento).",
    "lawyerAlert": "Quais certidões e pontos do processo um advogado especialista deve conferir nos autos antes do lance."
  }
}
Lote: ${title || ""} | Modalidade: ${effectiveModality} | Lance: R$ ${effectiveMinBid}
Texto do Edital: """${compactText}"""`;

      try {
        const aiResult =
          openRouterKey || apiKey.startsWith("sk-or-")
            ? await analyzeWithOpenRouter(openRouterKey || apiKey, prompt)
            : apiKey.startsWith("sk-")
            ? await analyzeWithOpenAI(apiKey, prompt)
            : await analyzeWithGemini(apiKey, prompt);

        const finalPayload = {
          ...factualBase,
          ...aiResult,
          ...livePricingPatch,
          documentsRead,
          exactLat,
          exactLng,
          imageUrl: lotImage,
          images: lotImages,
        };
        dailyLotAnalysisCache.set(sourceUrl, {
          timestamp: now,
          payload: finalPayload,
        });
        return NextResponse.json(finalPayload);
      } catch (aiErr: any) {
        console.error("Fallback para extração factual direta:", aiErr?.message);
      }
    }

    const fallbackPayload = {
      ...factualBase,
      ...livePricingPatch,
      documentsRead,
      exactLat,
      exactLng,
      imageUrl: lotImage,
      images: lotImages,
    };

    dailyLotAnalysisCache.set(sourceUrl, {
      timestamp: now,
      payload: fallbackPayload,
    });

    return NextResponse.json(fallbackPayload);
  } catch (error: any) {
    console.error("Erro ao analisar lote:", error);
    return NextResponse.json(
      { error: error?.message || "Falha ao analisar o edital do leilão" },
      { status: 500 }
    );
  }
}

