import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { JwtPayload } from '../../auth/auth.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { REQUIRE_PERMISSIONS_KEY } from '../decorators/require-permissions.decorator.js';

interface AuthenticatedRequest {
  user?: JwtPayload;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      REQUIRE_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user?.sub || !user.organizationId || !user.membershipId) {
      throw new UnauthorizedException('Authentication required');
    }

    const membership = await this.prisma.organizationMember.findFirst({
      where: {
        id: user.membershipId,
        userId: user.sub,
        organizationId: user.organizationId,
        status: 'ACTIVE',
        user: {
          isActive: true,
        },
        organization: {
          status: 'ACTIVE',
        },
      },
      select: {
        role: {
          select: {
            permissions: {
              select: {
                permission: {
                  select: {
                    code: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!membership) {
      throw new UnauthorizedException('Active membership not found');
    }

    const grantedPermissions = new Set(
      membership.role.permissions.map(
        ({ permission }) => permission.code,
      ),
    );

    const hasAllPermissions = requiredPermissions.every((permission) =>
      grantedPermissions.has(permission),
    );

    if (!hasAllPermissions) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}