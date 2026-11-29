import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { CreateReviewInput } from '../validators/review.validator';

export class ReviewService {
  static async create(userId: string, productId: string, input: CreateReviewInput) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) throw new ApiError(404, 'Product not found');

    // Optional: only allow review if user has a delivered order containing the product.
    // Commented out for now — enable later if you want "verified purchase only".
    // const purchased = await prisma.orderItem.findFirst({
    //   where: {
    //     productId,
    //     order: { userId, status: 'DELIVERED' },
    //   },
    // });
    // if (!purchased) throw new ApiError(403, 'You can only review purchased products');

    const existing = await prisma.review.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    if (existing) throw new ApiError(409, 'You already reviewed this product');

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: { userId, productId, rating: input.rating, comment: input.comment },
      });

      // Recompute aggregate rating
      const agg = await tx.review.aggregate({
        where: { productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          rating: agg._avg.rating ?? 0,
          numReviews: agg._count.rating,
        },
      });

      return created;
    });

    return review;
  }

  static async listForProduct(productId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { productId },
        include: { user: { select: { id: true, name: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.review.count({ where: { productId } }),
    ]);
    return {
      reviews,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  static async delete(userId: string, reviewId: string) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new ApiError(404, 'Review not found');
    if (review.userId !== userId) throw new ApiError(403, 'Not allowed');

    await prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });

      const agg = await tx.review.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: review.productId },
        data: {
          rating: agg._avg.rating ?? 0,
          numReviews: agg._count.rating,
        },
      });
    });
  }
}