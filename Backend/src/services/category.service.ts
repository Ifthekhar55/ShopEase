import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { slugify } from '../utils/slugify';
import { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validator';

export class CategoryService {
  static async create(input: CreateCategoryInput, imageUrl?: string) {
    const slug = slugify(input.name);
    const exists = await prisma.category.findUnique({ where: { slug } });
    if (exists) throw new ApiError(409, 'Category with this name already exists');

    return prisma.category.create({
      data: {
        name: input.name,
        slug,
        description: input.description,
        parentId: input.parentId,
        isActive: input.isActive ?? true,
        image: imageUrl,
      },
    });
  }

  static async findAll() {
    return prisma.category.findMany({
      where: { isActive: true },
      include: { children: true, _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
  }

  static async findBySlug(slug: string) {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: { children: true, _count: { select: { products: true } } },
    });
    if (!category) throw new ApiError(404, 'Category not found');
    return category;
  }

  static async update(id: string, input: UpdateCategoryInput, imageUrl?: string) {
    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) throw new ApiError(404, 'Category not found');

    const data: any = { ...input };
    if (input.name) data.slug = slugify(input.name);
    if (imageUrl) data.image = imageUrl;

    return prisma.category.update({ where: { id }, data });
  }

  static async delete(id: string) {
    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw new ApiError(404, 'Category not found');
    if (category._count.products > 0) {
      throw new ApiError(400, 'Cannot delete category with existing products');
    }
    await prisma.category.delete({ where: { id } });
  }
}