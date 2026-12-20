import { describe, expect, it } from "vitest";
import { demoCards, demoCategories, demoProduct, demoResolve } from "./demo-catalog";

describe("local demo catalog", () => {
  it("has valid unique variants and matching product categories", () => {
    const cards = demoCards();
    expect(cards.length).toBeGreaterThan(100);
    expect(new Set(cards.map((c) => c.variantId)).size).toBe(cards.length);
    for (const card of cards) {
      expect(Number.isFinite(card.price) && card.price > 0).toBe(true);
      expect(demoProduct(card.productId)?.category?.id).toBe(card.categoryId);
    }
  });
  it("resolves preset areas and rejects distant locations", () => {
    expect(demoResolve(17.4401, 78.3489).store?.name).toBe("Tezly Gachibowli");
    expect(demoResolve(0, 0).serviceable).toBe(false);
    expect(demoCategories().top.length).toBeGreaterThan(0);
  });
});
