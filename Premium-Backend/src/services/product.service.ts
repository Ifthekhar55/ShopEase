import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { slugify } from '../utils/slugify';
import {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
} from '../validators/product.validator';

const MAX_IMAGES = 8;

/** Slug that is unique even if two products share a name (or the name has no latin letters). */
async function uniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || `product-${Date.now().toString(36)}`;
  let slug = base;
  let n = 1;
  while (await prisma.product.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } })) {
    slug = `${base}-${++n}`;
  }
  return slug;
}

export class ProductService {
  static async create(input: CreateProductInput, imageUrls: string[]) {
    const skuTaken = await prisma.product.findUnique({ where: { sku: input.sku }, select: { id: true } });
    if (skuTaken) throw new ApiError(409, 'A product with this SKU already exists');

    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw new ApiError(404, 'Category not found');
    if (imageUrls.length > MAX_IMAGES) throw new ApiError(400, `A product can have at most ${MAX_IMAGES} images`);

    return prisma.product.create({
      data: {
        name: input.name,
        slug: await uniqueSlug(input.name),
        description: input.description,
        price: input.price,
        discountPrice: input.discountPrice ?? null,
        stock: input.stock,
        sku: input.sku,
        categoryId: input.categoryId,
        model3DUrl: input.model3DUrl ?? null,
        model3DPoster: input.model3DPoster ?? null,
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

  static async update(id: string, input: UpdateProductInput, newImageUrls: string[] = []) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new ApiError(404, 'Product not found');

    const { existingImages, ...fields } = input;
    const data: Record<string, unknown> = { ...fields };

    // Keep the same URL (and therefore the same storefront links) unless the name actually changed.
    if (fields.name && fields.name !== product.name) data.slug = await uniqueSlug(fields.name, id);

    if (fields.sku && fields.sku !== product.sku) {
      const taken = await prisma.product.findFirst({ where: { sku: fields.sku, id: { not: id } }, select: { id: true } });
      if (taken) throw new ApiError(409, 'A product with this SKU already exists');
    }
    if (fields.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: fields.categoryId }, select: { id: true } });
      if (!category) throw new ApiError(404, 'Category not found');
    }

    // The discount must stay below the price after this update.
    const price = fields.price ?? Number(product.price);
    const discount = fields.discountPrice === undefined ? (product.discountPrice != null ? Number(product.discountPrice) : null) : fields.discountPrice;
    if (discount != null && discount >= price) {
      throw new ApiError(400, 'Discount price must be lower than the regular price');
    }

    // Images: `existingImages` is the list of current images to keep (order preserved); new uploads are appended.
    if (existingImages !== undefined || newImageUrls.length > 0) {
      const keep = (existingImages ?? product.images).filter((url) => product.images.includes(url));
      const images = [...keep, ...newImageUrls];
      if (images.length > MAX_IMAGES) throw new ApiError(400, `A product can have at most ${MAX_IMAGES} images`);
      data.images = images;
    }

    return prisma.product.update({ where: { id }, data, include: { category: true } });
  }

  static async delete(id: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new ApiError(404, 'Product not found');
    await prisma.product.update({ where: { id }, data: { isActive: false } });
  }
}