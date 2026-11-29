import SSLCommerzPayment from 'sslcommerz-lts';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const store_id = env.SSLCOMMERZ_STORE_ID;
const store_passwd = env.SSLCOMMERZ_STORE_PASSWORD;
const is_live = env.SSLCOMMERZ_IS_LIVE;

const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);

export interface PaymentCustomer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
}

export class PaymentService {
  /**
   * Initialize an SSLCommerz payment session.
   * Returns GatewayPageURL to redirect the customer.
   */
  static async initSession(params: {
    orderId: string;
    orderNumber: string;
    amount: number;
    customer: PaymentCustomer;
  }): Promise<string> {
    if (!store_id || !store_passwd) {
      throw new ApiError(503, 'Online payment is not configured yet. Please try again later.');
    }

    const { orderId, orderNumber, amount, customer } = params;

    // SSLCommerz POSTs back to the API, NOT to the frontend, so these use API_URL.
    const callbackBase = `${env.API_URL}/api/orders/callback`;

    const data = {
      total_amount: amount,
      currency: 'BDT',
      tran_id: orderId, // unique per transaction
      success_url: `${callbackBase}/success`,
      fail_url: `${callbackBase}/fail`,
      cancel_url: `${callbackBase}/cancel`,
      ipn_url: `${callbackBase}/ipn`,
      shipping_method: 'Courier',
      product_name: `Order ${orderNumber}`,
      product_category: 'Ecommerce',
      product_profile: 'general',
      cus_name: customer.name,
      cus_email: customer.email,
      cus_phone: customer.phone,
      cus_add1: customer.address,
      cus_city: customer.city,
      cus_state: customer.state,
      cus_postcode: customer.postcode,
      cus_country: customer.country,
      ship_name: customer.name,
      ship_add1: customer.address,
      ship_city: customer.city,
      ship_state: customer.state,
      ship_postcode: customer.postcode,
      ship_country: customer.country,
    };

    let apiResponse;
    try {
      apiResponse = await sslcz.init(data);
    } catch (err) {
      console.error('SSLCommerz init error:', err);
      throw new ApiError(502, 'Could not reach the payment provider. Please try again.');
    }

    if (!apiResponse?.GatewayPageURL) {
      console.error('SSLCommerz init rejected:', apiResponse?.failedreason ?? apiResponse);
      throw new ApiError(502, 'The payment provider could not start your payment. Please try again.');
    }

    return apiResponse.GatewayPageURL;
  }

  /**
   * Validate a payment using SSLCommerz Validation API.
   * ALWAYS call this before marking an order as paid.
   */
  static async validatePayment(val_id: string) {
    const validation = await sslcz.validate({ val_id });

    if (!validation) {
      throw new ApiError(502, 'Payment validation failed');
    }

    return validation;
  }
}
