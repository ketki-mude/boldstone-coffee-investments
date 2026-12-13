import { Global, Logger, Module } from '@nestjs/common';
import { ManualPaymentProvider } from './manual.provider.js';
import { StripePaymentProvider } from './stripe.provider.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment-provider.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

/** Picks the provider from PAYMENT_PROVIDER: `stripe` (cards) or `manual` (local development). */
export function createPaymentProvider(name = process.env.PAYMENT_PROVIDER ?? 'manual'): PaymentProvider {
  switch (name) {
    case 'manual':
      return new ManualPaymentProvider();
    case 'stripe': {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!secretKey || !webhookSecret) {
        throw new Error('PAYMENT_PROVIDER=stripe needs STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.');
      }
      return new StripePaymentProvider({ secretKey, webhookSecret });
    }
    default:
      throw new Error(`Unknown PAYMENT_PROVIDER "${name}". Use "stripe" or "manual".`);
  }
}

@Global()
@Module({
  controllers: [PaymentsController],
  providers: [
    {
      provide: PAYMENT_PROVIDER,
      useFactory: () => {
        const provider = createPaymentProvider();
        new Logger('Payments').log(`Payment provider: ${provider.name}`);
        return provider;
      },
    },
    PaymentsService,
  ],
  exports: [PAYMENT_PROVIDER, PaymentsService],
})
export class PaymentsModule {}
