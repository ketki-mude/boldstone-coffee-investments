import { Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { InquiryConfirmation } from '@boldstone/shared';
import { LotsModule } from '../lots/lots.module.js';
import { InquiryDto } from './inquiry.dto.js';
import { InquiriesService } from './inquiries.service.js';

@ApiTags('Green coffee (B2B)')
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly inquiries: InquiriesService) {}

  /** Sample request, quote request or general question from a roaster/importer. */
  @Post()
  @HttpCode(201)
  create(@Body() body: InquiryDto): Promise<InquiryConfirmation> {
    return this.inquiries.create(body);
  }
}

@Module({
  imports: [LotsModule],
  controllers: [InquiriesController],
  providers: [InquiriesService],
})
export class InquiriesModule {}
