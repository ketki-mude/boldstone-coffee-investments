import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { GreenLot } from '@boldstone/shared';
import { ListLotsQuery } from './list-lots.query.js';
import { LotsService } from './lots.service.js';

@ApiTags('Green coffee (B2B)')
@Controller('lots')
export class LotsController {
  constructor(private readonly lots: LotsService) {}

  @Get()
  list(@Query() query: ListLotsQuery): Promise<GreenLot[]> {
    return this.lots.list(query);
  }

  @Get(':code')
  get(@Param('code') code: string): Promise<GreenLot> {
    return this.lots.get(code);
  }
}
