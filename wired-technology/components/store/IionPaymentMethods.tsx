import { Banknote, Smartphone, Landmark } from "lucide-react";

const methods = [
  { id: "pse", name: "PSE", note: "Débito desde tu banco" },
  { id: "nequi", name: "Nequi", note: "Aprueba el pago en tu app" },
  { id: "bancolombia", name: "Bancolombia", note: "Paga desde tu cuenta" },
];

function PaymentBrand({ id }: { id: string }) {
  if (id === "pse") return <svg viewBox="0 0 52 52" className="h-11 w-11" aria-hidden="true"><circle cx="26" cy="26" r="23" fill="#00549F" stroke="#F5A800" strokeWidth="3"/><text x="26" y="31" textAnchor="middle" fontSize="17" fontStyle="italic" fontWeight="700" fill="white">pse</text></svg>;
  if (id === "nequi") return <Smartphone size={30} className="text-[#52004B]" aria-hidden="true" />;
  return <Landmark size={30} className="text-green" aria-hidden="true" />;
}

export function IionPaymentMethods() {
  return <section aria-labelledby="iion-methods-title" className="rounded-2xl border border-graphite bg-graphite text-white p-4 shadow-sm sm:p-6">
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neon text-graphite"><Banknote size={22} aria-hidden="true" /></span>
      <div>
        <p className="text-xs font-bold uppercase tracking-[.12em] text-neon">Varias formas de pago</p>
        <h2 id="iion-methods-title" className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">Paga como prefieras</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-200">Elige una de estas opciones al abrir el enlace de pago.</p>
      </div>
    </div>
    <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
      {methods.map(({ id, name, note }) => <li key={name} className="flex min-h-[92px] items-center gap-3 rounded-xl border border-hair bg-[#FAFAFB] p-3 sm:p-4">
        <span aria-hidden="true" className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl border border-hair bg-white shadow-sm"><PaymentBrand id={id} /></span>
        <span className="min-w-0"><strong className="block text-sm font-bold text-graphite sm:text-base">{name}</strong><span className="mt-0.5 block text-xs leading-snug text-muted">{note}</span></span>
      </li>)}
    </ul>
    <p className="mt-4 text-xs leading-relaxed text-slate-200">Completa el pago en iion pay. Wired no recibe tus claves ni datos bancarios.</p>
  </section>;
}
