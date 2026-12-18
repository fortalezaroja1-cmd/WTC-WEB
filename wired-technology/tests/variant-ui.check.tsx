import React from "react";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { render, fireEvent, waitFor, within } from "@testing-library/react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { CartProvider } from "../components/store/CartProvider";
import { ProductSelectionProvider } from "../components/store/ProductSelection";
import { ProductGallery } from "../components/store/ProductGallery";
import { AddToCart } from "../components/store/AddToCart";
import { ColorLinks } from "../components/store/ColorLinks";

async function main() {
(globalThis as any).React = React;
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://example.com" });
Object.assign(globalThis, { window: dom.window, self: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
const variants = [
  { id: "white", name: "Color Blanco", sku: "WT-AL-10-COLOR-BLANCO", price: 100, stock: 4, image: "/white.jpg" },
  { id: "red", name: "Color Rojo", sku: "WT-AL-10-COLOR-ROJO", price: 200, stock: 4, image: "/red.jpg" },
];
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {}, hmrRefresh() {} };
const view = render(<AppRouterContext.Provider value={router as never}>
  <CartProvider recommendations={[]} whatsapp="573000000000">
    <ProductSelectionProvider variants={variants} initialVariantId="red">
      <ProductGallery productName="Alambre" images={[{ url: "/white.jpg" }]} />
      <AddToCart productId="p1" productName="Alambre" productSku="WT-AL-10" productSlug="alambre" productUnit="rollo" productImage="/white.jpg" variants={variants} bundleProducts={[{ id: "b1", name: "Complemento", sku: "B1", slug: "complemento", price: 10, stock: 2, image: null }]} whatsapp="573000000000" />
    </ProductSelectionProvider>
  </CartProvider>
</AppRouterContext.Provider>);
assert.equal((view.getByRole("checkbox") as HTMLInputElement).checked, false);
assert.equal(view.getByRole("button", { name: "Color Rojo" }).getAttribute("aria-pressed"), "true");
fireEvent.click(view.getByRole("button", { name: "Color Blanco" }));
await waitFor(() => assert.equal(view.getByRole("button", { name: "Color Blanco" }).getAttribute("aria-pressed"), "true"));
fireEvent.click(view.getByRole("button", { name: "Color Rojo" }));
await waitFor(() => assert.equal(view.getAllByAltText("Alambre · Color Rojo").find((image) => image.className.includes("p-2"))?.getAttribute("src"), "/red.jpg"));
assert.equal(view.getByRole("button", { name: "Color Rojo" }).getAttribute("aria-pressed"), "true");
const addButtons = view.getAllByRole("button", { name: /Agregar.*pedido/i });
fireEvent.click(addButtons[0]);
const dialog = await view.findByRole("dialog");
assert.ok(within(dialog).getByText("Alambre · Color Rojo"));
await waitFor(() => {
  const saved = JSON.parse(localStorage.getItem("wt_cart") || "[]");
  assert.equal(saved.length, 1);
  assert.equal(saved[0].variantId, "red");
  assert.equal(saved[0].sku, "WT-AL-10-COLOR-ROJO");
  assert.equal(saved[0].price, 200);
  assert.equal(saved[0].image, "/red.jpg");
});
const links = render(<AppRouterContext.Provider value={router as never}><ColorLinks slug="alambre" variants={variants} /></AppRouterContext.Provider>);
assert.equal(links.getByRole("link", { name: "Ver Color Rojo" }).getAttribute("href"), "/productos/alambre?variante=red");
console.log("Variante, foto, selección opcional y carrito: OK");

}
main().catch((error) => { console.error(error); process.exitCode = 1; });
