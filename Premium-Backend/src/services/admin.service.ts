import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { EmailService } from './email.service';
import { AdminOrderQuery, AdminProductQuery, AdminUserQuery } from '../validators/admin.validator';

type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export const LOW_STOCK_THRESHOLD = 5;
const DAY = 24 * 60 * 60 * 1000;
const DHAKA_OFFSET = 6 * 60 * 60 * 1000; // Bangladesh is UTC+6 with no daylight saving

/** Revenue counts paid orders that haven't been cancelled. */
const REVENUE_WHERE: Prisma.OrderWhereInput = { paymentStatus: 'PAID', status: { not: 'CANCELLED' } };

const num = (v: Prisma.Decimal | number | null | undefined) => Number(v ?? 0);
const trend = (current: number, previous: number) => (previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null);
const dhakaDay = (d: Date) => new Date(d.getTime() + DHAKA_OFFSET).toISOString().slice(0, 10);

const pagination = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
  hasNext: page * limit < total,
  hasPrev: page > 1,
});

/** Statuses an order may move to from its current one. Cancelling is only possible before it ships. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CANCELLED'],
  CONFIRMED: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export class AdminService {
  /* ------------------------------ Dashboard ------------------------------ */

  static async stats() {
    const now = new Date();
    const since30 = new Date(now.getTime() - 30 * DAY);
    const since60 = new Date(now.getTime() - 60 * DAY);

    const sum = (where: Prisma.OrderWhereInput) => prisma.order.aggregate({ _sum: { totalAmount: true }, _count: true, where });

    const [
      revenueAll,
      revenueCur,
      revenuePrev,
      customers,
      customersCur,
      customersPrev,
      activeProducts,
      lowStockCount,
      outOfStockCount,
      statusGroups,
      paidRecent,
      topGroups,
      recentOrders,
      lowStockProducts,
    ] = await Promise.all([
      sum(REVENUE_WHERE),
      sum({ ...REVENUE_WHERE, paidAt: { gte: since30 } }),
      sum({ ...REVENUE_WHERE, paidAt: { gte: since60, lt: since30 } }),
      prisma.user.count({ where: { role: 'USER' } }),
      prisma.user.count({ where: { role: 'USER', createdAt: { gte: since30 } } }),
      prisma.user.count({ where: { role: 'USER', createdAt: { gte: since60, lt: since30 } } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true, stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } }),
      prisma.product.count({ where: { isActive: true, stock: 0 } }),
      prisma.order.groupBy({ by: ['status'], _count: true }),
      prisma.order.findMany({
        where: { ...REVENUE_WHERE, paidAt: { gte: since30 } },
        select: { paidAt: true, totalAmount: true },
      }),
      prisma.orderItem.groupBy({
        by: ['productId'],
        where: { order: REVENUE_WHERE },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          createdAt: true,
          shippingName: true,
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.product.findMany({
        where: { isActive: true, stock: { lte: LOW_STOCK_THRESHOLD } },
        orderBy: { stock: 'asc' },
        take: 6,
        select: { id: true, name: true, sku: true, stock: true, images: true },
      }),
    ]);

    // Revenue per day for the last 30 days (days without sales are zero, not missing).
    const buckets = new Map<string, { revenue: number; orders: number }>();
    for (let i = 29; i >= 0; i--) buckets.set(dhakaDay(new Date(now.getTime() - i * DAY)), { revenue: 0, orders: 0 });
    for (const o of paidRecent) {
      if (!o.paidAt) continue;
      const b = buckets.get(dhakaDay(o.paidAt));
      if (b) {
        b.revenue += num(o.totalAmount);
        b.orders += 1;
      }
    }

    const topProductsRaw = await prisma.product.findMany({
      where: { id: { in: topGroups.map((g) => g.productId) } },
      select: { id: true, name: true, slug: true, images: true, price: true, discountPrice: true },
    });
    const topProducts = topGroups
      .map((g) => {
        const p = topProductsRaw.find((x) => x.id === g.productId);
        return p
          ? { id: p.id, name: p.name, image: p.images[0] ?? null, price: num(p.discountPrice ?? p.price), unitsSold: g._sum.quantity ?? 0 }
          : null;
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const ordersByStatus: Record<string, number> = { PENDING: 0, CONFIRMED: 0, PROCESSING: 0, SHIPPED: 0, DELIVERED: 0, CANCELLED: 0 };
    for (const g of statusGroups) ordersByStatus[g.status] = g._count;

    const revenue30 = num(revenueCur._sum.totalAmount);
    const orders30 = revenueCur._count;

    return {
      // Totals
      revenue: num(revenueAll._sum.totalAmount),
      orders: revenueAll._count,
      products: activeProducts,
      users: customers,
      // Last 30 days vs the 30 before (percent change, null when there is nothing to compare to)
      last30Days: {
        revenue: revenue30,
        orders: orders30,
        customers: customersCur,
        revenueTrend: trend(revenue30, num(revenuePrev._sum.totalAmount)),
        ordersTrend: trend(orders30, revenuePrev._count),
        customersTrend: trend(customersCur, customersPrev),
      },
      toFulfil: ordersByStatus.CONFIRMED + ordersByStatus.PROCESSING,
      lowStock: lowStockCount,
      outOfStock: outOfStockCount,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      revenueByDay: [...buckets].map(([date, v]) => ({ date, ...v })),
      ordersByStatus,
      topProducts,
      recentOrders: recentOrders.map((o) => ({ ...o, totalAmount: num(o.totalAmount) })),
      lowStockProducts,
    };
  }

  /* -------------------------------- Orders -------------------------------- */

  static async listOrders(q: AdminOrderQuery) {
    const base: Prisma.OrderWhereInput = {};
    if (q.paymentStatus) base.paymentStatus = q.paymentStatus;
    if (q.search) {
      base.OR = [
        { orderNumber: { contains: q.search, mode: 'insensitive' } },
        { shippingName: { contains: q.search, mode: 'insensitive' } },
        { shippingPhone: { contains: q.search } },
        { user: { email: { contains: q.search, mode: 'insensitive' } } },
        { user: { name: { contains: q.search, mode: 'insensitive' } } },
      ];
    }
    const where: Prisma.OrderWhereInput = q.status ? { ...base, status: q.status } : base;

    const [orders, total, groups] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: true,
        },
      }),
      prisma.order.count({ where }),
      // Tab counts ignore the status filter so every tab shows its own total.
      prisma.order.groupBy({ by: ['status'], where: base, _count: true }),
    ]);

    const counts: Record<string, number> = { ALL: 0, PENDING: 0, CONFIRMED: 0, PROCESSING: 0, SHIPPED: 0, DELIVERED: 0, CANCELLED: 0 };
    for (const g of groups) {
      counts[g.status] = g._count;
      counts.ALL += g._count;
    }

    return { orders, counts, pagination: pagination(q.page, q.limit, total) };
  }

  static async getOrder(id: string) {
    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true, user: { select: { id: true, name: true, email: true, phone: true } } },
    });
    if (!order) throw new ApiError(404, 'Order not found');
    return order;
  }

  /**
   * Moves an order forward (or cancels it). Rules:
   * - unpaid orders can only be cancelled (we don't fulfil what isn't paid for)
   * - nothing moves backwards; delivered / cancelled orders are final
   * - cancelling a paid order puts its items back in stock (refunds are done in the SSLCommerz dashboard)
   */
  static async updateOrderStatus(id: string, next: OrderStatus) {
    const order = await prisma.order.findUnique({ where: { id }, include: { items: true, user: { select: { email: true, name: true } } } });
    if (!order) throw new ApiError(404, 'Order not found');

    const current = order.status as OrderStatus;
    if (current === next) return this.getOrder(id);
    if (!NEXT_STATUSES[current].includes(next)) {
      throw new ApiError(400, `An order that is ${current.toLowerCase()} can't be moved to ${next.toLowerCase()}`);
    }
    if (next !== 'CANCELLED' && order.paymentStatus !== 'PAID') {
      throw new ApiError(400, "This order hasn't been paid yet, so it can only be cancelled");
    }

    const restock = next === 'CANCELLED' && order.paymentStatus === 'PAID';

    await prisma.$transaction(async (tx) => {
      // Guard against two admins acting at once: only update if the status is still what we read.
      const { count } = await tx.order.updateMany({ where: { id, status: current }, data: { status: next } });
      if (count === 0) throw new ApiError(409, 'This order was just updated by someone else. Refresh and try again.');

      if (restock) {
        for (const item of order.items) {
          await tx.product.updateMany({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        }
      }
    });

    if (order.user?.email && (next === 'SHIPPED' || next === 'DELIVERED' || next === 'CANCELLED')) {
      EmailService.sendOrderStatusEmail({ to: order.user.email, name: order.user.name, orderNumber: order.orderNumber, status: next }).catch((e) =>
        console.error('Order status email failed:', e)
      );
    }

    return this.getOrder(id);
  }

  /* ------------------------------- Products ------------------------------- */

  static async listProducts(q: AdminProductQuery) {
    const where: Prisma.ProductWhereInput = {};
    if (q.search) {
      where.OR = [
        { name: { contains: q.search, mode: 'insensitive' } },
        { sku: { contains: q.search, mode: 'insensitive' } },
      ];
    }
    if (q.categoryId) where.categoryId = q.categoryId;
    if (q.status === 'active') where.isActive = true;
    if (q.status === 'archived') where.isActive = false;
    if (q.status === 'low') Object.assign(where, { isActive: true, stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } });
    if (q.status === 'out') Object.assign(where, { isActive: true, stock: 0 });

    const orderBy: Prisma.ProductOrderByWithRelationInput = {
      newest: { createdAt: 'desc' as const },
      name: { name: 'asc' as const },
      price_asc: { price: 'asc' as const },
      price_desc: { price: 'desc' as const },
      stock_asc: { stock: 'asc' as const },
    }[q.sort];

    const [products, total, active, archived, low, out] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      prisma.product.count({ where }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: false } }),
      prisma.product.count({ where: { isActive: true, stock: { gt: 0, lte: LOW_STOCK_THRESHOLD } } }),
      prisma.product.count({ where: { isActive: true, stock: 0 } }),
    ]);

    return {
      products,
      counts: { all: active + archived, active, archived, low, out },
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      pagination: pagination(q.page, q.limit, total),
    };
  }

  /* ------------------------------- Customers ------------------------------ */

  static async listUsers(q: AdminUserQuery) {
    const where: Prisma.UserWhereInput = {};
    if (q.role) where.role = q.role;
    if (q.search) {
      where.OR = [
        { name: { contains: q.search, mode: 'insensitive' } },
        { email: { contains: q.search, mode: 'insensitive' } },
        { phone: { contains: q.search } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatar: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    const spent = await prisma.order.groupBy({
      by: ['userId'],
      where: { ...REVENUE_WHERE, userId: { in: users.map((u) => u.id) } },
      _sum: { totalAmount: true },
    });
    const spentBy = new Map(spent.map((s) => [s.userId, num(s._sum.totalAmount)]));

    return {
      users: users.map(({ _count, ...u }) => ({ ...u, orderCount: _count.orders, totalSpent: spentBy.get(u.id) ?? 0 })),
      pagination: pagination(q.page, q.limit, total),
    };
  }

  static async setUserActive(actingAdminId: string, userId: string, isActive: boolean) {
    if (actingAdminId === userId) throw new ApiError(400, "You can't change your own account status");
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!user) throw new ApiError(404, 'User not found');
    if (user.role === 'ADMIN') throw new ApiError(403, "Admin accounts can't be deactivated here");

    return prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: { id: true, name: true, email: true, isActive: true },
    });
  }
}
