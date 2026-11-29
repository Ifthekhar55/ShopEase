declare module 'sslcommerz-lts' {
  interface PaymentInitResponse {
    status?: string;
    failedreason?: string;
    GatewayPageURL?: string;
  }

  interface PaymentValidationResponse {
    status: string;
    tran_id: string;
    amount?: string;
    currency?: string;
    currency_type?: string;
    currency_amount?: string;
    bank_tran_id?: string;
    card_type?: string;
  }

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, live?: boolean);
    init(data: Record<string, string | number>): Promise<PaymentInitResponse>;
    validate(data: { val_id: string }): Promise<PaymentValidationResponse>;
  }
}
