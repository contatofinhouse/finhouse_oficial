import { Metadata, ResolvingMetadata } from "next";
import { Suspense } from "react";
import HomeContent from "./HomeContent";
import InstitutionalHome from "@/components/InstitutionalHome";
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
        title: listing.title,
        description:
          listing.description || "Confira este imóvel no portal finHouse.",
        alternates: {
          canonical: `/?id=${encodeURIComponent(id)}`,
        },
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
    title: {
      absolute:
        "finHouse | Leilões com IA, Gestão Short & Long Stays e Crédito Imobiliário",
    },
    description:
      "Ecossistema imobiliário em São Paulo: leilões de imóveis com IA, gestão Short Stays (Airbnb) e Long Stays, imóveis selecionados e financiamento imobiliário.",
    alternates: {
      canonical: "/",
    },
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

  return <InstitutionalHome />;
}
