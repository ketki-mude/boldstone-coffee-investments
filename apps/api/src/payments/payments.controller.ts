import { Controller, Headers, HttpCode, Param, Post, Req, type RawBodyRequest } from '@nestjs/common';
import { ApiExcludeEndpoint, ApiTags } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { PaymentsService } from './payments.service.js';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  /**
   * Gateway callbacks land here. The provider verifies the signature against the raw body
   * before anything changes. (The manual provider rejects webhooks.)
   */
  @Post('webhooks/:provider')
  @HttpCode(200)
  @ApiExcludeEndpoint()
  webhook(
    @Param('provider') provider: string,
    @Req() req: RawBodyRequest<FastifyRequest>,
    @Headers('stripe-signature') signature?: string,
  ) {
    return this.payments.handleWebhook(provider, req.rawBody, signature);
  }
}
