import Link from "next/link";
import { BadgeCheck, ChevronRight, CreditCard, ShieldCheck, Truck } from "lucide-react";

export function StoreTrustTicker() {
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-5" aria-label="Razones para comprar en Wired Technology">
      <div className="overflow-hidden rounded-xl border border-green bg-white shadow-sm">
        <div className="flex flex-col gap-3 bg-green px-4 py-3 text-white lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm font-black"><BadgeCheck size={18} /> ¿Por qué elegir Wired?</div>
          <div className="grid grid-cols-1 gap-2 text-xs font-bold sm:grid-cols-3 sm:gap-5">
            <span className="flex items-center gap-2"><ShieldCheck size={17} /> Referencia verificada</span>
            <span className="flex items-center gap-2"><CreditCard size={17} /> Pagos seguros</span>
            <span className="flex items-center gap-2"><Truck size={17} /> Entrega confirmada</span>
          </div>
        </div>
        <Link href="/productos" className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs font-semibold text-green hover:bg-green-50 sm:text-sm">
          <span>Confirma el valor final, el inventario y el envío antes de pagar.</span>
          <span className="inline-flex shrink-0 items-center gap-1">Ver productos <ChevronRight size={16} /></span>
        </Link>
      </div>
    </section>
  );
}
