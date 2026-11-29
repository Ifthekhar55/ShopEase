/**
 * Seeds demo data. Safe to run repeatedly: it only creates what is missing and
 * never overwrites rows that already exist (so it won't clobber your real catalogue).
 *
 *   npm run prisma:seed
 *
 * To also create an admin account, set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars)
 * in your environment first. No default admin is ever created.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/prisma';

const categories = [
  { name: 'Electronics', slug: 'electronics', description: 'Audio, wearables and everyday tech.' },
  { name: 'Fashion', slug: 'fashion', description: 'Footwear and wardrobe staples.' },
  { name: 'Home & Living', slug: 'home-living', description: 'Furniture and lighting for every room.' },
  { name: 'Gaming', slug: 'gaming', description: 'Consoles and accessories.' },
];

// Prices are in BDT. Images are the Unsplash photos already used by the original storefront.
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=85`;

const products = [
  { sku: 'ELEC-APP-001', name: 'AirPods Pro (2nd Gen)', category: 'electronics', price: 32900, discountPrice: 28900, stock: 25, featured: true,
    image: 'photo-1606220945770-b5b6c2c55bf5', description: 'Immersive audio, active noise cancellation and a comfortable fit for everyday listening.' },
  { sku: 'ELEC-WTC-002', name: 'Smart Watch Series 10', category: 'electronics', price: 58000, discountPrice: 49900, stock: 12, featured: true,
    image: 'photo-1546868871-7041f2a55e3f', description: 'Keep your day on track with a sleek smart watch and helpful health features.' },
  { sku: 'ELEC-HPH-003', name: 'Studio Headphones', category: 'electronics', price: 17900, discountPrice: 12900, stock: 30, featured: false,
    image: 'photo-1505740420928-5e560c06d30e', description: 'Detailed sound and plush ear cushions for music and work.' },
  { sku: 'FASH-SNK-004', name: 'Classic White Sneakers', category: 'fashion', price: 6490, discountPrice: 4590, stock: 40, featured: true,
    image: 'photo-1542291026-7eec264c27ff', description: 'A clean, versatile sneaker made for everyday comfort and style.' },
  { sku: 'FASH-HOD-005', name: 'Everyday Hoodie', category: 'fashion', price: 3490, discountPrice: 2590, stock: 60, featured: false,
    image: 'photo-1556821840-3a63f95609a7', description: 'A cozy, relaxed-fit hoodie with a timeless silhouette.' },
  { sku: 'HOME-CHR-006', name: 'Minimal Lounge Chair', category: 'home-living', price: 18900, discountPrice: 14900, stock: 8, featured: true,
    image: 'photo-1567538096630-e0c55bd6374c', description: 'A soft, modern accent chair to elevate your living space.' },
  { sku: 'HOME-LMP-007', name: 'Desk Lamp', category: 'home-living', price: 2490, discountPrice: 1790, stock: 50, featured: false,
    image: 'photo-1507473885765-e6ed057f782c', description: 'A warm, adjustable light for focused work or cozy evenings.' },
  { sku: 'GAME-PS5-008', name: 'PlayStation 5 Slim', category: 'gaming', price: 69900, discountPrice: 64900, stock: 5, featured: true,
    image: 'photo-1606813907291-d86efa9b94db', description: 'Explore next-generation gaming with immersive visuals and fast performance.' },
  { sku: 'GAME-CTL-009', name: 'Wireless Game Controller', category: 'gaming', price: 8900, discountPrice: null, stock: 35, featured: false,
    image: 'photo-1593305841991-05c297ba4575', description: 'Responsive triggers and a comfortable grip for long sessions.' },
];

const slugify = (t: string) =>
  t.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-').replace(/^-+|-+$/g, '');

async function main() {
  const catIds = new Map<string, string>();
  for (const c of categories) {
    const row = await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
    catIds.set(c.slug, row.id);
  }

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        sku: p.sku,
        name: p.name,
        slug: slugify(p.name),
        description: p.description,
        price: p.price,
        discountPrice: p.discountPrice ?? undefined,
        stock: p.stock,
        isFeatured: p.featured,
        images: [img(p.image)],
        categoryId: catIds.get(p.category)!,
      },
    });
  }
  console.log(`✅ Seeded ${categories.length} categories and ${products.length} products`);

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      console.log(`ℹ️  Admin ${email} already exists, left unchanged`);
    } else {
      await prisma.user.create({
        data: { name: 'Admin', email, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'ADMIN', emailVerified: true },
      });
      console.log(`✅ Created admin ${email}`);
    }
  } else {
    console.log('ℹ️  ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping admin creation');
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
