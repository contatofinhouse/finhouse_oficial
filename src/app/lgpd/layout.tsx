import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de Privacidade e LGPD",
  description:
    "Conheça como a finHouse (CNPJ 60.806.192/0001-50) coleta, protege e trata dados pessoais em conformidade com a Lei Geral de Proteção de Dados (LGPD).",
  alternates: {
    canonical: "/lgpd",
  },
};

export default function LgpdLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
