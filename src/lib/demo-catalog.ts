import { CATALOG, STORES } from "../../scripts/catalog-data";
import type { Category } from "./catalog";
import type { ProductCard, Store } from "./types";
import { estimateEta } from "./pricing";

const categories: Category[] = [];
const cards: ProductCard[] = [];
const products = new Map<number, { id: number; name: string; brand: string; description: string; attributes: Record<string, string>; emoji: string; category_id: number }>();
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

for (const top of CATALOG) {
  const parent = { id: categories.length + 1, parent_id: null, name: top.name, slug: slugify(top.name), emoji: top.emoji, sort: categories.length };
  categories.push(parent);
  for (const [sort, sub] of top.subs.entries()) {
    const category = { id: categories.length + 1, parent_id: parent.id, name: sub.name, slug: slugify(top.name + "-" + sub.name), emoji: sub.emoji, sort };
    categories.push(category);
    for (const line of sub.items) {
      const [name, brand, units] = line.split("|").map((s) => s.trim());
      const id = products.size + 1;
      products.set(id, { id, name, brand, description: brand + " " + name + ". Available in the Tezly demo catalog.", attributes: { category: sub.name }, emoji: sub.emoji, category_id: category.id });
      for (const entry of units.split(",")) {
        const [unit, amount] = entry.split(":").map((s) => s.trim());
        const mrp = Number(amount);
        cards.push({ productId: id, variantId: cards.length + 1, name, brand, unit, emoji: sub.emoji, price: mrp, mrp, stock: 25, maxPerOrder: 6, categoryId: category.id });
      }
    }
  }
}

export function demoCategories() {
  const children = new Map<number, Category[]>();
  for (const c of categories) if (c.parent_id) children.set(c.parent_id, [...(children.get(c.parent_id) ?? []), c]);
  return { top: categories.filter((c) => c.parent_id === null), children };
}

export function demoStore(id: number) {
  const s = STORES[id - 1];
  return s ? { id, name: s.name, type: s.type, prep_minutes: s.prep, stress_level: s.stress, is_disrupted: false } : null;
}

export function demoResolve(lat: number, lng: number) {
  const stores: Store[] = STORES.map((s, i) => {
    const rad = Math.PI / 180;
    const a = Math.sin((s.lat - lat) * rad / 2) ** 2 + Math.cos(lat * rad) * Math.cos(s.lat * rad) * Math.sin((s.lng - lng) * rad / 2) ** 2;
    return { ...demoStore(i + 1)!, distance_m: Math.round(6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, a)))) };
  }).filter((s, i) => s.distance_m <= STORES[i].radiusM).sort((a, b) => a.distance_m - b.distance_m);
  const store = stores.find((s) => s.type === "express") ?? null;
  return { serviceable: !!store, stores, store, etaMinutes: store ? estimateEta(store.prep_minutes, store.stress_level, store.distance_m) : null };
}

export function demoCards() { return cards; }

export function demoProduct(id: number) {
  const product = products.get(id);
  if (!product) return null;
  const category = categories.find((c) => c.id === product.category_id) ?? null;
  return { product, category, variants: cards.filter((c) => c.productId === id).sort((a, b) => a.price - b.price) };
}
