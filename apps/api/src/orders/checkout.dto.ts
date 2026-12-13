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
  Validate,
  ValidateIf,
  ValidateNested,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';
import type {
  AustralianState,
  BusinessPurchase,
  CartLine,
  CheckoutRequest,
  DeliveryZoneId,
  Grind,
  PaymentMethod,
  PurchaseType,
  SubscriptionFrequency,
} from '@boldstone/shared';
import { isAustralianPhone, isValidAbn } from '@boldstone/shared';

export const GRIND_VALUES: Grind[] = ['whole-bean', 'ground'];
export const PURCHASE_VALUES: PurchaseType[] = ['one-time', 'subscription'];
export const FREQUENCY_VALUES: SubscriptionFrequency[] = ['every-2-weeks', 'monthly', 'every-2-months'];
export const ZONE_VALUES: DeliveryZoneId[] = ['australia'];
export const PAYMENT_VALUES: PaymentMethod[] = ['card'];
export const STATE_VALUES: AustralianState[] = ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'];
export const MAX_QUANTITY_PER_LINE = 20;

@ValidatorConstraint({ name: 'auPhone' })
export class IsAustralianPhoneConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isAustralianPhone(value);
  }
  defaultMessage(): string {
    return 'phone must be an Australian number, e.g. 0412 345 678';
  }
}

@ValidatorConstraint({ name: 'abn' })
export class IsAbnConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && isValidAbn(value);
  }
  defaultMessage(): string {
    return 'ABN must be the 11-digit number on your ABN registration';
  }
}

export class CartLineDto implements CartLine {
  @ApiProperty({ example: 'BS-KYE-500|ground|subscription|monthly' })
  @IsString()
  @MaxLength(200)
  key: string;

  @ApiProperty({ example: 'legacy-coffee-estate' })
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
  @ApiProperty({ example: 'Jane Citizen' })
  @IsString()
  @Length(2, 120)
  fullName: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  @MaxLength(200)
  email: string;

  @ApiProperty({ example: '0412 345 678' })
  @IsString()
  @Validate(IsAustralianPhoneConstraint)
  phone: string;
}

export class CheckoutDeliveryDto {
  @ApiProperty({ enum: ZONE_VALUES })
  @IsIn(ZONE_VALUES)
  zone: DeliveryZoneId;

  @ApiProperty({ example: '12 Smith Street' })
  @IsString()
  @Length(3, 200)
  line1: string;

  @ApiProperty({ example: 'Fitzroy' })
  @IsString()
  @Length(2, 80)
  suburb: string;

  @ApiProperty({ enum: STATE_VALUES })
  @IsIn(STATE_VALUES)
  state: AustralianState;

  @ApiProperty({ example: '3065' })
  @Matches(/^[0-9]{4}$/, { message: 'postcode must be 4 digits' })
  postcode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  directions?: string;
}

export class CheckoutBusinessDto implements BusinessPurchase {
  @ApiProperty({ example: 'Smith Street Café' })
  @IsString()
  @Length(2, 120)
  companyName: string;

  @ApiPropertyOptional({ example: '51 824 753 556', description: 'Australian Business Number (11 digits)' })
  @IsOptional()
  @IsString()
  @Validate(IsAbnConstraint)
  abn?: string;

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
