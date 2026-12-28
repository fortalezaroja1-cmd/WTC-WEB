import {enabled as mercadoPago} from "@/lib/mp-checkout";
import {verify as verifyArcade} from "@/lib/arcade-server";
import {campaign,activeRewards,rewardFor} from "@/lib/rewards";
import {freight} from "@/lib/shipping-zones";
import {componentsFor} from "@/lib/combos";
import { checkoutTerms, onlineAllowed } from "@/lib/checkout-terms";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { syncLeadStageByPhone } from "@/lib/sales-agent";
import { enqueueCreatedOrder } from "@/lib/wired-web-crm-bridge/checkout";
import { getDiscountPricing, MIN_PRODUCTS, missingMinimum, getPublicPrice, isInventoryTracked, usesSharedProductInventory, IVA_RATE, isImported, quoteOnly, rangePrice } from "@/lib/utils";

type OrderMeta = {
  requestId: string;
  deliveryPending?:boolean; deliveryCity?:string; catalogSavings?:number; rewardRate?:number; rewardTarget?:string; giftName?:string;
  origin: string;
  assignedSellerId: string | null;
  assignedSellerName: string | null;
  internalNote: string;
  stockValidated: boolean;
  inventoryApplied: boolean;
  shippingQuoted: boolean;
  destinationKey?:string;
  shippingEstimate?:number; gameId?:string; rewardKey?:string; rewardId?:string; rewardLabel?:string; rewardDiscount?:number;
  fulfillment: "DELIVERY" | "PICKUP";
  paymentChoice: "IION" | "WHATSAPP" | "PAY_LATER";
  invoiceRequested: boolean;
  invoiceName: string | null;
  invoiceDocument: string | null;
  invoiceEmail: string | null;
  payerEmail?: string | null;
  payerDocumentType: "CC" | "CE" | "NIT" | "PP";
  payerDocumentNumber: string;
  vatRate: number;
  office: boolean;
  fee: number;
  deposit: number;
};

function buildNotes(meta: OrderMeta, visibleNotes: string) {
  return `[WT_META]${JSON.stringify(meta)}[/WT_META]${visibleNotes ? `\n${visibleNotes}` : ""}`;
}

function cleanOrigin(value: unknown) {
  const origin = String(value || "Web").trim().slice(0, 80);
  return origin || "Web";
}

function colombianMobile(value: unknown) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.replace(/^57(?=3\d{9}$)/, "");
}

