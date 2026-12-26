import { depositPaid } from "@/lib/checkout-terms";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { isInventoryTracked, usesSharedProductInventory } from "@/lib/utils";

type OrderMeta = {
  deliveryPending?:boolean; deliveryCity?:string; deliveryAddress?:string;
  fee?: number; deposit?:number;
  requestId: string;
  origin: string;
  assignedSellerId: string | null;
  assignedSellerName: string | null;
  internalNote: string;
  stockValidated: boolean;
  inventoryApplied: boolean;
  shippingQuoted: boolean;
};

const DEFAULT_META: OrderMeta = {
  requestId: "",
  origin: "Web",
  assignedSellerId: null,
  assignedSellerName: null,
  internalNote: "",
  stockValidated: false,
  inventoryApplied: false,
  shippingQuoted: false,
};

function parseNotes(notes: string | null) {
  const raw = notes || "";
  const match = raw.match(/\[WT_META\]([\s\S]*?)\[\/WT_META\]/);
  let meta = { ...DEFAULT_META };
  if (match?.[1]) {
    try {
      meta = { ...meta, ...JSON.parse(match[1]) };
    } catch {}
  }
  const publicNotes = raw
    .replace(/\[WT_META\][\s\S]*?\[\/WT_META\]\s*/, "")
    .trim();
  return { meta, publicNotes };
}

function buildNotes(meta: OrderMeta, publicNotes: string) {
  return `[WT_META]${JSON.stringify(meta)}[/WT_META]${publicNotes ? `\n${publicNotes}` : ""}`;
}

function enrich(order: any) {
  const { meta, publicNotes } = parseNotes(order.notes);
  return { ...order, workflow: meta, publicNotes };
}

function getAvailability(order: any) {
  return order.items.map((it: any) => {
    const inventoryTracked = isInventoryTracked(it.sku);
    const available = it.variantId
      ? usesSharedProductInventory(it.sku) ? it.product?.stock : it.variant?.stock
      : it.productId
        ? it.product?.stock
        : null;
    return {
      id: it.id,
      name: it.name,
      sku: it.sku,
      requested: it.qty,
      available: inventoryTracked ? available : null,
      inventoryTracked,
      ok: !inventoryTracked || (available !== null && available >= it.qty),
    };
  });
}

