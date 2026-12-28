"use client";
import {trackMetaEvent, META_CONSENT_ACCEPTED_EVENT} from "@/lib/meta-events";
import { wiredAttributionQaEnabled, captureWiredAttribution, acceptWiredAttribution, handleWiredConsentStorage, purgeWiredAttribution } from "@/lib/wired-attribution";
import {PriceLines} from "./PriceLines";
import {activeRewards,rewardFor} from "@/lib/rewards";
import {OrderProgress} from "./OrderProgress";
import {Rewards,GiftChoices} from "./Rewards";
import {freight,shippingTowns,freeKit,includedRoll} from "@/lib/shipping-zones";
import {kitCover,kitFor,componentsFor} from "@/lib/combos";
import {KitLines} from "./KitLines";

import {AndesColors,RollProvider,useRollCart,RollLines} from "./RollCart";
import { galleryUrl } from "@/lib/gallery-url";
import { createContext, Suspense, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { isInventoryTracked, MIN_PRODUCTS, missingMinimum, orderSavings, formatCOP, getDiscountPricing, getPublicPrice, isImported, quoteOnly, rangePrice } from "@/lib/utils";
import { CartProductSearch } from "@/components/store/CartProductSearch";

export interface CartItem {
  unit?:string;
  parts?:ReturnType<typeof componentsFor>;
  productId: string;
  variantId: string | null;
  name: string;
  sku: string;
  price: number;
  qty: number;
  image: string | null;
  slug: string;
}

export interface CartRecommendation {
  unit?:string;
  id: string;
  categoryId: string;
  name: string;
  sku: string;
  slug: string;
  price: number;
  image: string | null;
  hasVariants: boolean;
  stock: number;
  featured: boolean;
  variants: Array<{ id: string; name: string; sku: string; price: number; stock: number; image: string | null }>;
}

interface CartCtx {
  gameProof:string;
  benefit: ReturnType<typeof rewardFor>;
  panel: ReactNode;
  giftChoices: ReactNode;
  items: CartItem[];
  hydrated:boolean;
  addItem: (item: CartItem, showDrawer?:boolean) => void;
  removeItem: (idx: number) => void;
  changeVariant:(idx:number,next:CartItem)=>void;
  updateQty: (idx: number, delta: number) => void;
  clearCart: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  recommendations: CartRecommendation[];
  whatsapp: string;
}

const Ctx = createContext<CartCtx | null>(null);
export function useCart() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useCart fuera de CartProvider");
  return value;
}

