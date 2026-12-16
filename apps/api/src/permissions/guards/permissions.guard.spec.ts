
import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PrismaService } from '../../prisma/prisma.service.js';
import { REQUIRE_PERMISSIONS_KEY } from '../decorators/require-permissions.decorator.js';
import { PermissionsGuard } from './permissions.guard.js';

describe('PermissionsGuard', () => {
  const reflector = {
    getAllAndOverride: vi.fn(),
  };

  const prisma = {
    organizationMember: {
      findFirst: vi.fn(),
    },
  };

  const guard = new PermissionsGuard(
    reflector as unknown as Reflector,
    prisma as unknown as PrismaService,
  );

  const request = {
    user: {
      sub: 'user-id',
      organizationId: 'organization-id',
      membershipId: 'membership-id',
      role: 'OWNER',
    },
  };

const createExecutionContext = (
  user: typeof request.user | null = request.user,
) =>
  ({
    getHandler: vi.fn(),
    getClass: vi.fn(),
    switchToHttp: () => ({
      getRequest: () => ({
        user: user ?? undefined,
      }),
    }),
  }) as unknown as ExecutionContext;

  const activeMembership = {
    role: {
      permissions: [
        { permission: { code: 'users.read' } },
        { permission: { code: 'users.create' } },
      ],
    },
  };

  beforeEach(() => {
  vi.resetAllMocks();

  reflector.getAllAndOverride.mockReturnValue(['users.read']);
  prisma.organizationMember.findFirst.mockResolvedValue(
    activeMembership,
  );
  });

  it('allows access when the user has all required permissions', async () => {
    const result = await guard.canActivate(createExecutionContext());

    expect(result).toBe(true);
    expect(prisma.organizationMember.findFirst).toHaveBeenCalledOnce();
  });

  it('throws ForbiddenException when the user lacks a required permission', async () => {
    prisma.organizationMember.findFirst.mockResolvedValue({
      role: {
        permissions: [],
      },
    });

    await expect(
      guard.canActivate(createExecutionContext()),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('requires all permissions when multiple permissions are specified', async () => {
    reflector.getAllAndOverride.mockReturnValue([
      'users.read',
      'users.delete',
    ]);

    await expect(
      guard.canActivate(createExecutionContext()),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows access when no permissions are required', async () => {
    reflector.getAllAndOverride.mockReturnValue([]);

    const result = await guard.canActivate(createExecutionContext());

    expect(result).toBe(true);
    expect(prisma.organizationMember.findFirst).not.toHaveBeenCalled();
  });

  it('allows access when no permissions metadata is defined', async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    const result = await guard.canActivate(createExecutionContext());

    expect(result).toBe(true);
    expect(prisma.organizationMember.findFirst).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when the request has no authenticated user', async () => {
    await expect(
      guard.canActivate(createExecutionContext(null)),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(prisma.organizationMember.findFirst).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when membership is not found or inactive', async () => {
    prisma.organizationMember.findFirst.mockResolvedValue(null);

    await expect(
      guard.canActivate(createExecutionContext()),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('checks membership against the authenticated user and organization', async () => {
    await guard.canActivate(createExecutionContext());

    expect(prisma.organizationMember.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'membership-id',
          userId: 'user-id',
          organizationId: 'organization-id',
          status: 'ACTIVE',
          user: {
            isActive: true,
          },
          organization: {
            status: 'ACTIVE',
          },
        },
      }),
    );
  });

  it('loads permissions from the database instead of trusting the JWT role', async () => {
    const context = createExecutionContext({
      ...request.user,
      role: 'OWNER',
    });

    prisma.organizationMember.findFirst.mockResolvedValue({
      role: {
        permissions: [],
      },
    });

    await expect(
      guard.canActivate(context),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(prisma.organizationMember.findFirst).toHaveBeenCalledOnce();
  });

  it('uses the permissions metadata from the handler and controller', async () => {
    const context = createExecutionContext();

    await guard.canActivate(context);

    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      REQUIRE_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
  });
});
