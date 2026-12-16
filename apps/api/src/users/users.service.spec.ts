import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { FindUsersQueryDto } from './dto/find-users-query.dto.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  const prisma = {
    user: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
  };
  const service = new UsersService(prisma as unknown as PrismaService);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('finds a user only through an active membership in the requested organization', async () => {
    const user = {
      id: 'user-id',
      email: 'user@example.com',
      firstName: 'Alex',
      lastName: null,
      isActive: true,
      emailVerifiedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    prisma.user.findFirst.mockResolvedValue(user);

    await expect(
      service.findOne('user-id', 'organization-id'),
    ).resolves.toEqual(user);
    expect(prisma.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'user-id',
          memberships: {
            some: {
              organizationId: 'organization-id',
              status: 'ACTIVE',
            },
          },
        },
      }),
    );
  });

  it('returns not found when the user is outside the requested organization', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('user-id', 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('scopes both the paginated users and total count to the requested organization', async () => {
    prisma.user.findMany.mockResolvedValue([]);
    prisma.user.count.mockResolvedValue(0);
    prisma.$transaction.mockResolvedValue([[], 0]);

    const query = { page: 2, limit: 10 } satisfies FindUsersQueryDto;
    await expect(service.findAll(query, 'organization-id')).resolves.toEqual({
      data: [],
      meta: {
        page: 2,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });

    const expectedWhere = {
      memberships: {
        some: {
          organizationId: 'organization-id',
          status: 'ACTIVE',
        },
      },
    };
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        skip: 10,
        take: 10,
      }),
    );
    expect(prisma.user.count).toHaveBeenCalledWith({ where: expectedWhere });
    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });
});
