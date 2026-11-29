import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { slugify } from '../utils/slugify';
import {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
} from '../validators/product.validator';

export class ProductService {
  static async create(input: CreateProductInput, imageUrls: string[]) {
    const slug = slugify(input.name);
    const exists = await prisma.product.findFirst({
      where: { OR: [{ slug }, { sku: input.sku }] },
    });
    if (exists) throw new ApiError(409, 'Product with this name or SKU already exists');

    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new ApiError(404, 'Category not found');

    return prisma.product.create({
      data: {
        name: input.name,
        slug,
        description: input.description,
        price: input.price,
        discountPrice: input.discountPrice,
        stock: input.stock,
        sku: input.sku,
        categoryId: input.categoryId,
        model3DUrl: input.model3DUrl,
        model3DPoster: input.model3DPoster,
        isFeatured: input.isFeatured ?? false,
        isActive: input.isActive ?? true,
        images: imageUrls,
      },
      include: { category: true },
    });
  }

  static async findAll(query: ProductQueryInput) {
    const { page, limit, search, category, minPrice, maxPrice, sort, featured } = query;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (category) where.category = { slug: category };
    if (featured !== undefined) where.isFeatured = featured;
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }

    const orderBy = {
      newest: { createdAt: 'desc' as const },
      price_asc: { price: 'asc' as const },
      price_desc: { price: 'desc' as const },
      rating: { rating: 'desc' as const },
    }[sort];

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  static async findBySlug(slug: string) {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        reviews: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
    if (!product || !product.isActive) throw new ApiError(404, 'Product not found');
    return product;
  }

  static async update(id: string, input: UpdateProductInput, imageUrls?: string[]) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new ApiError(404, 'Product not found');

    const data: any = { ...input };
    if (input.name) data.slug = slugify(input.name);
    if (imageUrls && imageUrls.length > 0) data.images = imageUrls;

    return prisma.product.update({
      where: { id },
      data,
      include: { category: true },
    });
  }

  static async delete(id: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new ApiError(404, 'Product not found');
    await prisma.product.update({ where: { id }, data: { isActive: false } });
  }
}