export function OutsideCheckout({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  return <>{usePathname() === "/checkout" ? fallback : children}</>;
}

// Query-only App Router navigation also refreshes this isolated local adapter.
// The Suspense boundary isolates the useSearchParams hook from the existing layout.
function WiredAttributionCapture() {
  const pathname = usePathname();
  const params = useSearchParams();
  useEffect(() => {
    if (wiredAttributionQaEnabled()) captureWiredAttribution();
  }, [pathname, params]);
  useEffect(() => {
    if (!wiredAttributionQaEnabled()) return;
    window.addEventListener(META_CONSENT_ACCEPTED_EVENT, acceptWiredAttribution);
    window.addEventListener("storage", handleWiredConsentStorage);
    window.addEventListener("focus", purgeWiredAttribution);
    const timer = window.setInterval(purgeWiredAttribution, 30000);
    return () => {
      window.removeEventListener(META_CONSENT_ACCEPTED_EVENT, acceptWiredAttribution);
      window.removeEventListener("storage", handleWiredConsentStorage);
      window.removeEventListener("focus", purgeWiredAttribution);
      window.clearInterval(timer);
    };
  }, []);
  return null;
}

export function CartProvider({
  children,
  recommendations,
  quotes=[],
  whatsapp,
}: {
  children: ReactNode;
  whatsapp: string;
  recommendations: CartRecommendation[];
  quotes?: CartRecommendation[];
}) {
  const [rawItems, setItems] = useState<CartItem[]>([]);
  const items=useMemo(()=>rawItems.map(item=>{
    const product=recommendations.find(p=>p.id===item.productId);
    return {...item,unit:product?.unit??item.unit, ...(kitFor(item.sku)?{image:kitCover(item.sku,item.slug),parts:componentsFor(item.sku,item.qty)}:{})};
  }),[rawItems,recommendations]);
  const [open, setOpen] = useState(false);

  const [hydrated, setHydrated] = useState(false);
  const checkout = usePathname() === "/checkout";
  useEffect(() => {
    if (checkout) {
      setOpen(false);

    }
  }, [checkout]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("wt_cart") || "[]");
      if (Array.isArray(saved)) {
        setItems(saved.filter((item): item is CartItem =>
          item && typeof item.productId === "string" &&
          typeof item.name === "string" &&
          typeof item.qty === "number" && item.qty > 0 &&
          Number.isFinite(item.price) && item.price >= 0
        ).map((item:CartItem)=>{
          const fresh=recommendations.find(p=>p.id===item.productId);
          if(!fresh||item.parts)return item;
          const v=fresh.variants.find(v=>v.id===item.variantId);
          if(item.variantId&&!v)return item;
          return {...item,sku:v?.sku??fresh.sku,price:v?.price??fresh.price,name:v?fresh.name+" · "+v.name:fresh.name};
        }));
      }
      if (!wiredAttributionQaEnabled()) {
        const params = new URLSearchParams(window.location.search);
        const source = params.get("origen") || params.get("utm_source");
        if (source) localStorage.setItem("wt_order_origin", source.slice(0, 80));
        else if (!localStorage.getItem("wt_order_origin")) localStorage.setItem("wt_order_origin", "Web");
      }
    } catch {
      // Si el almacenamiento está bloqueado, el carrito sigue funcionando en esta sesión.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem("wt_cart", JSON.stringify(items)); } catch {}
  }, [hydrated, items]);



  const addItem = (item: CartItem, showDrawer=true) => {
    if (!Number.isFinite(item.qty) || item.qty < 1) return;
    setItems(previous => {
      const index = previous.findIndex(existing =>
        existing.productId === item.productId && existing.variantId === item.variantId
      );
      if (index < 0) return [...previous, item];
      return previous.map((existing, i) =>
        i === index ? { ...existing, qty: existing.qty + item.qty } : existing
      );
    });
    trackMetaEvent("AddToCart",{content_ids:[item.sku],content_type:"product",num_items:item.qty,value:getPublicPrice(item.price,item.sku)*item.qty,currency:"COP"});
    setOpen(showDrawer);
  };
  const removeItem = (idx: number) => setItems(previous => previous.filter((_, i) => i !== idx));
  const changeVariant=(idx:number,next:CartItem)=>setItems(previous=>{
    if(previous[idx]?.productId!==next.productId)return previous;
    const other=previous.findIndex(i=>i.variantId===next.variantId);
    if(other===idx)return previous;
    if(other<0)return previous.map((row,n)=>n===idx?next:row);
    return previous.map((row,n)=>n===other?{...row,qty:row.qty+next.qty}:row).filter((_,n)=>n!==idx);
  });
  const updateQty = (idx: number, delta: number) => {
    setItems(previous => previous.map((item, i) => i === idx
      ? { ...item, qty: delta<0?Math.max(1,item.qty+delta):Math.min(item.sku.startsWith("WT-ANDES-7H-12-")?(recommendations.find(p=>p.id===item.productId)?.variants.find(v=>v.id===item.variantId)?.stock??item.qty):Infinity,Math.max(1,item.qty+delta)) }
      : item
    ));
  };
  const [gameProof,setProof]=useState("");
  const [choice,select]=useState("");
  const [available,setAvailable]=useState<string[]>(["duplex","enc","multi"]);
  const amount=items.reduce((s,i)=>s+getPublicPrice(i.price,i.sku)*i.qty,0);
  const lines=items.map(i=>({price:getPublicPrice(i.price,i.sku),name:i.name}));
  const enabled=hydrated&&amount>0&&activeRewards();
  useEffect(()=>{
    if(!enabled)return;
    let alive=true;
    fetch("/api/rewards",{cache:"no-store"}).then(r=>r.json()).then(a=>{if(alive&&Array.isArray(a))setAvailable(a)}).catch(()=>{});
    return ()=>{alive=false};
  },[enabled,open]);
  const authorized=gameProof&&Number(gameProof.split(".")[2])===rewardFor(amount,lines,"bonus").rate;
  const benefit=rewardFor(amount,lines,enabled?choice.split("+").filter(k=>k==="bonus"?authorized:available.includes(k)).join("+"):"");
  useEffect(()=>{if(choice!==benefit.id)select(benefit.id)},[choice,benefit.id]);
  const included=items.some(p=>freeKit(p.sku))||items.every(p=>includedRoll(p.sku));
  const giftChoices=enabled?<GiftChoices amount={amount} available={available} selected={benefit.gift?.id}
    choose={id=>select([id,benefit.discount?"bonus":""].filter(Boolean).join("+"))}/>:null;
  const panel=enabled?<Rewards shippingIncluded={included} award={setProof} amount={amount} lines={lines} available={available} choice={benefit.id} choose={select}/>:hydrated&&amount>0?<OrderProgress amount={amount} net={amount} included={included} showGifts={false}/>:null;
  const clearCart = () => {setProof("");select("");setItems([])};



  return (
    <RollProvider quotes={quotes} show={()=>setOpen(true)} phone={whatsapp}><Ctx.Provider value={{ gameProof,benefit,panel,giftChoices,hydrated, items, addItem, removeItem, changeVariant, updateQty, clearCart, open, setOpen, recommendations, whatsapp }}>
      {process.env.NEXT_PUBLIC_WIRED_ATTRIBUTION_QA === "isolated-local" && <Suspense fallback={null}><WiredAttributionCapture /></Suspense>}
      {children}

      {!checkout && open && <CartDrawer />}
    </Ctx.Provider></RollProvider>
  );
}

