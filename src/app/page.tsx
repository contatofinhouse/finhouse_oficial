import { Metadata, ResolvingMetadata } from "next";
import { Suspense } from "react";
import HomeContent from "./HomeContent";
import LeilaoComIaPage from "./leilaocom-ia/page";
import { supabase } from "@/lib/supabase";

type Props = {
  searchParams: Promise<{ id?: string; lote?: string }>;
};

export async function generateMetadata(
  { searchParams }: Props,
  _parent: ResolvingMetadata
): Promise<Metadata> {
  const { id } = await searchParams;

  if (id) {
    const { data: listing } = await supabase
      .from("listings")
      .select("title, description, images")
      .eq("id", id)
      .single();

    if (listing) {
      const firstImage =
        listing.images && listing.images.length > 0 ? listing.images[0] : null;

      return {
        title: `${listing.title} | finHouse`,
        description:
          listing.description || "Confira este imóvel no portal finHouse.",
        openGraph: {
          title: listing.title,
          description: listing.description,
          images: firstImage ? [firstImage] : [],
          type: "website",
        },
        twitter: {
          card: "summary_large_image",
          title: listing.title,
          description: listing.description,
          images: firstImage ? [firstImage] : [],
        },
      };
    }
  }

  return {
    title: "finHouse | Leilões de Imóveis em SP, Imóveis e Financiamento",
    description:
      "Encontre imóveis em leilão em São Paulo com 30% a 60% de desconto, imóveis selecionados e simulação de financiamento bancário na finHouse.",
  };
}

export default async function Page({ searchParams }: Props) {
  const { id } = await searchParams;

  // Preserva links antigos de imóveis compartilhados (/?id=...)
  if (id) {
    return (
      <Suspense fallback={null}>
        <HomeContent />
      </Suspense>
    );
  }

  // Opção B: Home abre diretamente no explorador unificado de Leilões em SP
  return (
    <Suspense fallback={null}>
      <LeilaoComIaPage />
    </Suspense>
  );
}
