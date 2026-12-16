import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { MembershipStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FindUsersQueryDto } from '../users/dto/find-users-query.dto.js';
import { InviteMemberDto } from './dto/invite-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { UpdateMemberStatusDto } from './dto/update-member-status.dto.js';

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  private async getActorRole(
    organizationId: string,
    actorMembershipId: string,
  ): Promise<string> {
    const actor = await this.prisma.organizationMember.findFirst({
      where: {
        id: actorMembershipId,
        organizationId,
        status: MembershipStatus.ACTIVE,
        user: {
          isActive: true,
        },
      },
      select: {
        role: {
          select: {
            code: true,
          },
        },
      },
    });

    if (!actor) {
      throw new ForbiddenException('Active membership required');
    }

    return actor.role.code;
  }

  private async findMember(id: string, organizationId: string) {
    const member = await this.prisma.organizationMember.findFirst({
      where: {
        id,
        organizationId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isActive: true,
          },
        },
        role: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found');
    }

    return member;
  }

  private async ensureNotLastOwner(
    organizationId: string,
    member: { id: string; role: { code: string }; status: MembershipStatus },
  ) {
    if (
      member.role.code !== 'OWNER' ||
      member.status !== MembershipStatus.ACTIVE
    ) {
      return;
    }

    const activeOwners = await this.prisma.organizationMember.count({
      where: {
        organizationId,
        status: MembershipStatus.ACTIVE,
        role: {
          code: 'OWNER',
        },
      },
    });

    if (activeOwners <= 1) {
      throw new ConflictException(
        'The organization must have at least one active owner',
      );
    }
  }

  async findAll(query: FindUsersQueryDto, organizationId: string) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      organizationId,
    };

    const [members, total] = await this.prisma.$transaction([
      this.prisma.organizationMember.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
            },
          },
          role: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
      }),
      this.prisma.organizationMember.count({ where }),
    ]);

    return {
      data: members,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, organizationId: string) {
    return this.findMember(id, organizationId);
  }

  async invite(
    dto: InviteMemberDto,
    organizationId: string,
    actorMembershipId: string,
  ) {
    const actorRole = await this.getActorRole(
      organizationId,
      actorMembershipId,
    );

    const email = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw new NotFoundException('Active user with this email not found');
    }

    const role = await this.prisma.role.findUnique({
      where: {
        code: dto.roleCode,
      },
      select: {
        id: true,
        code: true,
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    if (role.code === 'OWNER' && actorRole !== 'OWNER') {
      throw new ForbiddenException('Only an owner can assign the OWNER role');
    }

    const existing = await this.prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId,
          userId: user.id,
        },
      },
    });

    if (existing && existing.status !== MembershipStatus.REMOVED) {
      throw new ConflictException(
        'User is already a member of this organization',
      );
    }

    const member = existing
      ? await this.prisma.organizationMember.update({
          where: { id: existing.id },
          data: {
            roleId: role.id,
            status: MembershipStatus.INVITED,
            joinedAt: null,
          },
        })
      : await this.prisma.organizationMember.create({
          data: {
            organizationId,
            userId: user.id,
            roleId: role.id,
            status: MembershipStatus.INVITED,
          },
        });

    return this.findMember(member.id, organizationId);
  }

  async updateRole(
    id: string,
    dto: UpdateMemberRoleDto,
    organizationId: string,
    actorMembershipId: string,
  ) {
    const actorRole = await this.getActorRole(
      organizationId,
      actorMembershipId,
    );

    const member = await this.findMember(id, organizationId);

    if (member.role.code === 'OWNER' && actorRole !== 'OWNER') {
      throw new ForbiddenException('Only an owner can modify another owner');
    }

    const role = await this.prisma.role.findUnique({
      where: {
        code: dto.roleCode,
      },
      select: {
        id: true,
        code: true,
      },
    });

    if (!role) {
      throw new NotFoundException('Role not found');
    }

    if (role.code === 'OWNER' && actorRole !== 'OWNER') {
      throw new ForbiddenException('Only an owner can assign the OWNER role');
    }

    if (member.role.code === 'OWNER' && role.code !== 'OWNER') {
      await this.ensureNotLastOwner(organizationId, member);
    }

    await this.prisma.organizationMember.update({
      where: { id },
      data: {
        roleId: role.id,
      },
    });

    return this.findMember(id, organizationId);
  }

  async updateStatus(
    id: string,
    dto: UpdateMemberStatusDto,
    organizationId: string,
    actorMembershipId: string,
  ) {
    const actorRole = await this.getActorRole(
      organizationId,
      actorMembershipId,
    );

    const member = await this.findMember(id, organizationId);

    if (member.role.code === 'OWNER' && actorRole !== 'OWNER') {
      throw new ForbiddenException('Only an owner can modify another owner');
    }

    const status = dto.status as MembershipStatus;

    if (status === MembershipStatus.SUSPENDED) {
      await this.ensureNotLastOwner(organizationId, member);
    }

    await this.prisma.organizationMember.update({
      where: { id },
      data: {
        status,
        joinedAt:
          status === MembershipStatus.ACTIVE
            ? (member.joinedAt ?? new Date())
            : undefined,
      },
    });

    return this.findMember(id, organizationId);
  }

  async remove(
    id: string,
    organizationId: string,
    actorMembershipId: string,
  ) {
    const actorRole = await this.getActorRole(
      organizationId,
      actorMembershipId,
    );

    const member = await this.findMember(id, organizationId);

    if (member.role.code === 'OWNER' && actorRole !== 'OWNER') {
      throw new ForbiddenException('Only an owner can remove another owner');
    }

    await this.ensureNotLastOwner(organizationId, member);

    await this.prisma.organizationMember.update({
      where: { id },
      data: {
        status: MembershipStatus.REMOVED,
      },
    });

    return {
      success: true,
      message: 'Membership removed',
    };
  }
}