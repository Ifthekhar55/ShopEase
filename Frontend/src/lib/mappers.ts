import type { Product } from "../types";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Converts a product as returned by the API (Decimal strings etc.) into the UI shape. */
export function toProduct(p: any): Product {
  const list = Number(p.price);
  const sale = p.discountPrice != null ? Number(p.discountPrice) : null;
  const hasDiscount = sale != null && sale > 0 && sale < list;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description ?? "",
    price: hasDiscount ? (sale as number) : list,
    originalPrice: list,
    discountPercent: hasDiscount ? Math.round((1 - (sale as number) / list) * 100) : 0,
    stock: Number(p.stock ?? 0),
    images: Array.isArray(p.images) ? p.images : [],
    category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
    rating: Number(p.rating ?? 0),
    numReviews: Number(p.numReviews ?? 0),
    isFeatured: Boolean(p.isFeatured),
    model3DUrl: p.model3DUrl ?? null,
    model3DPoster: p.model3DPoster ?? null,
  };
}
