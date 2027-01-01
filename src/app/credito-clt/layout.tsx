import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crédito CLT — Consignado Privado e Troca de Dívida",
  description:
    "Simule sua margem consignável CLT (até 35% da renda) em 30 segundos. Troque dívidas caras de cartão e cheque especial por parcelas menores com sigilo 100% LGPD e zero custo para o RH.",
  keywords: [
    "crédito CLT",
    "consignado privado CLT",
    "crédito do trabalhador",
    "simulador margem consignável 35%",
    "trocar dívida cartão consignado CLT",
    "bem-estar financeiro RH",
    "finHouse",
  ],
  alternates: {
    canonical: "/credito-clt",
  },
  openGraph: {
    title: "Crédito CLT — Simulador de Margem e Troca de Dívida | finHouse",
    description:
      "Simule em 30 segundos sua margem consignável CLT com sigilo 100% LGPD. Conheça também nosso produto completo para RHs (TalentPass).",
    url: "https://www.finhousebr.com.br/credito-clt",
    siteName: "finHouse",
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Crédito CLT — Simule sua margem em 30s | finHouse",
    description:
      "Troque dívidas caras por parcelas mais leves com atendimento humanizado e sigilo total (LGPD).",
  },
};

const creditoCltJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "FinancialService",
      name: "finHouse — Crédito CLT (Consignado Privado)",
      url: "https://www.finhousebr.com.br/credito-clt",
      provider: { "@id": "https://www.finhousebr.com.br/#organization" },
      areaServed: {
        "@type": "Country",
        name: "Brasil",
      },
      description:
        "Atendimento de correspondente bancário para simulação de Crédito do Trabalhador (Consignado Privado CLT) e troca de dívidas caras.",
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Meu RH ou chefe vai ficar sabendo que eu simulei?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Não. A simulação e o atendimento com a finHouse têm sigilo 100% LGPD. O RH da empresa não tem acesso aos valores simulados, ao motivo da solicitação nem às suas informações financeiras pessoais.",
          },
        },
        {
          "@type": "Question",
          name: "Como funciona a margem consignável de até 35% no Crédito CLT?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No Crédito do Trabalhador (Consignado Privado CLT), a parcela mensal do empréstimo costuma respeitar o limite de até 35% da renda líquida disponível do colaborador, conforme as regras do eSocial e dos bancos parceiros.",
          },
        },
        {
          "@type": "Question",
          name: "Qual é o custo ou risco para a empresa e o RH?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Custo zero e risco zero para o CNPJ. A empresa não empresta dinheiro próprio, não atua como avalista e não paga mensalidade. O contrato é formalizado diretamente entre o colaborador e o banco parceiro.",
          },
        },
        {
          "@type": "Question",
          name: "Posso usar o Crédito CLT para trocar dívida de cartão ou cheque especial?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Sim. Esse é um dos usos mais comuns: substituir dívidas com juros elevados (como rotativo do cartão ou cheque especial) por uma parcela fixa e mais previsível.",
          },
        },
        {
          "@type": "Question",
          name: "Preciso enviar CPF ou documentos aqui no site?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Não. A simulação inicial nesta página pede apenas valores estimados (salário líquido, valor desejado e prazo). Qualquer conferência oficial é feita diretamente no atendimento humanizado pelo WhatsApp e na assinatura digital do banco.",
          },
        },
      ],
    },
  ],
};

export default function CreditoCltLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(creditoCltJsonLd) }}
      />
      {children}
    </>
  );
}
