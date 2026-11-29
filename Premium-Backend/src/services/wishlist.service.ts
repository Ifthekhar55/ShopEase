import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';

const productSelect = {
  id: true,
  name: true,
  slug: true,
  price: true,
  discountPrice: true,
  images: true,
  stock: true,
  rating: true,
  numReviews: true,
  category: { select: { id: true, name: true, slug: true } },
} as const;

export class WishlistService {
  static async getOrCreate(userId: string) {
    const include = { products: { select: productSelect, orderBy: { name: 'asc' as const } } };
    const existing = await prisma.wishlist.findUnique({ where: { userId }, include });
    if (existing) return existing;
    return prisma.wishlist.create({ data: { userId }, include });
  }

  /** Idempotent: adding a product that is already saved is a no-op. */
  static async add(userId: string, productId: string) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) throw new ApiError(404, 'Product not found');

    await this.getOrCreate(userId);
    await prisma.wishlist.update({
      where: { userId },
      data: { products: { connect: { id: productId } } },
    });
    return { wishlist: await this.getOrCreate(userId), added: true };
  }

  /** Idempotent: removing a product that isn't saved is a no-op. */
  static async remove(userId: string, productId: string) {
    await this.getOrCreate(userId);
    await prisma.wishlist.update({
      where: { userId },
      data: { products: { disconnect: { id: productId } } },
    });
    return { wishlist: await this.getOrCreate(userId), added: false };
  }
}
