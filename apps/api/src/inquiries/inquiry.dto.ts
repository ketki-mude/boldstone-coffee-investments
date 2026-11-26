import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import type { InquiryRequest, InquiryType, WholesaleBusinessType } from '@boldstone/shared';

export const INQUIRY_TYPES: InquiryType[] = ['sample', 'quote', 'general', 'wholesale'];
export const ROASTER_TYPES = ['specialty-roaster', 'commercial-roaster', 'importer', 'other'] as const;
export const WHOLESALE_BUSINESS_TYPES: WholesaleBusinessType[] = ['cafe', 'hotel-restaurant', 'office', 'shop', 'other'];

export class InquiryDto implements InquiryRequest {
  @ApiProperty({ enum: INQUIRY_TYPES })
  @IsIn(INQUIRY_TYPES)
  type: InquiryType;

  @ApiProperty({ type: [String], example: ['BSL-26-KYE-01'] })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  lotCodes: string[];

  @ApiProperty({ example: 'Hill & Harbour Roasters' })
  @IsString()
  @Length(2, 120)
  company: string;

  @ApiProperty({ example: 'Sam Okello' })
  @IsString()
  @Length(2, 120)
  contactName: string;

  @ApiProperty({ example: 'sam@example.com' })
  @IsEmail()
  @MaxLength(200)
  email: string;

  @ApiPropertyOptional({ example: '+44 20 7946 0000' })
  @IsOptional()
  @Matches(/^\+?[0-9][0-9 ()-]{7,19}$/, { message: 'phone must be a valid phone number' })
  phone?: string;

  @ApiProperty({ example: 'United Kingdom' })
  @IsString()
  @Length(2, 60)
  country: string;

  @ApiPropertyOptional({ enum: ROASTER_TYPES })
  @IsOptional()
  @IsIn(ROASTER_TYPES)
  roasterType?: InquiryRequest['roasterType'];

  @ApiPropertyOptional({ description: 'Bags of 60 kg', minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  volumeBags?: number;

  @ApiPropertyOptional({ enum: WHOLESALE_BUSINESS_TYPES, description: 'Wholesale applications' })
  @IsOptional()
  @IsIn(WHOLESALE_BUSINESS_TYPES)
  businessType?: WholesaleBusinessType;

  @ApiPropertyOptional({ description: 'Wholesale applications: roasted coffee per month, kg', minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  monthlyKg?: number;

  @ApiPropertyOptional({ example: 'Fort Portal', description: 'Wholesale applications: town or district' })
  @IsOptional()
  @IsString()
  @Length(2, 80)
  location?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;
}
