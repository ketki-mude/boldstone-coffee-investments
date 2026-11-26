import { Body, Controller, Headers, HttpCode, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PaymentsService } from './payments.service.js';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /**
   * Gateway callbacks land here. The provider verifies the signature before anything changes.
   * (The manual provider rejects webhooks: staff confirm manual payments in the back office.)
   */
  @Post('webhooks/:provider')
  @HttpCode(200)
  webhook(
    @Param('provider') provider: string,
    @Body() payload: unknown,
    @Headers('verif-hash') flutterwaveSignature?: string,
    @Headers('x-signature') genericSignature?: string,
  ) {
    return this.payments.handleWebhook(provider, payload, flutterwaveSignature ?? genericSignature);
  }
}
