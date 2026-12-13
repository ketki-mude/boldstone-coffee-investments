import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { type Permission, can } from '@boldstone/shared';
import { SessionService, type SignedInCustomer, type SignedInStaff } from './session.service.js';

export type AuthedRequest = FastifyRequest & { customer?: SignedInCustomer; staff?: SignedInStaff; sessionToken?: string };

/** The website's server sends the session token as "Authorization: Bearer <token>". */
export function bearerToken(req: FastifyRequest): string | undefined {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim() || undefined;
}

@Injectable()
export class CustomerAuthGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = bearerToken(req);
    const customer = await this.sessions.customer(token);
    if (!customer) throw new UnauthorizedException('Please sign in.');
    req.customer = customer;
    req.sessionToken = token;
    return true;
  }
}

const PERMISSION_KEY = 'boldstone:permission';

/** Changes need a permission; reading only needs a signed-in staff member. */
export const RequirePermission = (permission: Permission) => SetMetadata(PERMISSION_KEY, permission);

@Injectable()
export class StaffAuthGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = bearerToken(req);
    const staff = await this.sessions.staff(token);
    if (!staff) throw new UnauthorizedException('Please sign in.');
    req.staff = staff;
    req.sessionToken = token;

    const permission = this.reflector.getAllAndOverride<Permission | undefined>(PERMISSION_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (permission && !can(staff.roles, permission)) {
      throw new ForbiddenException("Your role can't do this. Ask the owner if you need it.");
    }
    return true;
  }
}

export const CurrentCustomer = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): SignedInCustomer => ctx.switchToHttp().getRequest<AuthedRequest>().customer!,
);

export const CurrentStaff = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): SignedInStaff => ctx.switchToHttp().getRequest<AuthedRequest>().staff!,
);
