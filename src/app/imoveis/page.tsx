import { Metadata, ResolvingMetadata } from "next";
import { Suspense } from "react";
import ImoveisContent from "./ImoveisContent";
import { supabase } from "@/lib/supabase";

type Props = {
    searchParams: Promise<{ id?: string }>;
};

export async function generateMetadata(
    { searchParams }: Props,
    parent: ResolvingMetadata
): Promise<Metadata> {
    const { id } = await searchParams;

    if (id) {
        const { data: listing } = await supabase
            .from("listings")
            .select("title, description, images")
            .eq("id", id)
            .single();

        if (listing) {
            const firstImage = listing.images && listing.images.length > 0 ? listing.images[0] : null;

            return {
                title: listing.title,
                description: listing.description || "Confira este imóvel incrível no portal finHouse.",
                alternates: {
                    canonical: `/imoveis?id=${encodeURIComponent(id)}`,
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
        title: "Imóveis Selecionados em São Paulo",
        description: "Explore nossa curadoria de imóveis exclusivos para compra, venda e investimento em São Paulo com assessoria finHouse.",
        alternates: {
            canonical: "/imoveis",
        },
    };
}

export default function ImoveisPage() {
    return (
        <Suspense fallback={null}>
            <ImoveisContent />
        </Suspense>
    );
}
