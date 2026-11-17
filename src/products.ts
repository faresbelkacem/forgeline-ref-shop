export interface Product {
  id: string;
  name: string;
  priceCents: number;
}

export const products: readonly Product[] = [
  { id: "p-100", name: "Anvil", priceCents: 4999 },
  { id: "p-200", name: "Hammer", priceCents: 1850 },
  { id: "p-300", name: "Tongs", priceCents: 1200 },
  { id: "p-400", name: "Leather apron", priceCents: 3500 },
];

export function findProduct(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}
