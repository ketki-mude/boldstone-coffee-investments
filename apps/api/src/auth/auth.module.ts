import { Body, Controller, Get, Global, HttpCode, Module, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { STAFF_ROLES, type StaffRole } from '@boldstone/shared';
import { staffActor } from '../common/actor.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CustomerAuthService } from './customer-auth.service.js';
import { toCustomerMe } from './customer-me.js';
import { GOOGLE_VERIFIER, GoogleIdTokenVerifier } from './google-verifier.js';
import {
  type AuthedRequest,
  CurrentCustomer,
  CurrentStaff,
  CustomerAuthGuard,
  RequirePermission,
  StaffAuthGuard,
  bearerToken,
} from './guards.js';
import { SessionService, type SignedInCustomer, type SignedInStaff } from './session.service.js';
import { StaffAuthService } from './staff-auth.service.js';

class GoogleSignInDto {
  @IsString()
  @Length(20, 4096)
  credential: string;
}

class StaffLoginDto {
  @IsString()
  @Length(1, 60)
  username: string;

  @IsString()
  @Length(1, 200)
  password: string;
}

class ChangePasswordDto {
  @IsString()
  @Length(1, 200)
  current: string;

  @IsString()
  @Length(1, 200)
  next: string;
}

class AddStaffDto {
  @IsString()
  @Length(2, 80)
  name: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsIn(STAFF_ROLES, { each: true })
  roles: StaffRole[];

  @IsOptional()
  @IsString()
  @MaxLength(31)
  username?: string;
}

class UpdateStaffDto {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsIn(STAFF_ROLES, { each: true })
  roles?: StaffRole[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;
}

/** Customer sign-in with Google. */
@ApiExcludeController()
@Controller('auth')
export class CustomerAuthController {
  constructor(
    private readonly auth: CustomerAuthService,
    private readonly sessions: SessionService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('google')
  @HttpCode(200)
  google(@Body() body: GoogleSignInDto) {
    return this.auth.signInWithGoogle(body.credential);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: AuthedRequest): Promise<void> {
    await this.sessions.revoke(bearerToken(req));
  }

  @Get('me')
  @UseGuards(CustomerAuthGuard)
  async me(@CurrentCustomer() me: SignedInCustomer) {
    return toCustomerMe(await this.prisma.customer.findUniqueOrThrow({ where: { id: me.id } }));
  }
}

/** Staff sign-in and the owner's staff list. */
@ApiExcludeController()
@Controller('admin')
export class StaffAuthController {
  constructor(
    private readonly staff: StaffAuthService,
    private readonly sessions: SessionService,
  ) {}

  @Post('auth/login')
  @HttpCode(200)
  login(@Body() body: StaffLoginDto) {
    return this.staff.login(body.username, body.password);
  }

  @Post('auth/logout')
  @HttpCode(204)
  async logout(@Req() req: AuthedRequest): Promise<void> {
    await this.sessions.revoke(bearerToken(req));
  }

  @Get('auth/me')
  @UseGuards(StaffAuthGuard)
  me(@CurrentStaff() me: SignedInStaff) {
    return { id: me.id, username: me.username, name: me.name, roles: me.roles };
  }

  @Post('auth/change-password')
  @HttpCode(204)
  @UseGuards(StaffAuthGuard)
  async changePassword(@CurrentStaff() me: SignedInStaff, @Body() body: ChangePasswordDto): Promise<void> {
    await this.staff.changePassword(me, body.current, body.next);
  }

  @Get('staff')
  @UseGuards(StaffAuthGuard)
  @RequirePermission('staff')
  list() {
    return this.staff.list();
  }

  @Post('staff')
  @UseGuards(StaffAuthGuard)
  @RequirePermission('staff')
  add(@CurrentStaff() me: SignedInStaff, @Body() body: AddStaffDto) {
    return this.staff.create(body, staffActor(me));
  }

  @Patch('staff/:id')
  @HttpCode(204)
  @UseGuards(StaffAuthGuard)
  @RequirePermission('staff')
  async update(@CurrentStaff() me: SignedInStaff, @Param('id') id: string, @Body() body: UpdateStaffDto): Promise<void> {
    await this.staff.update(id, body, staffActor(me));
  }

  @Post('staff/:id/reset-password')
  @UseGuards(StaffAuthGuard)
  @RequirePermission('staff')
  reset(@CurrentStaff() me: SignedInStaff, @Param('id') id: string) {
    return this.staff.resetPassword(id, staffActor(me));
  }
}

@Global()
@Module({
  controllers: [CustomerAuthController, StaffAuthController],
  providers: [
    SessionService,
    CustomerAuthService,
    StaffAuthService,
    CustomerAuthGuard,
    StaffAuthGuard,
    { provide: GOOGLE_VERIFIER, useFactory: () => new GoogleIdTokenVerifier() },
  ],
  exports: [SessionService, StaffAuthService, CustomerAuthGuard, StaffAuthGuard],
})
export class AuthModule {}
