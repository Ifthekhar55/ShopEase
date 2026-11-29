import prisma from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { AddToCartInput } from '../validators/cart.validator';

export class CartService {
  /** Get or create the user's single cart, with items populated */
  static async getOrCreateCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                price: true,
                discountPrice: true,
                images: true,
                stock: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  price: true,
                  discountPrice: true,
                  images: true,
                  stock: true,
                  isActive: true,
                },
              },
            },
          },
        },
      });
    }

    return this.withTotals(cart);
  }

  /** Compute subtotal, itemCount on top of the cart object */
  private static withTotals(cart: any) {
    const items = cart.items.map((item: any) => {
      const unitPrice = Number(item.product.discountPrice ?? item.product.price);
      return {
        ...item,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    });

    const subtotal = items.reduce((sum: number, i: any) => sum + i.lineTotal, 0);
    const itemCount = items.reduce((sum: number, i: any) => sum + i.quantity, 0);

    return { ...cart, items, subtotal, itemCount };
  }

  static async addItem(userId: string, input: AddToCartInput) {
    const product = await prisma.product.findUnique({
      where: { id: input.productId },
    });
    if (!product || !product.isActive) throw new ApiError(404, 'Product not found');
    if (product.stock < input.quantity) {
      throw new ApiError(400, `Only ${product.stock} items in stock`);
    }

    const cart = await this.getOrCreateCart(userId);

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId: input.productId },
      },
    });

    const finalQty = (existingItem?.quantity ?? 0) + input.quantity;
    if (finalQty > product.stock) {
      throw new ApiError(400, `Only ${product.stock} items in stock`);
    }

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: finalQty },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: input.productId,
          quantity: input.quantity,
          price: product.discountPrice ?? product.price,
        },
      });
    }

    return this.getOrCreateCart(userId);
  }

  static async updateItem(userId: string, cartItemId: string, quantity: number) {
    const cart = await this.getOrCreateCart(userId);

    const item = await prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
      include: { product: true },
    });
    if (!item) throw new ApiError(404, 'Cart item not found');

    if (quantity > item.product.stock) {
      throw new ApiError(400, `Only ${item.product.stock} items in stock`);
    }

    await prisma.cartItem.update({
      where: { id: cartItemId },
      data: { quantity },
    });

    return this.getOrCreateCart(userId);
  }

  static async removeItem(userId: string, cartItemId: string) {
    const cart = await this.getOrCreateCart(userId);

    const item = await prisma.cartItem.findFirst({
      where: { id: cartItemId, cartId: cart.id },
    });
    if (!item) throw new ApiError(404, 'Cart item not found');

    await prisma.cartItem.delete({ where: { id: cartItemId } });
    return this.getOrCreateCart(userId);
  }

  static async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getOrCreateCart(userId);
  }
}