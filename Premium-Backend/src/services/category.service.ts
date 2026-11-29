import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { slugify } from '../utils/slugify';
import { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validator';

async function uniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || `category-${Date.now().toString(36)}`;
  let slug = base;
  let n = 1;
  while (await prisma.category.findFirst({ where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) }, select: { id: true } })) {
    slug = `${base}-${++n}`;
  }
  return slug;
}

export class CategoryService {
  static async create(input: CreateCategoryInput, imageUrl?: string) {
    const exists = await prisma.category.findFirst({ where: { name: { equals: input.name, mode: 'insensitive' } } });
    if (exists) throw new ApiError(409, 'Category with this name already exists');

    if (input.parentId) {
      const parent = await prisma.category.findUnique({ where: { id: input.parentId } });
      if (!parent) throw new ApiError(404, 'Parent category not found');
    }

    return prisma.category.create({
      data: {
        name: input.name,
        slug: await uniqueSlug(input.name),
        description: input.description || null,
        parentId: input.parentId ?? null,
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

  /** Admin view: includes inactive categories and counts every product (active or archived). */
  static async findAllForAdmin() {
    return prisma.category.findMany({
      include: {
        parent: { select: { id: true, name: true } },
        _count: { select: { products: true, children: true } },
      },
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

    const data: Record<string, unknown> = { ...input };
    if (input.name && input.name !== category.name) {
      const dup = await prisma.category.findFirst({
        where: { name: { equals: input.name, mode: 'insensitive' }, id: { not: id } },
        select: { id: true },
      });
      if (dup) throw new ApiError(409, 'Category with this name already exists');
      data.slug = await uniqueSlug(input.name, id);
    }

    if (input.parentId) {
      if (input.parentId === id) throw new ApiError(400, 'A category cannot be its own parent');
      const parent = await prisma.category.findUnique({ where: { id: input.parentId } });
      if (!parent) throw new ApiError(404, 'Parent category not found');
      if (parent.parentId === id) throw new ApiError(400, 'A category cannot be placed under its own child');
    }
    if (imageUrl) data.image = imageUrl;

    return prisma.category.update({ where: { id }, data });
  }

  static async delete(id: string) {
    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true, children: true } } },
    });
    if (!category) throw new ApiError(404, 'Category not found');
    if (category._count.products > 0) {
      throw new ApiError(400, 'Cannot delete a category that still has products. Move or remove them first.');
    }
    if (category._count.children > 0) {
      throw new ApiError(400, 'Cannot delete a category that has sub-categories.');
    }
    await prisma.category.delete({ where: { id } });
  }
}
