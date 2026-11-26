import { Global, Logger, Module } from '@nestjs/common';
import { ManualPaymentProvider } from './manual.provider.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment-provider.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

/** Picks the provider from PAYMENT_PROVIDER. Only `manual` exists until a gateway account is ready. */
export function createPaymentProvider(name = process.env.PAYMENT_PROVIDER ?? 'manual'): PaymentProvider {
  switch (name) {
    case 'manual':
      return new ManualPaymentProvider();
    default:
      throw new Error(
        `PAYMENT_PROVIDER "${name}" is not available yet. Use "manual" (see src/payments/gateway-stubs.ts).`,
      );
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
