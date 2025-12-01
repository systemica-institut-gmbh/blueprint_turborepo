import { describe, expect, it } from "bun:test";
import {
  createProductSchema,
  getProductsQuerySchema,
} from "../src/schemas/product";
import {
  createVariantSchema,
  getVariantsQuerySchema,
} from "../src/schemas/variant";
import {
  createPriceSchema,
  getPricesQuerySchema,
  getCurrentPriceQuerySchema,
} from "../src/schemas/price";

describe("products schemas", () => {
  it("validates product creation payloads", () => {
    const payload = createProductSchema.parse({
      name: "Premium Bundle",
      description: "All features",
    });

    expect(payload.name).toBe("Premium Bundle");
  });

  it("applies pagination defaults for product queries", () => {
    const result = getProductsQuerySchema.parse({});
    expect(result.limit).toBe(20);
    expect(result.offset).toBe(0);
  });
});

describe("variants schemas", () => {
  it("requires productId for variant creation", () => {
    expect(() =>
      createVariantSchema.parse({ name: "Monthly", features: [] }),
    ).toThrow();
  });

  it("normalizes pagination for variant queries", () => {
    const result = getVariantsQuerySchema.parse({});
    expect(result.limit).toBeGreaterThan(0);
  });
});

describe("prices schemas", () => {
  it("uppercases currency codes", () => {
    const price = createPriceSchema.parse({
      planId: "plan",
      currency: "eur",
      price: 10,
      extendedPrice: 20,
      startDate: new Date().toISOString(),
    });
    expect(price.currency).toBe("EUR");
  });

  it("provides pagination for price queries", () => {
    const result = getPricesQuerySchema.parse({ planId: "plan" });
    expect(result.limit).toBe(20);
  });

  it("defaults current price currency to EUR", () => {
    const result = getCurrentPriceQuerySchema.parse({
      planId: "plan",
    });
    expect(result.currency).toBe("EUR");
  });
});