async function nextOrderNumber(tx: any) {
  // Serializa únicamente la generación del consecutivo para evitar pedidos duplicados por carrera.
  await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(57392026)");
  const existing = await tx.order.findMany({
    select: { number: true },
    where: { number: { startsWith: "WT-" } },
  });

  let max = 0;
  for (const row of existing) {
    const match = /^WT-(\d{6})$/.exec(row.number);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `WT-${String(max + 1).padStart(6, "0")}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { customer, items } = body;
    const requestId = String(body.requestId || "").trim().slice(0, 100);
    const origin = cleanOrigin(body.origin);
    const fulfillment = body.fulfillment === "PICKUP" ? "PICKUP" : "DELIVERY";
    const invoiceRequested = customer?.needsInvoice === true;
    const invoiceName = String(customer?.invoiceName || "").trim().slice(0, 180);
    const invoiceDocument = String(customer?.invoiceDocument || "").trim().slice(0, 50);
    const invoiceEmail = String(customer?.invoiceEmail || "").trim().toLowerCase().slice(0, 180);
    const customerEmail = String(customer?.email || "").trim().toLowerCase().slice(0, 180);
    const customerPhone = colombianMobile(customer?.phone);
    const payerDocumentType = ["CC", "CE", "NIT", "PP"].includes(customer?.documentType)
      ? customer.documentType as OrderMeta["payerDocumentType"]
      : "CC";
    const payerDocumentNumber = String(customer?.documentNumber || "").replace(/\D/g, "").slice(0, 15);
    const paymentChoice = ["IION", "WHATSAPP", "PAY_LATER"].includes(body.paymentChoice)
      ? body.paymentChoice as OrderMeta["paymentChoice"]
      : "WHATSAPP";

    const quick = body.quickCheckout === true;
    const office = quick && body.office === true;
    const defer=quick&&body.deferAddress===true&&!office&&fulfillment==="DELIVERY"&&paymentChoice==="IION"&&!body.rural;
    const other = quick && customer?.other === true;
    const recipient = String(customer?.recipient || "").trim().slice(0,100);
    const mobile = colombianMobile(customer?.mobile);
    if (quick && !/^[A-Za-z0-9-]{20,100}$/.test(requestId)) return NextResponse.json({ error: "Actualiza la página e intenta de nuevo." }, {status:400});
    if (office && (fulfillment !== "DELIVERY" || paymentChoice !== "PAY_LATER")) return NextResponse.json({error:"Selecciona contraentrega para reclamar en oficina."},{status:400});
    if (other && (recipient.length < 2 || !/^3\d{9}$/.test(mobile))) return NextResponse.json({error:"Revisa los datos de quien recibe."},{status:400});
    const city = String(customer?.city || "").trim();
    if (
      typeof customer?.name !== "string" || customer.name.trim().length < 2 || ((!quick || fulfillment === "DELIVERY") && city.length < 2) || !Array.isArray(items) || !items.length ||
      (!defer && !office && fulfillment === "DELIVERY" && (String(customer.address || "").trim().length < 4 || String(customer.barrio || "").trim().length < 2))
    ) {
      return NextResponse.json({ error: "Datos incompletos" }, { status: 400 });
    }
    if (!/^3\d{9}$/.test(customerPhone)) {
      return NextResponse.json({ error: "Revisa tu número de WhatsApp." }, { status: 400 });
    }
    if (((!quick || customerEmail) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) ||
        ((!quick || payerDocumentNumber) && payerDocumentNumber.length < 5)) {
      return NextResponse.json({ error: "Revisa el correo y el documento." }, { status: 400 });
    }
    if (invoiceRequested && (
      invoiceName.length < 2 || invoiceDocument.replace(/\D/g, "").length < 5 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invoiceEmail)
    )) {
      return NextResponse.json({ error: "Completa correctamente los datos para la factura electrónica" }, { status: 400 });
    }
    if (items.length > 100) return NextResponse.json({ error: "El pedido supera el máximo de referencias" }, { status: 400 });

    const productIds = [...new Set(items.map((item: any) => String(item.productId || "")).filter(Boolean))];
    if (productIds.length !== new Set(items.map((item: any) => String(item.productId || ""))).size) {
      return NextResponse.json({ error: "Hay productos sin identificar" }, { status: 400 });
    }

    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, status: "PUBLISHED" },
      select: {
        id: true,
        name: true,
        sku: true, unit:true,
        price: true,
        stock: true,
        variants: {
          where: { active: true },
          select: { id: true, name: true, sku: true, price: true, stock: true },
        },
      },
    });
    const productById = new Map(products.map(product => [product.id, product]));
    const reserved=new Map<string,number>();
    const validatedItems = items.map((item: any) => {
      const product = productById.get(String(item.productId || ""));
      const qty = Number(item.qty);
      if (!product || !Number.isInteger(qty) || qty < 1 || qty > 999) throw new Error("INVALID_ITEM");
      if (quoteOnly(product.sku)) throw new Error("QUOTE_ONLY");
      const variantId = item.variantId ? String(item.variantId) : null;
      const variant = variantId ? product.variants.find(candidate => candidate.id === variantId) : null;
      if (variantId && !variant) throw new Error("INVALID_VARIANT");
      if (!variantId && product.variants.length) throw new Error("VARIANT_REQUIRED");
      const stock = variant && !usesSharedProductInventory(variant.sku) ? variant.stock : product.stock;
      const sku = variant?.sku || product.sku;
      const inventoryTracked = isInventoryTracked(sku);
      if(inventoryTracked){
        const key=variant&&!usesSharedProductInventory(variant.sku)?"v:"+variant.id:"p:"+product.id;
        const count=(reserved.get(key)||0)+qty;
        if(stock<count)throw new Error("INSUFFICIENT_STOCK");
        reserved.set(key,count);
      }
      const netPrice = Number(variant ? variant.price : product.price);
      if (!Number.isFinite(netPrice) || netPrice <= 0) throw new Error("INVALID_PRICE");
      const price = getPublicPrice(netPrice,product.sku);
      return {
        name: variant ? `${product.name} · ${variant.name}` : product.name,
        sku,
        inventoryTracked,unit:product.unit,
        qty,
        price,
        catalogSaving:getDiscountPricing(netPrice,product.sku).savings*qty,
        total: price * qty,
        productId: product.id,
        variantId: variant?.id || null,
      };
    });
    const catalogSavings=validatedItems.reduce((sum,i)=>sum+i.catalogSaving,0);
    const gross = validatedItems.reduce((sum, item) => sum + item.total, 0);
    const requested=body.reward||"";
    const promo=rewardFor(gross,validatedItems,requested);
    if(requested&&(!quick||!activeRewards()||promo.id!==requested))return NextResponse.json({error:"Beneficio no disponible. Actualiza el carrito."},{status:409});
    const game=promo.discount?verifyArcade(body.gameProof,"win",promo.rate):null;
    const rewardKey=promo.id?campaign+"-"+(promo.gift?.id||promo.id):"";
    const subtotal=promo.net;
    if (subtotal < MIN_PRODUCTS) return NextResponse.json({error:missingMinimum(subtotal)},{status:400});
    // Wired confirmó las existencias de las referencias sin conteo automático.
    // El inventario registrado se valida por referencia antes de autorizar el cobro.
    const stockValidated = validatedItems.length > 0;

    const pickup = fulfillment === "PICKUP";
    const quote=freight({pickup,office,city,address:String(customer.address||""),barrio:String(customer.barrio||""),rural:body.rural===true},validatedItems,subtotal);
    const shippingQuoted=quote.quoted;
    if(defer&&(!shippingQuoted||other))return NextResponse.json({error:"Actualiza el pedido y completa la dirección antes de continuar."},{status:409});
    const shipping=quote.amount;
    if(quick&&body.expectedShipping!==undefined&&body.expectedShipping!==(shippingQuoted?shipping:null))return NextResponse.json({error:"El envío cambió. Revisa la ciudad y el total."},{status:409});
    const {fee, deposit, total, balance} = checkoutTerms(subtotal, office, paymentChoice === "PAY_LATER", pickup,shipping);
    if (office && balance < 0) return NextResponse.json({error:"El pedido no cubre el anticipo de oficina."},{status:400});
    if (quick && body.expectedTotal !== undefined && body.expectedTotal !== total) return NextResponse.json({error:"El precio cambió. Actualiza tu carrito antes de confirmar."},{status:409});
    const address = defer ? undefined : office ? "Reclamo en oficina de Interrapidísimo" : customer.address;
    const mode = office ? "Modalidad: Reclamar en oficina de Interrapidísimo" : pickup ? "Modalidad: Recoger en tienda" : "Modalidad: Entrega a domicilio";

    // Idempotencia: si el navegador reintenta exactamente la misma solicitud, devolvemos la orden ya creada.
    if (requestId) {
      const existingOrder = await prisma.order.findFirst({
        where: { notes: { contains: JSON.stringify({requestId}).slice(1,-1) } },
        select: { id: true, number: true },
      });
      if (existingOrder) {
        const duplicate = await prisma.order.findUnique({ where: { id: existingOrder.id } });
        const duplicateMeta = duplicate?.notes?.match(/\[WT_META\]([\s\S]*?)\[\/WT_META\]/)?.[1];
        const prior = JSON.parse(duplicateMeta || "{}");
        if (!duplicate || prior.requestId !== requestId || (quick && ((prior.rewardId||"")!==promo.id || !!prior.deliveryPending!==defer || prior.paymentChoice !== paymentChoice || !!prior.office !== office || prior.fulfillment !== fulfillment || Number(duplicate.subtotal) !== subtotal || (prior.destinationKey && prior.destinationKey!==JSON.stringify([city,body.rural===true,office]))))) return NextResponse.json({error:"Ya hay un pedido en curso. Recarga la página para revisarlo."},{status:409});
        return NextResponse.json({
          orderNumber: existingOrder.number,
          orderId: existingOrder.id,
          duplicate: true,deliveryPending:!!prior.deliveryPending,
          subtotal: Number(duplicate?.subtotal || subtotal),
          shipping: Number(duplicate?.shipping || 0),
          total: Number(duplicate?.total || subtotal),
          shippingQuoted: prior.shippingQuoted, fee: prior.fee, deposit: prior.deposit, paymentReady: onlineAllowed(prior) && duplicate.paymentStatus === "PENDING",
        });
      }
    }

    if(promo.discount&&!game)return NextResponse.json({error:"El bono venció o cambió. Quita el bono y vuelve a jugar."},{status:409});
    const result = await prisma.$transaction(async (tx) => {
      if (quick) {
        await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(57392026)");
        if(await tx.order.findFirst({where:{notes:{contains:JSON.stringify({requestId}).slice(1,-1)}},select:{id:true}})) throw new Error("RETRY");
      }
      if(game&&await tx.order.findFirst({where:{notes:{contains:JSON.stringify({gameId:game.id}).slice(1,-1)}},select:{id:true}}))throw new Error("USED_BONUS");
      if(promo.gift&&promo.gift.stock!==null&&await tx.order.count({where:{notes:{contains:JSON.stringify({rewardKey}).slice(1,-1)}}})>=promo.gift.stock)throw new Error("NO_GIFT");
      const phoneCandidates = [...new Set([String(customer.phone || "").trim(), customerPhone, `57${customerPhone}`, `+57${customerPhone}`])];
      let dbCustomer = await tx.customer.findFirst({ where: { phone: { in: phoneCandidates } } });
      const customerNotes = [
        mode,
        !pickup ? [quote.label,shippingQuoted?"Flete confirmado":"Flete por confirmar",quote.estimate?quote.estimate+" COP":""].join(" · ") : null,
        fulfillment === "DELIVERY" && customer.barrio ? `Barrio: ${customer.barrio}` : null,
        fulfillment === "DELIVERY" && customer.reference ? `Referencia: ${customer.reference}` : null,
      ].filter(Boolean).join("\n");

      if (!dbCustomer) {
        dbCustomer = await tx.customer.create({
          data: {
            name: customer.name,
            phone: customerPhone,
            email: customerEmail || undefined,
            address: fulfillment === "DELIVERY" ? address : null,
            city: city || undefined,
            notes: customerNotes || null,
          },
        });
      } else {
        dbCustomer = await tx.customer.update({
          where: { id: dbCustomer.id },
          data: {
            name: customer.name,
            phone: customerPhone,
            email: customerEmail || undefined,
            address: fulfillment === "DELIVERY" ? address : dbCustomer.address,
            city: city || undefined,
            notes: customerNotes || dbCustomer.notes,
          },
        });
      }

      const orderNumber = await nextOrderNumber(tx);
      const visibleNotes = [
        promo.label||null,
        ...validatedItems.flatMap((it:{sku:string;qty:number;name:string})=>componentsFor(it.sku,it.qty).map(part=>it.name+" · "+part.qty+" × "+part.name)),
        mode,
        !pickup ? (shippingQuoted?quote.label+" · $"+shipping.toLocaleString("es-CO"):"Envío por cotizar") : null,
        fulfillment === "DELIVERY" && customer.barrio ? `Barrio: ${customer.barrio}` : null,
        fulfillment === "DELIVERY" && customer.reference ? `Referencia de entrega: ${customer.reference}` : null,
        defer ? `Destino: ${city} · Dirección pendiente tras pago` : !pickup ? `Destino: ${city} · ${address}` : null,
        other ? `Recibe: ${recipient} · ${mobile}` : null,
        quick && paymentChoice === "WHATSAPP" ? "Transferencia · verificar comprobante por WhatsApp" : null,
        fee ? `Recargo contraentrega 4%: ${fee}` : null,
        office ? "Anticipo requerido $25.000 · verificar abono antes de despachar y descontarlo del saldo." : null,
        customer.notes ? `Observaciones del cliente: ${customer.notes}` : null,
        "Precios de productos con IVA (19%) incluido",
        invoiceRequested ? "Factura electrónica solicitada: Sí" : "Factura electrónica solicitada: No",
        invoiceRequested ? `Nombre o razón social: ${invoiceName}` : null,
        invoiceRequested ? `Documento o NIT: ${invoiceDocument}` : null,
        invoiceRequested ? `Correo de facturación: ${invoiceEmail}` : null,
      ].filter(Boolean).join("\n");

      const meta: OrderMeta = {
        requestId,
        origin,
        assignedSellerId: null,
        assignedSellerName: null,
        internalNote: "",
        stockValidated,
        inventoryApplied: false, office, fee, deposit,
        shippingQuoted,
        deliveryPending:defer,deliveryCity:defer?city:undefined,catalogSavings,rewardRate:promo.discount?promo.rate:0,rewardTarget:promo.discount?promo.target:undefined,giftName:promo.gift?.name,
        gameId:game?.id,rewardKey,rewardId:promo.id,rewardLabel:promo.label,rewardDiscount:promo.discount,
        destinationKey:JSON.stringify([city,body.rural===true,office]),shippingEstimate:quote.estimate,
        fulfillment,
        paymentChoice,
        invoiceRequested,
        invoiceName: invoiceRequested ? invoiceName : null,
        invoiceDocument: invoiceRequested ? invoiceDocument : null,
        invoiceEmail: invoiceRequested ? invoiceEmail : null,
        payerEmail: customerEmail || null,
        payerDocumentType,
        payerDocumentNumber,
        vatRate: IVA_RATE,
      };

      const paymentMethod = paymentChoice === "IION"
        ? (mercadoPago?"Mercado Pago · pendiente de enlace":"iion pay — pendiente de enlace de pago")
        : paymentChoice === "PAY_LATER"
          ? "Pago al recibir — sujeto a confirmación"
          : quick ? "Transferencia · comprobante por WhatsApp" : "Por confirmar con asesor";

      const order = await tx.order.create({
        data: {
          number: orderNumber,
          customerId: dbCustomer.id,
          subtotal,
          shipping,
          total,
          paymentMethod,
          notes: buildNotes(meta, visibleNotes),
          items: {
            create: validatedItems.map((it) => ({
              name: it.name,
              sku: it.sku,
              qty: it.qty,
              unitPrice: it.price,
              total: it.total,
              productId: it.productId || null,
              variantId: it.variantId || null,
            })),
          },
          history: { create: {
            action: `Solicitud web · Origen: ${origin} · IVA incluido · ${invoiceRequested ? "Factura solicitada" : "Sin factura solicitada"} · ${pickup ? "Recoge en tienda" : shippingQuoted?"Flete incluido en total":"Envío pendiente de cotización"} · Pago ${paymentMethod}`,
            actor: "cliente",
          } },
        },
      });

      // Pilot disabled by default; when isolated and enabled, the event commits atomically with the order.
      await enqueueCreatedOrder(tx, order, {
        phone: customerPhone,
        qaAttribution: { url: req.url, cookies: req.cookies, input: body.wiredAttribution },
      });

      await tx.notification.create({
        data: {
          type: "order",
          message: `Nuevo pedido ${orderNumber}${shippingQuoted ? "" : " · ENVÍO POR COTIZAR"} · Productos $${Math.round(subtotal).toLocaleString("es-CO")}`,
        },
      });

      return order;
    });

    try {
      await syncLeadStageByPhone(customerPhone, "SCHEDULED", `Pedido ${result.number} creado · ${pickup ? "recoge en tienda" : shippingQuoted?"envío calculado":"envío pendiente de cotización"}`);
    } catch (syncError) {
      console.error("[CRM_STAGE_SYNC] No se pudo sincronizar pedido nuevo", syncError);
    }

    return NextResponse.json({
      orderNumber: result.number,
      orderId: result.id,
      shippingQuoted,
      deliveryPending:defer,fee, deposit, paymentReady: onlineAllowed({shippingQuoted, stockValidated, deposit, paymentChoice}),
      subtotal,
      shipping,
      total,
      vatIncluded: true,
      vatRate: IVA_RATE,
    });
  } catch (error: any) {
    if(error?.message==="USED_BONUS")return NextResponse.json({error:"Este bono ya se usó. Quita el bono y vuelve a jugar."},{status:409});
    if(error?.message==="NO_GIFT")return NextResponse.json({error:"Se agotó este regalo. Elige otro beneficio o quita el regalo."},{status:409});
    if(error?.message==="QUOTE_ONLY") return NextResponse.json({error:"Confirma esta presentación con Wired antes del pago."},{status:409});
    if (error?.message === "RETRY") return NextResponse.json({error:"Pedido en proceso. Espera un momento y vuelve a consultar."},{status:409});
    if (error?.message === "INSUFFICIENT_STOCK") {
      return NextResponse.json({ error: "La disponibilidad cambió. Revisa las cantidades e inténtalo de nuevo." }, { status: 409 });
    }
    if (["INVALID_ITEM", "INVALID_VARIANT", "VARIANT_REQUIRED", "INVALID_PRICE"].includes(error?.message)) {
      return NextResponse.json({ error: "Uno de los productos ya no coincide con el catálogo. Actualiza el carrito." }, { status: 409 });
    }
    console.error("Error creando pedido:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
