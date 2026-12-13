import { Body, Controller, HttpCode, Module, Post, Req } from '@nestjs/common';
import { ApiConflictResponse, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import type { OrderConfirmation } from '@boldstone/shared';
import { type AuthedRequest, bearerToken } from '../auth/guards.js';
import { SessionService } from '../auth/session.service.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { CheckoutDto } from './checkout.dto.js';
import { CheckoutService } from './checkout.service.js';
import { OrderActionsService } from './order-actions.service.js';
import { UnpaidOrdersService } from './unpaid-orders.service.js';

@ApiTags('Shop (B2C)')
@Controller('checkout')
export class CheckoutController {
  constructor(
    private readonly checkoutService: CheckoutService,
    private readonly sessions: SessionService,
  ) {}

  /** Guests and signed-in customers. A signed-in customer's session comes as a Bearer token. */
  @Post()
  @HttpCode(201)
  @ApiCreatedResponse({ description: 'Order placed; payment pending with the active provider.' })
  @ApiConflictResponse({ description: 'Not enough stock for one or more items.' })
  async checkout(@Body() body: CheckoutDto, @Req() req: AuthedRequest): Promise<OrderConfirmation> {
    const signedIn = await this.sessions.customer(bearerToken(req));
    return this.checkoutService.checkout(body, new Date(), signedIn);
  }
}

@Module({
  imports: [CatalogModule],
  controllers: [CheckoutController],
  providers: [CheckoutService, OrderActionsService, UnpaidOrdersService],
  exports: [CheckoutService, OrderActionsService, UnpaidOrdersService],
})
export class OrdersModule {}
