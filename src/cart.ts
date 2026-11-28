import { findProduct } from "./products.ts";
import { lookupDiscount, type DiscountCode } from "./discounts.ts";

export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CartTotal {
  lines: { productId: string; name: string; quantity: number; lineCents: number }[];
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  discountCode: string | null;
  discountExpiresOn: string | null;
}

export class CartError extends Error {
  readonly reason: string;
  constructor(reason: string, message: string) {
    super(message);
    this.reason = reason;
  }
}

export function priceCart(lines: readonly CartLine[], code: string | undefined, now: Date): CartTotal {
  const priced = lines.map((line) => {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) {
      throw new CartError("bad_quantity", `Quantity for ${line.productId} must be a whole number of at least 1.`);
    }
    const product = findProduct(line.productId);
    if (!product) throw new CartError("unknown_product", `Unknown product ${line.productId}.`);
    return {
      productId: product.id,
      name: product.name,
      quantity: line.quantity,
      lineCents: product.priceCents * line.quantity,
    };
  });
  const subtotalCents = priced.reduce((sum, l) => sum + l.lineCents, 0);

  let discount: DiscountCode | null = null;
  if (code !== undefined && code.trim() !== "") {
    const result = lookupDiscount(code, now);
    if (!result.ok) throw new CartError(result.reason, result.message);
    discount = result.code;
  }
  const discountCents = discount ? Math.round((subtotalCents * discount.percent) / 100) : 0;
  return {
    lines: priced,
    subtotalCents,
    discountCents,
    totalCents: subtotalCents - discountCents,
    discountCode: discount?.code ?? null,
    discountExpiresOn: discount?.expiresOn ?? null,
  };
}
