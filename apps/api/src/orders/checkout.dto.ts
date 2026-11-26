import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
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
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type {
  BusinessPurchase,
  CartLine,
  CheckoutRequest,
  DeliveryZoneId,
  Grind,
  PaymentMethod,
  PurchaseType,
  SubscriptionFrequency,
} from '@boldstone/shared';

export const GRIND_VALUES: Grind[] = ['whole-bean', 'espresso', 'moka-pot', 'filter', 'french-press'];
export const PURCHASE_VALUES: PurchaseType[] = ['one-time', 'subscription'];
export const FREQUENCY_VALUES: SubscriptionFrequency[] = ['every-2-weeks', 'monthly', 'every-2-months'];
export const ZONE_VALUES: DeliveryZoneId[] = ['fort-portal', 'kampala', 'upcountry', 'pickup'];
export const PAYMENT_VALUES: PaymentMethod[] = ['mtn-momo', 'airtel-money', 'card', 'cash-on-delivery'];
export const MAX_QUANTITY_PER_LINE = 20;

export class CartLineDto implements CartLine {
  @ApiProperty({ example: 'BS-KYE-500|espresso|subscription|monthly' })
  @IsString()
  @MaxLength(200)
  key: string;

  @ApiProperty({ example: 'kyenjojo-estate' })
  @IsString()
  @MaxLength(100)
  productSlug: string;

  @ApiProperty({ example: 'BS-KYE-500' })
  @IsString()
  @MaxLength(40)
  sku: string;

  @ApiProperty({ enum: GRIND_VALUES })
  @IsIn(GRIND_VALUES)
  grind: Grind;

  @ApiProperty({ minimum: 1, maximum: MAX_QUANTITY_PER_LINE })
  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY_PER_LINE)
  quantity: number;

  @ApiProperty({ enum: PURCHASE_VALUES })
  @IsIn(PURCHASE_VALUES)
  purchase: PurchaseType;

  @ApiPropertyOptional({ enum: FREQUENCY_VALUES, description: 'Required for subscriptions' })
  @ValidateIf((o: CartLineDto) => o.purchase === 'subscription' || o.frequency !== undefined)
  @IsIn(FREQUENCY_VALUES)
  frequency?: SubscriptionFrequency;
}

export class CheckoutCustomerDto {
  @ApiProperty({ example: 'Jane Akello' })
  @IsString()
  @Length(2, 120)
  fullName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  @MaxLength(200)
  email: string;

  @ApiProperty({ example: '+256 772 000 000' })
  @Matches(/^\+?[0-9][0-9 ()-]{7,19}$/, { message: 'phone must be a valid phone number, e.g. +256 772 000 000' })
  phone: string;
}

export class CheckoutDeliveryDto {
  @ApiProperty({ enum: ZONE_VALUES })
  @IsIn(ZONE_VALUES)
  zone: DeliveryZoneId;

  @ApiProperty({ example: 'Kampala' })
  @IsString()
  @Length(2, 80)
  district: string;

  @ApiProperty({ example: 'Kololo, Acacia Avenue' })
  @IsString()
  @Length(2, 200)
  area: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  directions?: string;
}

export class CheckoutBusinessDto implements BusinessPurchase {
  @ApiProperty({ example: 'Mountains of the Moon Café' })
  @IsString()
  @Length(2, 120)
  companyName: string;

  @ApiPropertyOptional({ example: '1000123456', description: 'URA TIN (10 digits)' })
  @IsOptional()
  @Matches(/^[0-9]{10}$/, { message: 'TIN must be the 10-digit number on your URA certificate' })
  tin?: string;

  @ApiProperty({ description: 'Buyer needs a tax invoice' })
  @IsBoolean()
  invoice: boolean;
}

export class CheckoutDto implements CheckoutRequest {
  @ApiProperty({ type: [CartLineDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'Your cart is empty' })
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => CartLineDto)
  lines: CartLineDto[];

  @ApiProperty({ type: CheckoutCustomerDto })
  @ValidateNested()
  @Type(() => CheckoutCustomerDto)
  customer: CheckoutCustomerDto;

  @ApiProperty({ type: CheckoutDeliveryDto })
  @ValidateNested()
  @Type(() => CheckoutDeliveryDto)
  delivery: CheckoutDeliveryDto;

  @ApiProperty({ enum: PAYMENT_VALUES })
  @IsIn(PAYMENT_VALUES)
  payment: PaymentMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  giftMessage?: string;

  @ApiPropertyOptional({ type: CheckoutBusinessDto, description: 'Present when “This is a business purchase” is ticked' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CheckoutBusinessDto)
  business?: CheckoutBusinessDto;
}