export async function GET() {
  const orders = await prisma.order.findMany({
    include: {
      customer: true,
      items: {
        include: {
          product: { select: { stock: true } },
          variant: { select: { stock: true } },
        },
      },
      history: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(orders.map(enrich));
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session)
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    const body = await req.json();
    const {
      id,
      paymentStatus,
      shipStatus,
      guide,
      publicNotes,
      assignedSellerId,
      assignedSellerName,
      internalNote,
      shipping,
      action,
    } = body;

    if (!id)
      return NextResponse.json({ error: "Pedido requerido" }, { status: 400 });

    if (action === "validate-stock") {
      const current = await prisma.order.findUnique({
        where: { id },
        include: {
          customer: true,
          items: {
            include: {
              product: { select: { stock: true } },
              variant: { select: { stock: true } },
            },
          },
          history: { orderBy: { createdAt: "desc" } },
        },
      });
      if (!current)
        return NextResponse.json(
          { error: "Pedido no encontrado" },
          { status: 404 },
        );

      const availability = getAvailability(current);
      const shortages = availability.filter((x: any) => !x.ok);
      const { meta, publicNotes: visible } = parseNotes(current.notes);

      if (shortages.length) {
        if (meta.stockValidated) {
          meta.stockValidated = false;
          await prisma.order.update({
            where: { id },
            data: { notes: buildNotes(meta, visible) },
          });
        }
        return NextResponse.json(
          {
            error: "Stock insuficiente o producto sin inventario vinculado",
            shortages,
            availability,
          },
          { status: 409 },
        );
      }

      meta.stockValidated = true;
      const updated = await prisma.order.update({
        where: { id },
        data: {
          notes: buildNotes(meta, visible),
          history: { create: { action: "Stock validado", actor: "admin" } },
        },
        include: {
          customer: true,
          items: {
            include: {
              product: { select: { stock: true } },
              variant: { select: { stock: true } },
            },
          },
          history: { orderBy: { createdAt: "desc" } },
        },
      });
      await writeAudit({
        actorUserId: session.userId,
        actorName: session.name,
        action: "ORDER_STOCK_VALIDATED",
        meta: { orderId: id, orderNumber: updated.number },
      });
      return NextResponse.json({ ...enrich(updated), availability });
    }

    if (action === "confirm") {
      const confirmed = await prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(57392027)");
        const current = await tx.order.findUnique({
          where: { id },
          include: {
            customer: true,
            items: {
              include: {
                product: { select: { stock: true } },
                variant: { select: { stock: true } },
              },
            },
            history: { orderBy: { createdAt: "desc" } },
          },
        });
        if (!current) throw new Error("NOT_FOUND");

        const parsed = parseNotes(current.notes);
        const meta = parsed.meta;
        if (current.paymentProvider?.startsWith("MP_")&&!["MP_PAID","MP_DEPOSIT_PAID"].includes(current.paymentProvider))throw new Error("DEPOSIT_PENDING");
        if (meta.deposit && (![depositPaid,"MP_DEPOSIT_PAID"].includes(current.paymentProvider||"") || !meta.shippingQuoted)) throw new Error("DEPOSIT_PENDING");
        const availability = getAvailability(current);
        const shortages = availability.filter((x: any) => !x.ok);

        if (!meta.inventoryApplied && shortages.length) {
          const err: any = new Error("STOCK_SHORTAGE");
          err.shortages = shortages;
          throw err;
        }

        if (!meta.inventoryApplied) {
          for (const it of current.items) {
            if (!isInventoryTracked(it.sku)) continue;
            if (it.variantId && !usesSharedProductInventory(it.sku)) {
              await tx.variant.update({
                where: { id: it.variantId },
                data: { stock: { decrement: it.qty } },
              });
              await tx.stockMovement.create({
                data: {
                  type: "SALE",
                  qty: -it.qty,
                  reason: `Reserva pedido ${current.number}`,
                  productId: it.productId,
                  variantId: it.variantId,
                  actor: "admin",
                },
              });
            } else if (it.productId) {
              await tx.product.update({
                where: { id: it.productId },
                data: { stock: { decrement: it.qty } },
              });
              await tx.stockMovement.create({
                data: {
                  type: "SALE",
                  qty: -it.qty,
                  reason: `Reserva pedido ${current.number}`,
                  productId: it.productId,
                  variantId: it.variantId || undefined,
                  actor: "admin",
                },
              });
            }
          }
        }

        meta.stockValidated = true;
        meta.inventoryApplied = true;
        const updated = await tx.order.update({
          where: { id },
          data: {
            shipStatus: "APPROVED",
            notes: buildNotes(meta, parsed.publicNotes),
            history: {
              create: {
                action: "Pedido confirmado e inventario reservado",
                actor: "admin",
              },
            },
          },
          include: {
            customer: true,
            items: {
              include: {
                product: { select: { stock: true } },
                variant: { select: { stock: true } },
              },
            },
            history: { orderBy: { createdAt: "desc" } },
          },
        });
        await tx.notification.create({
          data: {
            type: "order_confirmed",
            message: `Pedido ${current.number} confirmado`,
          },
        });
        return updated;
      });

      await writeAudit({
        actorUserId: session.userId,
        actorName: session.name,
        action: "ORDER_CONFIRMED",
        meta: {
          orderId: id,
          orderNumber: confirmed.number,
          inventoryApplied: true,
        },
      });
      return NextResponse.json(enrich(confirmed));
    }

    const current = await prisma.order.findUnique({
      where: { id },
      include: { items: true, customer: true },
    });
    if (!current)
      return NextResponse.json(
        { error: "Pedido no encontrado" },
        { status: 404 },
      );

    const parsed = parseNotes(current.notes);
    const meta = parsed.meta;
    const visible =
      publicNotes !== undefined
        ? String(publicNotes || "")
        : parsed.publicNotes;
    const data: any = {};
    const historyEntries: string[] = [];

    // Confirmado y las etapas posteriores sólo pueden alcanzarse después de reservar inventario.
    // La confirmación se hace exclusivamente con action="confirm" para evitar saltarse la validación de stock.
    if(action==="delivery-address"){
      const address=String(body.address||"").replace(/[\r\n<>\[\]]/g," ").trim().slice(0,350);
      if(!meta.deliveryPending||current.paymentStatus!=="APPROVED"||current.guide||["CANCELLED","DELIVERED","SHIPPED"].includes(current.shipStatus)||address.length<8)return NextResponse.json({error:"Verifica el pago y completa la dirección y barrio."},{status:409});
      meta.deliveryAddress=meta.deliveryCity+" · "+address;
      meta.deliveryPending=false;
      historyEntries.push("Dirección de entrega verificada por el equipo");
    }
    if(current.paymentProvider?.startsWith("MP_")&&!["MP_PAID","MP_DEPOSIT_PAID"].includes(current.paymentProvider)&&(guide||paymentStatus||["APPROVED","READY","PREPARING","SHIPPED","DELIVERED"].includes(shipStatus)))return NextResponse.json({error:"Primero verifica el cobro en Mercado Pago."},{status:409});
    if(meta.deliveryPending&&(guide||["READY","PREPARING","SHIPPED","DELIVERED"].includes(shipStatus)))return NextResponse.json({error:"Falta que el cliente complete su dirección después del pago."},{status:409});
    if (shipStatus === "APPROVED" && !meta.inventoryApplied) {
      return NextResponse.json(
        { error: "Primero valida stock y confirma el pedido" },
        { status: 409 },
      );
    }
    if (
      ["PREPARING", "SHIPPED", "DELIVERED"].includes(shipStatus) &&
      !meta.inventoryApplied
    ) {
      return NextResponse.json(
        { error: "El pedido debe estar confirmado antes de avanzar de etapa" },
        { status: 409 },
      );
    }

    if (meta.deposit && (paymentStatus === "APPROVED" || ["READY","PREPARING","SHIPPED","DELIVERED"].includes(shipStatus)) && (![depositPaid,"MP_DEPOSIT_PAID"].includes(current.paymentProvider||"") || !meta.shippingQuoted)) return NextResponse.json({error:"Verifica anticipo y flete primero."},{status:409});
    if (paymentStatus) {
      data.paymentStatus = paymentStatus;
      historyEntries.push(`Pago: ${paymentStatus}`);
    }
    if (shipStatus) {
      data.shipStatus = shipStatus;
      historyEntries.push(`Estado: ${shipStatus}`);
    }
    if (guide !== undefined) {
      data.guide = guide;
      if (guide) historyEntries.push(`Guía: ${guide}`);
    }
    if (assignedSellerId !== undefined) {
      meta.assignedSellerId = assignedSellerId || null;
      meta.assignedSellerName = assignedSellerName || null;
      historyEntries.push(
        meta.assignedSellerName
          ? `Asignado a ${meta.assignedSellerName}`
          : "Pedido sin vendedor asignado",
      );
    }
    if (internalNote !== undefined)
      meta.internalNote = String(internalNote || "");
    if (shipping !== undefined) {
      const quotedShipping = Number(shipping);
      if (!Number.isFinite(quotedShipping) || quotedShipping < 0 || quotedShipping > 100000000) {
        return NextResponse.json({ error: "Valor de envío inválido" }, { status: 400 });
      }
      if(current.paymentProvider?.startsWith("MP_")&&Number(current.shipping)!==quotedShipping)return NextResponse.json({error:"No puedes cambiar el envío de un cobro de Mercado Pago ya generado."},{status:409});
      data.shipping = quotedShipping;
      data.total = Number(current.subtotal) + Number(meta.fee || 0) + quotedShipping;
      meta.shippingQuoted = true;
      historyEntries.push(`Envío cotizado: $${Math.round(quotedShipping).toLocaleString("es-CO")}`);
    }

    if (shipStatus === "CANCELLED" && meta.inventoryApplied) {
      const cancelled = await prisma.$transaction(async (tx) => {
        for (const it of current.items) {
          if (!isInventoryTracked(it.sku)) continue;
          if (it.variantId && !usesSharedProductInventory(it.sku)) {
            await tx.variant.update({
              where: { id: it.variantId },
              data: { stock: { increment: it.qty } },
            });
            await tx.stockMovement.create({
              data: {
                type: "RETURN",
                qty: it.qty,
                reason: `Liberación pedido cancelado ${current.number}`,
                productId: it.productId,
                variantId: it.variantId,
                actor: "admin",
              },
            });
          } else if (it.productId) {
            await tx.product.update({
              where: { id: it.productId },
              data: { stock: { increment: it.qty } },
            });
            await tx.stockMovement.create({
              data: {
                type: "RETURN",
                qty: it.qty,
                reason: `Liberación pedido cancelado ${current.number}`,
                productId: it.productId,
                variantId: it.variantId || undefined,
                actor: "admin",
              },
            });
          }
        }
        meta.inventoryApplied = false;
        meta.stockValidated = false;
        return tx.order.update({
          where: { id },
          data: {
            ...data,
            notes: buildNotes(meta, visible),
            history: {
              create: [
                ...historyEntries,
                "Inventario liberado por cancelación",
              ].map((entry) => ({ action: entry, actor: "admin" })),
            },
          },
          include: {
            customer: true,
            items: {
              include: {
                product: { select: { stock: true } },
                variant: { select: { stock: true } },
              },
            },
            history: { orderBy: { createdAt: "desc" } },
          },
        });
      });
      await writeAudit({
        actorUserId: session.userId,
        actorName: session.name,
        action: "ORDER_CANCELLED",
        meta: {
          orderId: id,
          orderNumber: cancelled.number,
          inventoryRestored: true,
        },
      });
      return NextResponse.json(enrich(cancelled));
    }

    data.notes = buildNotes(meta, action==="delivery-address"?visible.split("\n").filter(l=>!l.includes("Dirección pendiente tras pago")).join("\n")+"\nEntrega: "+meta.deliveryAddress:visible);
    const order = await prisma.order.update({
      where: { id,updatedAt:current.updatedAt },
      data: {
        ...data,
        history: historyEntries.length
          ? {
              create: historyEntries.map((entry) => ({
                action: entry,
                actor: "admin",
              })),
            }
          : undefined,
      },
      include: {
        customer: true,
        items: {
          include: {
            product: { select: { stock: true } },
            variant: { select: { stock: true } },
          },
        },
        history: { orderBy: { createdAt: "desc" } },
      },
    });

    await writeAudit({
      actorUserId: session.userId,
      actorName: session.name,
      action: "ORDER_UPDATED",
      meta: { orderId: id, orderNumber: order.number, changes: historyEntries },
    });
    return NextResponse.json(enrich(order));
  } catch (error: any) {
    if (error?.message === "NOT_FOUND")
      return NextResponse.json(
        { error: "Pedido no encontrado" },
        { status: 404 },
      );
    if (error?.message === "DEPOSIT_PENDING") return NextResponse.json({error:"Confirma el anticipo y cotiza el envío antes del despacho."},{status:409});
    if (error?.message === "STOCK_SHORTAGE")
      return NextResponse.json(
        { error: "Stock insuficiente", shortages: error.shortages || [] },
        { status: 409 },
      );
    console.error("Error actualizando pedido:", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
