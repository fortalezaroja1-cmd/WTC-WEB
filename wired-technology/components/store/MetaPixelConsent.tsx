"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  META_CONSENT_ACCEPTED_EVENT,
  META_CONSENT_KEY,
  livePixelOrigin,
  initializeMetaPixel,
  trackMetaEvent,
} from "@/lib/meta-events";
import { revokeWiredAttribution, acceptWiredAttribution } from "@/lib/wired-attribution";

import {Heat,HEAT_KEY} from "./Heat";
type Choice = "accepted" | "rejected" | null;

export function MetaPixelConsent() {
  const [heat,setHeat]=useState(false);
  const [ads,setAds]=useState(false);
  const [maps,setMaps]=useState(false);
  const seen=useRef("");
  const pathname = usePathname();
  const [choice, setChoice] = useState<Choice | undefined>(undefined);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(META_CONSENT_KEY);
      const h=localStorage.getItem(HEAT_KEY);
      setAds(saved==="accepted");setMaps(h==="accepted");setHeat(h==="accepted");
      setChoice(h&&(saved==="accepted"||saved==="rejected")?saved:null);
    } catch {
      setChoice(null);
    }

    const openPreferences = () => {

      setChoice(null);
    };
    window.addEventListener("wt-meta-preferences", openPreferences);
    return () => window.removeEventListener("wt-meta-preferences", openPreferences);
  }, []);

  useEffect(() => {
    // Las navegaciones del App Router no recargan el documento: hay que contar cada ruta.
    if(choice==="accepted"&&seen.current!==pathname&&trackMetaEvent("PageView"))seen.current=pathname;
    if(choice==="rejected")seen.current="";
  }, [pathname, choice]);

  const choose = (value: Exclude<Choice, null>, allowHeat:boolean) => {
    setAds(value==="accepted");setMaps(allowHeat);
    if (value === "rejected") revokeWiredAttribution();
    try {
      const revoke=localStorage.getItem(META_CONSENT_KEY)==="accepted"&&value==="rejected";
      localStorage.setItem(META_CONSENT_KEY, value);
      localStorage.setItem(HEAT_KEY,allowHeat?"accepted":"rejected");
      setHeat(allowHeat);
      if (revoke && livePixelOrigin()) window.fbq?.("consent","revoke");
      setChoice(value);
      if (value === "accepted") {
        if (initializeMetaPixel()) window.fbq?.("consent","grant");
        acceptWiredAttribution();
        window.dispatchEvent(new Event(META_CONSENT_ACCEPTED_EVENT));
      }
    } catch {
      // Si el navegador bloquea el almacenamiento, no cargamos el pixel.
      revokeWiredAttribution();
      setChoice("rejected");
    }
  };

  if (choice !== null) return <Heat active={heat}/>;

  return (
    <section
      role="dialog"
      aria-label="Preferencias de cookies"
      aria-describedby="wt-cookie-description"
      className="fixed bottom-0 inset-x-0 z-[100] bg-white border-t border-hair shadow-2xl px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="max-w-[900px] mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex-1">
          <p className="font-semibold text-sm text-ink">Preferencias de privacidad</p>
          <p id="wt-cookie-description" className="text-sm text-slate-dark mt-1">
            Tú eliges qué podemos medir. Rechazar no afecta tus compras.
            {" "}<a href="/privacidad" className="underline text-copper">Política de privacidad</a>.
          </p>
          <label className="mt-2 block text-sm"><input type="checkbox" checked={ads} onChange={e=>setAds(e.target.checked)}/> Meta Pixel · Visitas, carrito, pedidos y pagos para publicidad.</label>
          <label className="mt-1 block text-sm"><input type="checkbox" checked={maps} onChange={e=>setMaps(e.target.checked)}/> Mapas de calor de Wired · Clics y desplazamiento agrupados en el catálogo, sin grabaciones.</label>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:max-w-[340px]">
          <button type="button" onClick={() => choose("rejected",false)}
            className="min-h-12 rounded-lg border border-hair px-1 text-sm font-semibold text-ink">
            Rechazar
          </button>
          <button type="button" onClick={() => choose("accepted",true)}
            className="min-h-12 rounded-lg bg-copper px-1 text-sm font-semibold text-white">
            Aceptar todo
          </button>
          <button type="button" className="min-h-12 rounded-lg border border-hair px-2 text-sm font-semibold" onClick={()=>choose(ads?"accepted":"rejected",maps)}>Guardar selección</button>
        </div>
      </div>
    </section>
  );
}

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      className="underline underline-offset-2 hover:text-white"
      onClick={() => window.dispatchEvent(new Event("wt-meta-preferences"))}
    >
      Preferencias de cookies
    </button>
  );
}
