
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { MembershipStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MembersService } from './members.service.js';

describe('MembersService', () => {
  const organizationId = '11111111-1111-4111-8111-111111111111';
  const actorMembershipId = '22222222-2222-4222-8222-222222222222';
  const memberId = '33333333-3333-4333-8333-333333333333';
  const userId = '44444444-4444-4444-8444-444444444444';

  const prisma = {
    organizationMember: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    role: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  let service: MembersService;

  beforeEach(() => {
    vi.clearAllMocks();

    service = new MembersService(
      prisma as unknown as PrismaService,
    );
  });

  describe('findOne', () => {
    it('should return 404 when member does not belong to organization', async () => {
      prisma.organizationMember.findFirst.mockResolvedValue(null);

      await expect(
        service.findOne(memberId, organizationId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should return member when it belongs to organization', async () => {
      const member = {
        id: memberId,
        organizationId,
        user: {
          id: userId,
          email: 'user@test.local',
        },
        role: {
          id: 'role-id',
          code: 'MANAGER',
          name: 'Manager',
        },
      };

      prisma.organizationMember.findFirst.mockResolvedValue(member);

      const result = await service.findOne(memberId, organizationId);

      expect(result).toEqual(member);

      expect(
        prisma.organizationMember.findFirst,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: memberId,
            organizationId,
          },
        }),
      );
    });
  });

  describe('invite', () => {
    it('should invite an existing active user', async () => {
      const member = {
        id: memberId,
        organizationId,
        status: MembershipStatus.INVITED,
      };

      prisma.organizationMember.findFirst
        .mockResolvedValueOnce({
          role: { code: 'OWNER' },
        })
        .mockResolvedValueOnce(member);

      prisma.user.findUnique.mockResolvedValue({
        id: userId,
        isActive: true,
      });

      prisma.role.findUnique.mockResolvedValue({
        id: 'role-id',
        code: 'MANAGER',
      });

      prisma.organizationMember.findUnique.mockResolvedValue(null);

      prisma.organizationMember.create.mockResolvedValue({
        id: memberId,
      });

      const result = await service.invite(
        {
          email: ' USER@test.local ',
          roleCode: 'MANAGER',
        },
        organizationId,
        actorMembershipId,
      );

      expect(result).toEqual(member);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: {
          email: 'user@test.local',
        },
        select: {
          id: true,
          isActive: true,
        },
      });

      expect(prisma.organizationMember.create).toHaveBeenCalledWith({
        data: {
          organizationId,
          userId,
          roleId: 'role-id',
          status: MembershipStatus.INVITED,
        },
      });
    });

    it('should reject duplicate membership', async () => {
      prisma.organizationMember.findFirst.mockResolvedValue({
        role: { code: 'OWNER' },
      });

      prisma.user.findUnique.mockResolvedValue({
        id: userId,
        isActive: true,
      });

      prisma.role.findUnique.mockResolvedValue({
        id: 'role-id',
        code: 'MANAGER',
      });

      prisma.organizationMember.findUnique.mockResolvedValue({
        id: memberId,
        status: MembershipStatus.ACTIVE,
      });

      await expect(
        service.invite(
          {
            email: 'user@test.local',
            roleCode: 'MANAGER',
          },
          organizationId,
          actorMembershipId,
        ),
      ).rejects.toThrow(ConflictException);

      expect(prisma.organizationMember.create).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should reject removal of the last active owner', async () => {
      prisma.organizationMember.findFirst
        .mockResolvedValueOnce({
          role: { code: 'OWNER' },
        })
        .mockResolvedValueOnce({
          id: memberId,
          role: { code: 'OWNER' },
          status: MembershipStatus.ACTIVE,
        });

      prisma.organizationMember.count.mockResolvedValue(1);

      await expect(
        service.remove(
          memberId,
          organizationId,
          actorMembershipId,
        ),
      ).rejects.toThrow(ConflictException);

      expect(prisma.organizationMember.update).not.toHaveBeenCalled();
    });

    it('should remove membership when another active owner exists', async () => {
      prisma.organizationMember.findFirst
        .mockResolvedValueOnce({
          role: { code: 'OWNER' },
        })
        .mockResolvedValueOnce({
          id: memberId,
          role: { code: 'OWNER' },
          status: MembershipStatus.ACTIVE,
        });

      prisma.organizationMember.count.mockResolvedValue(2);

      prisma.organizationMember.update.mockResolvedValue({});

      const result = await service.remove(
        memberId,
        organizationId,
        actorMembershipId,
      );

      expect(result).toEqual({
        success: true,
        message: 'Membership removed',
      });

      expect(prisma.organizationMember.update).toHaveBeenCalledWith({
        where: {
          id: memberId,
        },
        data: {
          status: MembershipStatus.REMOVED,
        },
      });
    });
  });
});