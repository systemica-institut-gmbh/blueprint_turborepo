const slugRegex = /[^a-z0-9]+/g;
const boundaryRegex = /^-+|-+$/g;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(slugRegex, "-")
    .replace(boundaryRegex, "");
}

export function buildProductId(name: string): string {
  return slugify(name);
}

export function buildVariantId(productId: string, variantName: string): string {
  const variantSlug = slugify(variantName);
  return `${productId}-${variantSlug}`;
}

export function buildPlanId(variantId: string, planName: string): string {
  const planSlug = slugify(planName);
  return `${variantId}-${planSlug}`;
}

export function buildPriceId(
  planId: string,
  startDate: Date,
  currency: string,
): string {
  const year = startDate.getFullYear();
  return `${planId}-${year}-${currency.toLowerCase()}`;
}

