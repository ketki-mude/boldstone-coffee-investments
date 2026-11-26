import { NotImplementedException } from '@nestjs/common';
import type {
  PaymentIntentResult,
  PaymentOrderContext,
  PaymentProvider,
  SubscriptionChargeContext,
  WebhookResult,
} from './payment-provider.js';

/**
 * NOT REGISTERED YET — waiting for the company registration and a merchant account.
 *
 * Flutterwave (cards + MTN/Airtel mobile money in Uganda). To implement:
 *  - createPayment: create a hosted checkout or a mobile-money charge using our `reference`
 *    as the transaction reference; return the redirect link / "approve on your phone" instructions.
 *  - handleWebhook: verify the webhook signature header against FLUTTERWAVE_WEBHOOK_SECRET, then
 *    re-verify the transaction with Flutterwave's verify endpoint before returning SUCCEEDED.
 *  - chargeSavedMethod: charge the saved card token for renewals; for mobile money, send a new
 *    payment prompt (mobile money usually can't be debited without the customer approving).
 * Check Flutterwave's current API docs for exact endpoints and field names before coding.
 */
export class FlutterwavePaymentProvider implements PaymentProvider {
  readonly name = 'flutterwave';
  createPayment(_order: PaymentOrderContext): Promise<PaymentIntentResult> {
    throw new NotImplementedException('Flutterwave is not connected yet');
  }
  handleWebhook(_payload: unknown, _signature: string | undefined): Promise<WebhookResult> {
    throw new NotImplementedException('Flutterwave is not connected yet');
  }
  chargeSavedMethod(_sub: SubscriptionChargeContext, _order: PaymentOrderContext): Promise<PaymentIntentResult> {
    throw new NotImplementedException('Flutterwave is not connected yet');
  }
}

/**
 * NOT REGISTERED YET — Pesapal (cards + mobile money across East Africa). To implement:
 *  - createPayment: authenticate, register an IPN URL once, submit the order with our `reference`
 *    as the merchant reference, return the redirect URL.
 *  - handleWebhook: on IPN, look up the transaction status with Pesapal before trusting it.
 *  - chargeSavedMethod: use Pesapal's recurring/subscription option for cards; prompt for mobile money.
 * Check Pesapal's current API docs for exact endpoints and field names before coding.
 */
export class PesapalPaymentProvider implements PaymentProvider {
  readonly name = 'pesapal';
  createPayment(_order: PaymentOrderContext): Promise<PaymentIntentResult> {
    throw new NotImplementedException('Pesapal is not connected yet');
  }
  handleWebhook(_payload: unknown, _signature: string | undefined): Promise<WebhookResult> {
    throw new NotImplementedException('Pesapal is not connected yet');
  }
  chargeSavedMethod(_sub: SubscriptionChargeContext, _order: PaymentOrderContext): Promise<PaymentIntentResult> {
    throw new NotImplementedException('Pesapal is not connected yet');
  }
}
