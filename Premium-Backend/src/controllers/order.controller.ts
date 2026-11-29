import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { OrderService } from '../services/order.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { getRouteParam } from '../utils/routeParam';
import { primaryClientUrl } from '../config/env';

const redirectTo = (res: Response, path: 'order-success' | 'order-fail' | 'order-cancel', tran_id?: string) =>
  res.redirect(`${primaryClientUrl}/${path}${tran_id ? `?tran_id=${encodeURIComponent(tran_id)}` : ''}`);

export const checkout = asyncHandler(async (req: AuthRequest, res: Response) => {
  const result = await OrderService.checkout(req.user!.id, req.body);

  sendResponse(res, 201, 'Order created. Redirect to payment.', {
    order: result.order,
    gatewayUrl: result.gatewayUrl,
  });
});

/**
 * SSLCommerz success callback (POST, called via the customer's browser).
 * Always finishes by redirecting to the frontend, even when validation fails,
 * so the customer never lands on a raw JSON error.
 */
export const paymentSuccess = async (req: Request, res: Response) => {
  const { val_id, tran_id } = req.body ?? {};
  try {
    await OrderService.handleSuccess(val_id, tran_id);
    redirectTo(res, 'order-success', tran_id);
  } catch (err) {
    console.error('Payment success callback failed:', err);
    redirectTo(res, 'order-fail', tran_id);
  }
};

export const paymentFail = async (req: Request, res: Response) => {
  const { tran_id } = req.body ?? {};
  await OrderService.handleFail(tran_id).catch((e) => console.error('handleFail:', e));
  redirectTo(res, 'order-fail', tran_id);
};

export const paymentCancel = async (req: Request, res: Response) => {
  const { tran_id } = req.body ?? {};
  await OrderService.handleCancel(tran_id).catch((e) => console.error('handleCancel:', e));
  redirectTo(res, 'order-cancel', tran_id);
};

/**
 * IPN listener — server-to-server notification from SSLCommerz.
 * handleSuccess re-validates the payment itself, so the posted status is only a hint.
 */
export const paymentIpn = async (req: Request, res: Response) => {
  const { val_id, tran_id, status } = req.body ?? {};
  try {
    if (status === 'VALID' || status === 'VALIDATED') {
      await OrderService.handleSuccess(val_id, tran_id);
    }
    res.status(200).send('IPN received');
  } catch (err) {
    console.error('IPN handling failed:', err);
    res.status(500).send('IPN failed');
  }
};

export const getOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const orders = await OrderService.getUserOrders(req.user!.id);
  sendResponse(res, 200, 'Orders fetched', orders);
});

export const getOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await OrderService.getOrderById(req.user!.id, getRouteParam(req, 'id'));
  sendResponse(res, 200, 'Order fetched', order);
});
