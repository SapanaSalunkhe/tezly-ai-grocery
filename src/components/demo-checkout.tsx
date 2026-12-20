"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rupees, useApp, useCart } from "./providers";
import type { PricedCart } from "@/lib/types";

export function DemoCheckout() {
  const cart = useCart();
  const { location } = useApp();
  const [priced, setPriced] = useState<PricedCart | null>(null);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ total: number; count: number; time: string } | null>(null);
  const lines = JSON.stringify(cart.items.map(({ variantId, qty }) => ({ variantId, qty })));
  useEffect(() => {
    if (!location?.storeId || lines === "[]") return;
    const controller = new AbortController();
    fetch("/api/cart/price", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines: JSON.parse(lines) }), signal: controller.signal })
      .then(async (res) => { if (!res.ok) throw new Error("Could not price your cart."); return res.json(); })
      .then(setPriced)
      .catch((e: Error) => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  }, [lines, location?.storeId]);

  function placeOrder() {
    if (!priced?.bill.lines.length || priced.dropped.length) return;
    const next = { total: priced.bill.grandTotal, count: priced.bill.lines.reduce((n, l) => n + l.qty, 0), time: new Date().toISOString() };
    try { localStorage.setItem("tz_demo_receipt", JSON.stringify(next)); } catch {}
    setReceipt(next);
    cart.clear();
  }
  if (receipt) return (
    <section className="mx-auto max-w-lg space-y-4 rounded-2xl bg-white p-6">
      <h1 className="text-2xl font-bold text-brand-700">Demo order confirmed</h1>
      <p>{receipt.count} item(s) · {rupees(receipt.total)}</p>
      <p className="text-sm text-zinc-600">This order is simulated. No payment was taken and no delivery will be made.</p>
      <Link href="/" className="inline-block rounded-lg bg-brand px-4 py-2 font-semibold text-white">Continue shopping</Link>
    </section>
  );
  if (!cart.items.length) return <section className="mx-auto max-w-lg space-y-4 py-12"><h1 className="text-xl font-bold">Your cart is empty</h1><Link href="/" className="text-brand-700 underline">Shop now</Link></section>;
  return (
    <section className="mx-auto max-w-lg space-y-4 rounded-2xl bg-white p-6">
      <h1 className="text-2xl font-bold">Demo checkout</h1>
      <p className="text-sm text-zinc-600">Delivery area · {location?.label ?? "Not selected"}</p>
      {priced?.bill.lines.map((line) => <div key={line.variantId} className="flex justify-between gap-3 text-sm"><span>{line.emoji} {line.qty} × {line.name}</span><span>{rupees(line.lineTotal)}</span></div>)}
      {priced && <p className="border-t pt-3 font-bold">Total {rupees(priced.bill.grandTotal)}</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <p className="text-xs text-zinc-500">This preview simulates an order without an account or payment.</p>
      <button disabled={!priced || !location?.storeId || !!priced.dropped.length} onClick={placeOrder} className="w-full rounded-lg bg-brand py-3 font-semibold text-white disabled:opacity-50">Place demo order</button>
    </section>
  );
}
