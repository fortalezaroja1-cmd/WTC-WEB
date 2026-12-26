import {GatewayProvider} from "@/components/store/Gateway";
import {enabled} from "@/lib/mp-checkout";
import type { ReactNode } from "react";

// Resolver las variantes publicadas al entrar al pago, incluso después de un cambio de inventario.
export const dynamic = "force-dynamic";

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <GatewayProvider enabled={enabled}>{children}</GatewayProvider>;
}
