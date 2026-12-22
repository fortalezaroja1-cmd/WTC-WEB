import { minimumMessage } from "@/lib/utils";
import Link from "next/link";
import { BadgeCheck, ChevronRight, ClipboardCheck, MessageCircle, RotateCcw, ShieldCheck, Store, Truck } from "lucide-react";
import { prisma } from "@/lib/db";

export const metadata = {
  title: "Envíos, garantías y devoluciones | Wired Technology",
  description: "Condiciones de envío, gestión de garantías, daños y solicitudes de devolución en Wired Technology.",
};

export default async function PoliticasComercialesPage() {
  const whatsappSetting = await prisma.siteSetting.findFirst({ where: { key: "whatsapp" } });
  const whatsapp = whatsappSetting?.value || "573143506623";
  const helpUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola Wired Technology, quiero consultar las condiciones de envío, garantía o devolución de un producto.")}`;

  return (
    <div className="mx-auto max-w-[1040px] px-5 py-8 sm:py-12">
      <nav aria-label="Ruta" className="mb-6 flex items-center gap-1.5 text-xs text-muted">
        <Link href="/" className="hover:text-copper">Inicio</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span className="font-semibold text-slate-dark">Políticas comerciales</span>
      </nav>

      <div className="rounded-3xl bg-graphite px-6 py-8 text-white sm:px-10 sm:py-10">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[.16em] text-copper-bright">Compra con claridad</p>
        <h1 className="mt-3 max-w-[760px] font-display text-3xl font-extrabold leading-tight sm:text-5xl">Envíos, garantías y devoluciones sin letra escondida</h1>
        <p className="mt-4 max-w-[760px] text-sm leading-relaxed text-white/75 sm:text-base">Antes de cobrar confirmamos referencia, inventario, forma de entrega y valor final. Si surge una novedad, el caso queda vinculado al pedido y se gestiona con evidencia.</p>
      </div>

      <section className="mt-6 rounded-2xl bg-cyan-50 p-5"><h2 className="font-display text-xl font-bold">Mínimo de compra</h2><p>{minimumMessage}</p></section>
      <div className="mt-7 grid gap-4 lg:grid-cols-3">
        <PolicyCard icon={Truck} title="Costo de envío">
          <p>Envío urbano por pedido desde Bogotá. Envío gratis desde $999.900 en productos después de descuentos y bono, sin sumar flete ni recaudo. Por debajo de la meta, la tarifa urbana base es $15.000 en Bogotá y $25.000 en los demás municipios cubiertos. Cubre el rollo de mayor precio o, si no hay rollos, la unidad más costosa. Las demás unidades con flete suman el 1,5 % de su valor en Bogotá y el 2,5 % en los otros municipios, sobre precios de catálogo con descuentos antes del bono. Se redondea una sola vez al peso. Si agregas uno de los siete combos con envío gratis, cubre el pedido completo. El cable Andes de 7 hilos #12 y el aluminio #12 mantienen el envío incluido para esas referencias. Sin beneficio de envío gratis, las zonas rurales y destinos sin tarifa requieren cotización antes de pagar.</p>
          <p className="mt-3"><strong>Recoger en Wired</strong> es gratis, sin flete ni recargo de recaudo.</p>
          <p className="mt-3">La contraentrega a domicilio o en oficina suma el 4 % del valor de los productos después de descuentos. El pago completo anticipado no genera ese recargo.</p>
          <p className="mt-3">Para reclamar en oficina de Interrapidísimo, abonas $25.000 en línea. Descontamos ese abono del total y pagas el saldo al recoger.</p>
          <p className="mt-3">La transportadora y el plazo se confirman al cotizar; no publicamos una tarifa o fecha estimada sin los datos del pedido.</p>
        </PolicyCard>

        <PolicyCard icon={ShieldCheck} title="Garantía, daño o error">
          <p>Si el producto llega diferente, incompleto, con daño visible o presenta una posible falla, repórtalo con el número del pedido, una descripción y fotografías o video.</p>
          <p className="mt-3">Revisamos la referencia, el estado y la cobertura aplicable del producto o fabricante antes de indicarte el procedimiento.</p>
          <p className="mt-3">No instales, modifiques ni devuelvas el producto hasta recibir instrucciones del equipo.</p>
        </PolicyCard>

        <PolicyCard icon={RotateCcw} title="Solicitudes de devolución">
          <p>Solicita la revisión antes de enviar mercancía de regreso. Cada caso se evalúa según el motivo, el estado del producto, la referencia y las condiciones aplicables.</p>
          <p className="mt-3">Te comunicamos por escrito si la devolución procede y cómo realizarla. Enviar el producto sin autorización no completa automáticamente el proceso.</p>
          <p className="mt-3">Esta información no limita los derechos que correspondan al comprador.</p>
        </PolicyCard>
      </div>

      <section className="mt-7 rounded-2xl border border-hair bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-green"><ClipboardCheck size={21} /><span className="font-mono text-[11px] font-bold uppercase tracking-[.14em]">Qué pasa cuando reportas un caso</span></div>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            ["1", "Identificamos el pedido", "Confirmamos número, producto, referencia y datos de entrega."],
            ["2", "Revisamos la evidencia", "Validamos el motivo, el estado informado y la cobertura aplicable."],
            ["3", "Enviamos instrucciones", "Te indicamos por escrito el siguiente paso antes de cualquier devolución."],
          ].map(([number, title, text]) => (
            <li key={number} className="rounded-xl bg-paper p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green text-sm font-black text-white">{number}</span>
              <h2 className="mt-3 font-display text-lg font-bold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-7 grid gap-4 rounded-2xl border border-copper/25 bg-[#FFF7F0] p-6 sm:grid-cols-[1fr_auto] sm:items-center sm:p-8">
        <div>
          <div className="flex items-center gap-2 font-bold"><BadgeCheck size={20} className="text-copper" /> Confirma las condiciones de tu referencia</div>
          <p className="mt-2 text-sm leading-relaxed text-muted">Indícanos el producto o número de pedido. Te respondemos con las condiciones que aplican a ese caso antes de que envíes dinero o mercancía.</p>
        </div>
        <a href={helpUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green px-5 text-sm font-bold text-white hover:opacity-90"><MessageCircle size={18} /> Consultar por WhatsApp</a>
      </section>

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-hair bg-white p-4 text-xs leading-relaxed text-muted">
        <Store size={17} className="mt-0.5 shrink-0 text-copper" />
        <p>Estas condiciones resumen el proceso comercial y de atención de Wired Technology. La solución de cada caso depende de la referencia, el motivo, la evidencia y las normas aplicables.</p>
      </div>
    </div>
  );
}

function PolicyCard({ icon: Icon, title, children }: { icon: typeof Truck; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-hair bg-white p-6 shadow-sm">
      <Icon size={24} className="text-green" aria-hidden="true" />
      <h2 className="mt-4 font-display text-xl font-bold">{title}</h2>
      <div className="mt-3 text-sm leading-relaxed text-muted">{children}</div>
    </section>
  );
}
