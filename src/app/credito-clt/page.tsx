import { Suspense } from "react";
import CreditoCltClient from "./CreditoCltClient";

export default function CreditoCltPage() {
  return (
    <Suspense fallback={null}>
      <CreditoCltClient />
    </Suspense>
  );
}
