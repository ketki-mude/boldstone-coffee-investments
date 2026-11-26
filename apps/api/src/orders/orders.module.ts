import { Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { ApiConflictResponse, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import type { OrderConfirmation } from '@boldstone/shared';
import { CatalogModule } from '../catalog/catalog.module.js';
import { CheckoutDto } from './checkout.dto.js';
import { CheckoutService } from './checkout.service.js';

@ApiTags('Shop (B2C)')
@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post()
  @HttpCode(201)
  @ApiCreatedResponse({ description: 'Order placed; payment pending with the active provider.' })
  @ApiConflictResponse({ description: 'Not enough stock for one or more items.' })
  checkout(@Body() body: CheckoutDto): Promise<OrderConfirmation> {
    return this.checkoutService.checkout(body);
  }
}

@Module({
  imports: [CatalogModule],
  controllers: [CheckoutController],
  providers: [CheckoutService],
  exports: [CheckoutService],
})
export class OrdersModule {}
