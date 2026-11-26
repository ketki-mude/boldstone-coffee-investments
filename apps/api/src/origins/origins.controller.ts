import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Farm, Region } from '@boldstone/shared';
import { OriginsService } from './origins.service.js';

@ApiTags('Origins')
@Controller()
export class OriginsController {
  constructor(private readonly origins: OriginsService) {}

  @Get('regions')
  regions(): Promise<Region[]> {
    return this.origins.listRegions();
  }

  @Get('farms')
  farms(): Promise<Farm[]> {
    return this.origins.listFarms();
  }

  @Get('farms/:id')
  farm(@Param('id') id: string): Promise<Farm> {
    return this.origins.getFarm(id);
  }
}