function CartDrawer() {
  const {count:rollCount,nineCount}=useRollCart();
  const { benefit,panel,items, addItem, removeItem, updateQty, setOpen, recommendations } = useCart();
  const [destination,setDestination]=useState("");
  useEffect(()=>{try{setDestination(sessionStorage.getItem("wt_freight_city")||"")}catch{}},[items]);
  const deliveryRate=freight({pickup:false,office:false,city:destination},items.map(p=>({...p,total:getPublicPrice(p.price,p.sku)*p.qty})),benefit.net);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const savings = orderSavings(items)+benefit.discount;
  const subtotal = benefit.net;

  const drawerRecommendations = useMemo(
    () => selectRecommendations(items, recommendations, items.at(-1)?.productId ?? null, 3),
    [items, recommendations]
  );

  return (
    <div className="fixed inset-0 z-[80] bg-black/60 flex items-end sm:items-stretch sm:justify-end" onClick={() => setOpen(false)}>
      <section role="dialog" aria-modal="true" aria-labelledby="cart-title"
        className="bg-white w-full h-[92dvh] sm:h-full sm:max-w-[460px] rounded-t-2xl sm:rounded-none flex flex-col overflow-hidden"
        onClick={event => event.stopPropagation()}>
        <header className="flex items-center justify-between px-4 py-4 border-b border-hair">
          <div>
            <h2 id="cart-title" className="font-display font-bold text-xl">Tu carrito</h2>
            <p className="text-sm text-muted">Revisa tus productos antes de continuar.</p>
          </div>
          <button type="button" className="min-w-12 min-h-12 rounded-lg flex items-center justify-center" aria-label="Cerrar mi pedido" onClick={() => setOpen(false)}><X size={23}/></button>
        </header>
        <div className="flex-1 overflow-y-auto px-4 py-2">
          <RollLines nine close={()=>setOpen(false)}/>
          {panel}

          {!items.length && <RollLines close={()=>setOpen(false)}/>}
          {items.length === 0 && !rollCount && <div className="text-center py-16">
            <ShoppingCart size={44} className="mx-auto mb-4 text-copper" />
            <p className="font-semibold text-base">Todavía no has agregado productos.</p>
            <button type="button" onClick={() => setOpen(false)} className="mt-4 text-copper underline font-semibold min-h-12">Explorar productos</button>
          </div>}
          {items.map((item, index) => (
            <div key={item.productId + ":" + (item.variantId ?? "")} className="flex flex-wrap gap-x-3 py-4 border-b border-hair">
              <div className="w-16 h-16 bg-paper rounded-lg shrink-0 overflow-hidden flex items-center justify-center">
                {item.image ? <img src={galleryUrl(item.image)} alt="" className="w-full h-full object-contain" /> : <ShoppingCart size={20} className="text-copper" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-base leading-snug">{item.name}</p><AndesColors item={item} index={index}/>
                <p className="text-xs text-muted mt-1">Referencia: {item.sku}</p>

                {getDiscountPricing(item.price,item.sku).savings>0 && <div className="text-xs"><del className="text-muted">{formatCOP(getDiscountPricing(item.price,item.sku).original*item.qty)}</del> <span className="font-semibold text-green">Te ahorras {formatCOP(getDiscountPricing(item.price,item.sku).savings*item.qty)}</span></div>}
                <p className="text-sm font-bold text-copper">{formatCOP(getPublicPrice(item.price,item.sku) * item.qty)}</p>
                <div className="flex gap-2 items-center mt-2">
                  <button type="button" aria-label={"Quitar una unidad de " + item.name} onClick={() => updateQty(index, -1)} className="h-11 w-11 border border-hair rounded-lg flex items-center justify-center"><Minus size={18}/></button>
                  <span className="font-bold min-w-7 text-center text-base">{item.qty}</span>
                  <button type="button" aria-label={"Agregar una unidad de " + item.name} onClick={() => updateQty(index, 1)} className="h-11 w-11 border border-hair rounded-lg flex items-center justify-center"><Plus size={18}/></button>
                  <button type="button" aria-label={"Eliminar " + item.name} onClick={() => removeItem(index)} className="h-11 w-11 ml-auto rounded-lg text-alert flex items-center justify-center"><Trash2 size={18}/></button>
                </div>
              </div>
              {item.parts&&<div className="w-full"><KitLines products={recommendations} sku={item.sku} qty={item.qty} parts={item.parts}/></div>}
            </div>
          ))}

          {!!items.length&&rollCount>nineCount&&<details className="my-3 rounded-xl border border-hair p-3">
            <summary className="cursor-pointer text-sm font-bold">Por cotizar ({rollCount-nineCount}) · Fuera del pago</summary>
            <RollLines close={()=>setOpen(false)}/>
          </details>}
          {items.length>0&&<section className="my-3 rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-sm">
            <label htmlFor="cart-city" className="font-bold">Calcula tu envío urbano</label>
            <input id="cart-city" placeholder="Escribe tu municipio" autoComplete="shipping address-level2" list="cart-towns" className="my-2 min-h-11 w-full rounded-lg border bg-white px-3 text-base" value={destination} onChange={e=>{
              setDestination(e.target.value);
              try{sessionStorage.setItem("wt_freight_city",e.target.value)}catch{}
            }}/>
            <datalist id="cart-towns">{shippingTowns.map(city=><option key={city} value={city}/>)}</datalist>
            <div aria-live="polite" className="flex flex-wrap justify-between gap-2"><span>{deliveryRate.label}</span><strong>{deliveryRate.estimate?formatCOP(deliveryRate.estimate):deliveryRate.quoted?"Gratis":""}</strong></div>
            {deliveryRate.estimate>0&&<p className="mt-1 text-xs">Tarifa urbana según destino y unidades. El recaudo se calcula aparte.</p>}
          </section>}
          {items.length > 0 && drawerRecommendations.length > 0 && <section className="py-4 space-y-2"><h3 className="text-sm font-bold">{subtotal<MIN_PRODUCTS?"Completa tu pedido":"También te puede servir"}</h3>{drawerRecommendations.map(({p,alternative}) => <RecommendationCard compact key={p.id} product={p} alternative={alternative}/>)}</section>}
          <div className="border-b border-hair py-3">
            <button type="button" aria-expanded={showProductSearch} onClick={() => setShowProductSearch(value => !value)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-copper bg-[#ecfaff] px-3 text-sm font-bold text-copper">
              <Plus size={19} aria-hidden="true" /> {showProductSearch ? "Ocultar búsqueda" : "Agregar más productos al pedido"}
            </button>
            {showProductSearch && <div className="mt-3"><CartProductSearch items={items} recommendations={recommendations} addItem={addItem} onNavigate={() => setOpen(false)} /></div>}
          </div>
        </div>
        <footer className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-hair bg-white">
          {items.length > 0 && <>

            <PriceLines net={subtotal} catalog={savings-benefit.discount} discount={benefit.discount} target={benefit.target} rate={benefit.rate} gift={benefit.gift?.name}/>

            <p className="text-sm text-muted mb-3">{deliveryRate.estimate>0?(deliveryRate.quoted?"Con envío ":"Con envío estimado ")+formatCOP(subtotal+deliveryRate.estimate):deliveryRate.quoted?"Envío gratis":"Envío según destino"} · IVA incluido</p>
            {subtotal<MIN_PRODUCTS ? <div className="rounded-xl bg-cyan-50 p-3" role="status"><p className="text-sm font-semibold text-graphite">{missingMinimum(subtotal)}</p><progress aria-label="Avance al mínimo del pedido" className="mt-2 w-full accent-copper" max={MIN_PRODUCTS} value={subtotal}/><Link href="/productos" onClick={()=>setOpen(false)} className="mt-2 flex min-h-11 items-center justify-center rounded-lg bg-graphite font-bold text-neon">Completar mi pedido →</Link></div> : <Link href="/checkout" onClick={() => setOpen(false)}
              className="w-full min-h-14 rounded-xl bg-copper text-white flex items-center justify-center text-base font-bold text-center px-4">
              Continuar al pago →
            </Link>}

          </>}
          <button type="button" className="w-full min-h-12 mt-2 rounded-lg border border-hair font-semibold" onClick={() => setOpen(false)}>Seguir comprando</button>
        </footer>
      </section>
    </div>
  );
}

function RecommendationCard({ product, compact = false, alternative=false }: { product: CartRecommendation; compact?: boolean; alternative?: boolean }) {
  const { addItem, setOpen } = useCart();
  const offer = getDiscountPricing(product.price,product.sku);
  const addRecommendation = () => {
    addItem({
      productId: product.id,
      variantId: null,
      name: product.name,
      sku: product.sku,
      price: product.price,
      qty: 1,
      image: product.image,
      slug: product.slug,
    });
  };

  return (
    <article className={`flex items-center gap-3 rounded-xl border border-hair bg-paper/50 ${compact ? "p-2" : "p-3"}`}>
      <div className={`${compact ? "h-12 w-12" : "h-16 w-16"} shrink-0 rounded-lg bg-white overflow-hidden flex items-center justify-center`}>
        {product.image ? <img src={galleryUrl(product.image)} alt="" className="h-full w-full object-contain" /> : <ShoppingCart size={20} className="text-copper" />}
      </div>
      <div className="min-w-0 flex-1">
        {alternative&&<span className="text-xs font-bold text-copper">Compara otra opción</span>}
        <p className={`${compact ? "text-xs" : "text-sm"} font-semibold leading-snug line-clamp-2`}>{product.name}</p>
        {offer.savings>0 && <p className="text-xs"><del>{formatCOP(offer.original)}</del> <span className="text-green">Te ahorras {formatCOP(offer.savings)}</span></p>}
        <p className="text-xs font-bold text-copper">{product.hasVariants ? "Desde " : ""}{formatCOP(offer.current)} {offer.savings>0 && <span className="text-green">(-{offer.discountPercent}%)</span>}</p>
      </div>
      {alternative || product.hasVariants || quoteOnly(product.sku) ? (
        <Link href={`/productos/${product.slug}`} onClick={() => setOpen(false)} className="min-h-11 px-3 rounded-lg border border-copper text-copper text-xs font-bold flex items-center justify-center text-center">
          {alternative?"Comparar":"Elegir opción"}
        </Link>
      ) : (
        <button type="button" onClick={addRecommendation} className="min-h-11 px-3 rounded-lg bg-copper text-white text-xs font-bold">
          Agregar
        </button>
      )}
    </article>
  );
}

function selectRecommendations(
  items: CartItem[],
  catalog: CartRecommendation[],
  focusProductId: string | null,
  limit: number,
) {
  const cartProductIds = new Set(items.map(item => item.productId));
  const priceByProduct = new Map(catalog.map(product => [product.id, product.price]));
  const focusItem = focusProductId
    ? items.find(item => item.productId === focusProductId)
    : items.at(-1);
  const referencePrice = focusItem?.price
    ?? (focusProductId ? priceByProduct.get(focusProductId) : undefined)
    ?? Math.max(0, ...items.map(item => item.price));

  // Una venta cruzada debe sentirse como un adicional, no como una segunda compra grande.
  // Para pedidos de alto valor usamos hasta 25 % del producto de referencia, con un techo
  // de $50.000. Para compras pequeñas conservamos un piso de $15.000 para no dejar el
  // bloque vacío y seguir ofreciendo accesorios útiles.
  const addOnBudget = Math.max(15_000, Math.min(50_000, referencePrice * 0.25));

  const focus=catalog.find(p=>p.id===focusProductId);
  const clean=(name:string)=>name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const rules:[RegExp,RegExp][]=[
    [/cable|alambre|duplex|encauchet|toma|interruptor|breaker|electri/,/cinta aislante|capuchon|amarras|probador de energia/],
    [/pintura|brocha|rodillo|esmalte|aerosol|pintar/,/lija|brocha|rodillo|enmascarar|bandeja/],
    [/sifon|llave de|grifo|lavaplat|ducha|tuberia|acople|manguera/,/teflon|silicona|acople/],
    [/taladro|pulidora|martillo|bisturi|pinza|alicate|herramienta|corte/,/gafa|guante|flexometro|metro de|caja para herramientas/],
    [/bota|casco|gafas|guante/,/gafa|guante|protector auditivo|tapaboca/],
    [/bombillo|panel led|plafon|lampara/,/cinta aislante|interruptor|probador de energia/]
  ];
  const match=rules.find(([test])=>test.test(clean(focusItem?.name||"")))?.[1];
  const gap=MIN_PRODUCTS-items.reduce((s,p)=>s+getPublicPrice(p.price,p.sku)*p.qty,0);
  const ranked=catalog.filter(p=>!cartProductIds.has(p.id)&&!quoteOnly(p.sku)&&p.price>0&&(p.stock>0||!isInventoryTracked(p.sku)))
    .map(p=>{
      const price=getPublicPrice(p.price,p.sku);
      const related=match?.test(clean(p.name));
      const same=focus?.categoryId===p.categoryId;
      const score=(related?20:same?7:0)+(gap>0&&price>=gap?6:0)+(p.hasVariants?0:2)+(p.featured?1:0);
      return {p,score,price,related,same};
    });
  const picks=ranked.filter(r=>r.price<=addOnBudget&&(r.related||r.same||gap>0))
    .sort((a,b)=>b.score-a.score||a.price-b.price).slice(0,limit-1);
  const upgrade=ranked.filter(r=>r.same&&r.price>getPublicPrice(referencePrice,focus?.sku)&&r.price<=getPublicPrice(referencePrice,focus?.sku)*1.5&&clean(r.p.name).split(" ")[0]===clean(focus?.name||"").split(" ")[0])
    .sort((a,b)=>a.price-b.price)[0];
  if(upgrade&&!picks.includes(upgrade))picks.push(upgrade);
  return picks.map(r=>({p:r.p,alternative:r===upgrade}));
}
