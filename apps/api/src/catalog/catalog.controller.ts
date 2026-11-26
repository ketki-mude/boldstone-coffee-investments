import { Controller, Get, Param } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Product } from '@boldstone/shared';
import { CatalogService } from './catalog.service.js';

@ApiTags('Shop (B2C)')
@Controller('products')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @ApiOkResponse({ description: 'Roasted coffees with live stock from the inventory ledger.' })
  list(): Promise<Product[]> {
    return this.catalog.listProducts();
  }

  @Get(':slug')
  get(@Param('slug') slug: string): Promise<Product> {
    return this.catalog.getProduct(slug);
  }
}
