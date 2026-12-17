import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { FindCustomersQueryDto } from './dto/find-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { CustomersService } from './customers.service.js';


describe('CustomersService', () => {
  const prisma = {
    customer: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const service = new CustomersService(
    prisma as unknown as PrismaService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a customer in the requested organization', async () => {
    const dto: CreateCustomerDto = {
      name: 'Alex',
      email: 'alex@example.com',
    };

    const customer = {
      id: 'customer-id',
      name: 'Alex',
      email: 'alex@example.com',
      phone: undefined,
      companyName: undefined,
      organizationId: 'organization-id',
    };

    prisma.customer.create.mockResolvedValue(customer);

    await expect(
      service.create(dto, 'organization-id'),
    ).resolves.toEqual(customer);

    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'organization-id',
        name: 'Alex',
        email: 'alex@example.com',
        phone: undefined,
        companyName: undefined,
      },
    });
  });

  it('scopes the customer list and total count to the organization', async () => {
    prisma.customer.findMany.mockResolvedValue([]);
    prisma.customer.count.mockResolvedValue(0);
    prisma.$transaction.mockResolvedValue([[], 0]);

    const query = { page: 2, limit: 10 } satisfies FindCustomersQueryDto;

    await expect(
      service.findAll(query, 'organization-id'),
    ).resolves.toEqual({
      data: [],
      meta: {
        page: 2,
        limit: 10,
        total: 0,
        totalPages: 0,
      },
    });

    const expectedWhere = {
      organizationId: 'organization-id',
    };

    expect(prisma.customer.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expectedWhere,
        skip: 10,
        take: 10,
      }),
    );

    expect(prisma.customer.count).toHaveBeenCalledWith({
      where: expectedWhere,
    });

    expect(prisma.$transaction).toHaveBeenCalledOnce();
  });

  it('finds a customer only inside the requested organization', async () => {
    const customer = {
      id: 'customer-id',
      name: 'Alex',
      organizationId: 'organization-id',
    };

    prisma.customer.findFirst.mockResolvedValue(customer);

    await expect(
      service.findOne('customer-id', 'organization-id'),
    ).resolves.toEqual(customer);

    expect(prisma.customer.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'customer-id',
        organizationId: 'organization-id',
      },
    });
  });

  it('returns not found for a customer outside the organization', async () => {
    prisma.customer.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('customer-id', 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates only a customer belonging to the requested organization', async () => {
    const dto: UpdateCustomerDto = {
      name: 'Updated name',
    };

    const customer = {
      id: 'customer-id',
      name: 'Updated name',
      organizationId: 'organization-id',
    };

    prisma.customer.updateMany.mockResolvedValue({ count: 1 });
    prisma.customer.findFirst.mockResolvedValue(customer);

    await expect(
      service.update('customer-id', dto, 'organization-id'),
    ).resolves.toEqual(customer);

    expect(prisma.customer.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'customer-id',
        organizationId: 'organization-id',
      },
      data: dto,
    });
  });

  it('does not update a customer outside the organization', async () => {
    prisma.customer.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.update(
        'foreign-customer-id',
        { name: 'Changed' },
        'organization-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.customer.findFirst).not.toHaveBeenCalled();
  });

  it('deletes only a customer belonging to the requested organization', async () => {
    prisma.customer.deleteMany.mockResolvedValue({ count: 1 });

    await expect(
      service.remove('customer-id', 'organization-id'),
    ).resolves.toEqual({ success: true });

    expect(prisma.customer.deleteMany).toHaveBeenCalledWith({
      where: {
        id: 'customer-id',
        organizationId: 'organization-id',
      },
    });
  });

  it('does not delete a customer outside the organization', async () => {
    prisma.customer.deleteMany.mockResolvedValue({ count: 0 });

    await expect(
      service.remove('foreign-customer-id', 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns conflict when deleting a customer with related records', async () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError(
      'Foreign key constraint failed',
      {
        code: 'P2003',
        clientVersion: '7.10.1',
        meta: {
          modelName: 'Customer',
          field_name: 'customerId',
        },
      },
    );

    prisma.customer.deleteMany.mockRejectedValue(prismaError);

    await expect(
      service.remove('customer-id', 'organization-id'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rethrows unexpected errors when deleting a customer', async () => {
    const error = new Error('Database connection failed');

    prisma.customer.deleteMany.mockRejectedValue(error);

    await expect(
      service.remove('customer-id', 'organization-id'),
    ).rejects.toThrow('Database connection failed');
  });
});
