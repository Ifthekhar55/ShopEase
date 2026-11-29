import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { CheckoutInput } from '../validators/order.validator';
import { PaymentService } from './payment.service';
import { EmailService } from './email.service';

export class OrderService {
  /**
   * Create an order from the user's cart.
   * Returns order + GatewayPageURL for payment.
   *
   * The cart is intentionally NOT cleared here: if the customer cancels or the
   * payment fails they can simply try again. It is cleared once payment succeeds.
   */
  static async checkout(userId: string, input: CheckoutInput) {
    const [cart, user] = await Promise.all([
      prisma.cart.findUnique({
        where: { userId },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  price: true,
                  discountPrice: true,
                  stock: true,
                  images: true,
                  isActive: true,
                },
              },
            },
          },
        },
      }),
      prisma.user.findUnique({ where: { id: userId }, select: { email: true } }),
    ]);

    if (!cart || cart.items.length === 0) {
      throw new ApiError(400, 'Your cart is empty');
    }
    if (!user) throw new ApiError(401, 'User not found');

    // Validate availability and compute totals from CURRENT prices (never trust the client).
    let subtotal = 0;
    for (const item of cart.items) {
      if (!item.product.isActive) {
        throw new ApiError(400, `${item.product.name} is no longer available. Remove it from your cart to continue.`);
      }
      if (item.product.stock < item.quantity) {
        throw new ApiError(
          400,
          item.product.stock === 0
            ? `${item.product.name} is out of stock. Remove it from your cart to continue.`
            : `Only ${item.product.stock} of ${item.product.name} left in stock. Reduce the quantity to continue.`
        );
      }
      const unitPrice = Number(item.product.discountPrice ?? item.product.price);
      subtotal += unitPrice * item.quantity;
    }
    subtotal = Math.round(subtotal * 100) / 100;

    const shippingFee = 0; // free shipping for now
    const totalAmount = subtotal + shippingFee;

    const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0')}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId,
        status: 'PENDING',
        paymentStatus: 'PENDING',
        shippingName: input.shippingName,
        shippingPhone: input.shippingPhone,
        shippingStreet: input.shippingStreet,
        shippingCity: input.shippingCity,
        shippingState: input.shippingState,
        shippingPostal: input.shippingPostal,
        shippingCountry: input.shippingCountry,
        subtotal,
        shippingFee,
        totalAmount,
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            name: item.product.name,
            price: item.product.discountPrice ?? item.product.price,
            quantity: item.quantity,
            image: item.product.images[0] || null,
          })),
        },
      },
      include: { items: true },
    });

    let gatewayUrl: string;
    try {
      gatewayUrl = await PaymentService.initSession({
        orderId: order.id,
        orderNumber: order.orderNumber,
        amount: totalAmount,
        customer: {
          name: input.shippingName,
          email: user.email,
          phone: input.shippingPhone,
          address: input.shippingStreet,
          city: input.shippingCity,
          state: input.shippingState,
          postcode: input.shippingPostal,
          country: input.shippingCountry,
        },
      });
    } catch (err) {
      // Don't leave an orphaned PENDING order behind when the gateway is unreachable.
      await prisma.order
        .update({ where: { id: order.id }, data: { status: 'CANCELLED', paymentStatus: 'FAILED' } })
        .catch(() => {});
      throw err;
    }

    return { order, gatewayUrl };
  }

  /**
   * Handle payment success (browser redirect and IPN both land here).
   * Validates the payment with SSLCommerz before confirming, and is safe to call
   * concurrently / repeatedly: only the first caller that flips the order to PAID
   * decrements stock and clears the cart.
   */
  static async handleSuccess(val_id: string, tran_id: string) {
    if (!val_id || !tran_id) throw new ApiError(400, 'Missing payment reference');

    // 1. Validate payment with SSLCommerz
    const validation = await PaymentService.validatePayment(val_id);

    if (validation.status !== 'VALID' && validation.status !== 'VALIDATED') {
      throw new ApiError(400, `Payment validation failed: ${validation.status}`);
    }
    if (validation.tran_id !== tran_id) {
      throw new ApiError(400, 'Transaction ID mismatch');
    }

    // 2. Find the order
    const order = await prisma.order.findUnique({
      where: { id: tran_id },
      include: { items: true },
    });
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.paymentStatus === 'PAID') return order; // already processed

    // 3. The amount paid must match what we asked for.
    const paid = Number(validation.currency_amount ?? validation.amount);
    const currency = validation.currency_type ?? validation.currency ?? 'BDT';
    if (currency !== 'BDT' || !Number.isFinite(paid) || Math.abs(paid - Number(order.totalAmount)) > 0.01) {
      console.error(`Payment amount mismatch for order ${order.id}: paid ${paid} ${currency}, expected ${order.totalAmount}`);
      throw new ApiError(400, 'Payment amount does not match the order total');
    }

    // 4. Atomically claim the order, then decrement stock and clear purchased cart lines.
    const claimed = await prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id: order.id, paymentStatus: { not: 'PAID' } },
        data: {
          paymentStatus: 'PAID',
          status: 'CONFIRMED',
          transactionId: validation.bank_tran_id || val_id,
          paymentMethod: validation.card_type || 'SSLCommerz',
          paidAt: new Date(),
        },
      });
      if (count === 0) return false; // a concurrent callback already handled it

      for (const item of order.items) {
        const { count: decremented } = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (decremented === 0) {
          // Sold out between checkout and payment. The customer has paid, so keep the order
          // and flag it for the shop owner rather than dropping the payment.
          console.warn(`Oversold: product ${item.productId} for order ${order.orderNumber}`);
          await tx.product.updateMany({ where: { id: item.productId }, data: { stock: 0 } });
        }
      }

      const cart = await tx.cart.findUnique({ where: { userId: order.userId } });
      if (cart) {
        await tx.cartItem.deleteMany({
          where: { cartId: cart.id, productId: { in: order.items.map((i) => i.productId) } },
        });
      }
      return true;
    });

    const updated = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });

    // 5. Send confirmation email once (fire-and-forget)
    if (claimed) {
      prisma.user
        .findUnique({ where: { id: order.userId }, select: { email: true, name: true } })
        .then((user) => {
          if (!user?.email) return;
          return EmailService.sendOrderConfirmation({
            to: user.email,
            name: user.name,
            orderNumber: order.orderNumber,
            totalAmount: Number(order.totalAmount),
            items: order.items.map((i) => ({
              name: i.name,
              quantity: i.quantity,
              price: Number(i.price),
            })),
          });
        })
        .catch((e) => console.error('Order confirmation email failed:', e));
    }

    return updated;
  }

  /** Mark an unpaid order as failed/cancelled. Never touches an order that is already paid. */
  private static async closeUnpaid(tran_id: string, paymentStatus: 'FAILED') {
    if (!tran_id) return;
    await prisma.order.updateMany({
      where: { id: tran_id, paymentStatus: 'PENDING' },
      data: { paymentStatus, status: 'CANCELLED' },
    });
  }

  static async handleFail(tran_id: string) {
    await this.closeUnpaid(tran_id, 'FAILED');
  }

  static async handleCancel(tran_id: string) {
    await this.closeUnpaid(tran_id, 'FAILED');
  }

  /** Get user's order history. */
  static async getUserOrders(userId: string) {
    return prisma.order.findMany({
      where: { userId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Get single order (user can only see own). */
  static async getOrderById(userId: string, orderId: string) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });
    if (!order) throw new ApiError(404, 'Order not found');
    return order;
  }
}
