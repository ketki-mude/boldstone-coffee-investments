import { Controller, Get, Module, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { TraceRecord } from '@boldstone/shared';
import { TraceService } from './trace.service.js';

@ApiTags('Traceability')
@Controller('trace')
export class TraceController {
  constructor(private readonly trace: TraceService) {}

  @Get(':code')
  get(@Param('code') code: string): Promise<TraceRecord> {
    return this.trace.get(code);
  }
}

@Module({
  controllers: [TraceController],
  providers: [TraceService],
})
export class TraceModule {}
