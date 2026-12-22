"use client";
import {kitCount} from "@/lib/combos";

import {useRollCart} from "./RollCart";

import { FREE_FROM } from "@/lib/shipping-zones";
import {formatCOP} from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Menu, MessageCircle, Search, ShieldCheck, ShoppingCart, X } from "lucide-react";
import { useCart } from "./CartProvider";

interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  subcategories: { id: string; name: string; slug: string }[];
}

export function StoreHeader({ categories, tagline, whatsapp }: { categories: Category[]; storeName: string; tagline: string; whatsapp: string }) {
  const router = useRouter();
  const { items, setOpen } = useCart();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const {count:rollCount}=useRollCart();const count=rollCount+items.reduce((sum, item) => sum + kitCount(item.sku,item.qty), 0);
  const whatsappUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola Wired Technology, necesito cotizar una referencia.")}`;

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim()) router.push(`/productos?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <>
      <div className="bg-neon px-4 py-2 text-center text-[11px] font-semibold text-graphite sm:text-xs">
        ¡ENVÍO GRATIS! · En compras desde {formatCOP(FREE_FROM)}
      </div>
      <header className="sticky top-0 z-40 border-b border-cyan-300/30 bg-graphite shadow-sm">
        <div className="mx-auto flex h-[70px] max-w-[1320px] items-center gap-3 px-4 sm:gap-4 sm:px-5">
          <button onClick={() => setMenuOpen(true)} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-white lg:hidden" aria-label="Abrir menú"><Menu size={22} /></button>
          <Link href="/" className="shrink-0 min-w-0"><div className="whitespace-nowrap font-display text-[14px] font-bold tracking-tight text-white min-[380px]:text-base sm:text-lg">WIRED<span className="text-neon">·</span>TECHNOLOGY</div><div className="hidden text-[10px] uppercase tracking-[.12em] text-slate-300 sm:block">{tagline}</div></Link>

          <nav className="ml-3 hidden items-center gap-1 rounded-full bg-graphite-2 p-1 lg:flex" aria-label="Navegación principal">
            <button type="button" aria-expanded={catalogOpen} aria-controls="wired-catalog-menu" onClick={() => setCatalogOpen(!catalogOpen)} onMouseEnter={() => setCatalogOpen(true)} className="min-h-11 rounded-full px-4 text-sm font-bold text-white hover:bg-black hover:text-neon">Productos</button>
            <Link href="/#guias" className="rounded-full px-3 py-3 text-sm font-semibold text-white hover:bg-black hover:text-neon">Cómo comprar</Link>
            <Link href="/#opiniones" className="rounded-full px-3 py-3 text-sm font-semibold text-white hover:bg-black hover:text-neon">Opiniones</Link>
            <Link href="/#preguntas" className="rounded-full px-3 py-3 text-sm font-semibold text-white hover:bg-black hover:text-neon">Preguntas</Link>
          </nav>

          <form onSubmit={handleSearch} className="relative ml-auto hidden max-w-[230px] flex-1 sm:block"><Search size={17} className="absolute left-3 top-[11px] text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar productos…" className="w-full rounded-full border border-hair bg-white py-2.5 pl-9 pr-4 text-sm text-ink placeholder:text-muted focus:border-copper focus:outline-none" /></form>

          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="hidden min-h-11 items-center gap-2 rounded-full border border-hair px-3 py-2 text-xs font-semibold text-white hover:border-copper xl:flex"><MessageCircle size={16} /> Cotizar</a>
            <button onClick={() => setOpen(true)} className="relative flex min-h-11 items-center gap-2 rounded-full bg-neon px-4 py-2 text-graphite transition-colors hover:bg-cyan-100" aria-label={`Abrir mi pedido, ${count} productos`}><ShoppingCart size={20} /><span className="hidden text-sm font-semibold min-[390px]:inline">Pedido</span>{count > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-graphite">{count}</span>}</button>
          </div>
        </div>

        <form onSubmit={handleSearch} role="search" className="px-4 pb-3 sm:hidden"><label htmlFor="mobile-product-search" className="sr-only">Buscar productos por nombre o referencia</label><div className="flex gap-2"><div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-hair bg-white px-4 focus-within:border-copper"><Search size={20} className="shrink-0 text-graphite" /><input id="mobile-product-search" value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="¿Qué producto necesitas?" className="h-12 w-full min-w-0 text-base text-ink outline-none placeholder:text-muted" /></div><button type="submit" className="min-h-12 rounded-full bg-neon px-4 font-semibold text-graphite">Buscar</button></div></form>
        {catalogOpen && <div id="wired-catalog-menu" onMouseLeave={() => setCatalogOpen(false)} onKeyDown={(event) => { if (event.key === "Escape") setCatalogOpen(false); }} className="absolute inset-x-0 top-full hidden border-t border-hair bg-[#f7f6f4] shadow-xl lg:block">
          <div className="mx-auto grid max-w-[1320px] grid-cols-[1fr_2fr_1fr] gap-7 px-8 py-7">
            <div><p className="text-xs font-bold uppercase tracking-wide text-copper">Elige tu línea</p><h2 className="mt-2 text-xl font-bold">Todo para tu proyecto</h2><Link href="/productos" onClick={() => setCatalogOpen(false)} className="mt-4 inline-flex rounded-full border border-graphite px-4 py-2 text-sm font-bold">Ver catálogo completo →</Link></div>
            <div className="grid grid-cols-3 gap-3">{categories.slice(0, 3).map((category) => <Link key={category.id} href={`/categorias/${category.slug}`} onClick={() => setCatalogOpen(false)} className="min-h-28 rounded-2xl border border-hair bg-white p-4 hover:border-copper"><strong className="block text-sm">{category.name}</strong><span className="mt-2 block text-xs leading-relaxed text-slate-dark">{category.subcategories.slice(0, 2).map((subcategory) => subcategory.name).join(" · ") || "Ver referencias"}</span></Link>)}</div>
            <div className="rounded-2xl bg-[#ddf9ff] p-4"><p className="text-xs font-bold uppercase text-copper">Compra asistida</p><p className="mt-2 font-bold">¿No sabes cuál elegir?</p><a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-full bg-copper px-4 py-2 text-sm font-bold text-white">Preguntar a un asesor</a></div>
          </div>
        </div>}
      </header>

      {menuOpen && <div className="fixed inset-0 z-50 flex bg-black/50" onClick={() => setMenuOpen(false)}><div className="h-full w-[340px] max-w-[90vw] overflow-y-auto bg-white" onClick={(event) => event.stopPropagation()}><div className="flex items-center justify-between border-b border-hair p-4"><span className="font-display font-bold">Comprar</span><button onClick={() => setMenuOpen(false)} aria-label="Cerrar menú"><X size={20} /></button></div><div className="px-4 pb-3 pt-5"><p className="text-lg font-bold">¿Qué necesitas?</p><p className="mt-1 text-sm text-muted">Busca por referencia o entra por categoría.</p></div><Link href="/productos" onClick={() => setMenuOpen(false)} className="flex min-h-14 items-center justify-between border-b border-hair px-4 py-3.5 font-bold text-copper">Ver todos los productos <ChevronRight size={18} /></Link>{categories.map((category) => <Link key={category.id} href={`/categorias/${category.slug}`} onClick={() => setMenuOpen(false)} className="flex min-h-14 items-center justify-between border-b border-hair px-4 py-3.5 transition-colors hover:bg-paper"><span className="text-sm font-semibold">{category.name}</span><ChevronRight size={16} className="text-muted" /></Link>)}<a href={whatsappUrl} target="_blank" rel="noreferrer" className="mx-4 mt-6 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green px-4 font-bold text-white"><MessageCircle size={18} /> Cotizar por WhatsApp</a><Link href="/admin/login" onClick={() => setMenuOpen(false)} className="mt-4 flex items-center gap-2 px-4 py-5 text-xs text-muted underline"><ShieldCheck size={14} /> Acceso administrativo</Link></div></div>}
    </>
  );
}
