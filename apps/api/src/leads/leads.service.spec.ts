import { NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { FindLeadsQueryDto } from './dto/find-leads-query.dto.js';
import { UpdateLeadDto } from './dto/update-lead.dto.js';
import { LeadsService } from './leads.service.js';


describe('LeadsService', () => {
  const prisma = {
    lead: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    customer: {
      findFirst: vi.fn(),
    },
    organizationMember: {
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const service = new LeadsService(
    prisma as unknown as PrismaService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a lead in the requested organization', async () => {
    const dto = {
      title: 'Website inquiry',
      description: 'Interested in the product',
      status: 'NEW',
      source: 'WEBSITE',
      value: 15000,
    } as CreateLeadDto;

    const lead = {
      id: 'lead-id',
      organizationId: 'organization-id',
      title: 'Website inquiry',
    };

    prisma.lead.create.mockResolvedValue(lead);

    await expect(
      service.create(dto, 'organization-id'),
    ).resolves.toEqual(lead);

    expect(prisma.lead.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'organization-id',
        title: dto.title,
        description: dto.description,
        status: dto.status,
        source: dto.source,
        value: dto.value,
        customerId: undefined,
        responsibleMemberId: undefined,
      },
    });

    expect(prisma.customer.findFirst).not.toHaveBeenCalled();
    expect(prisma.organizationMember.findFirst).not.toHaveBeenCalled();
  });

  it('validates customer organization before creating a lead', async () => {
    const dto = {
      title: 'Customer lead',
      customerId: 'customer-id',
    } as CreateLeadDto;

    prisma.customer.findFirst.mockResolvedValue({
      id: 'customer-id',
    });
    prisma.lead.create.mockResolvedValue({ id: 'lead-id' });

    await service.create(dto, 'organization-id');

    expect(prisma.customer.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'customer-id',
        organizationId: 'organization-id',
      },
      select: { id: true },
    });

    expect(prisma.lead.create).toHaveBeenCalledOnce();
  });

  it('rejects a customer outside the organization', async () => {
    const dto = {
      title: 'Foreign customer lead',
      customerId: 'foreign-customer-id',
    } as CreateLeadDto;

    prisma.customer.findFirst.mockResolvedValue(null);

    await expect(
      service.create(dto, 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.lead.create).not.toHaveBeenCalled();
  });

  it('validates active responsible member before creating a lead', async () => {
    const dto = {
      title: 'Assigned lead',
      responsibleMemberId: 'membership-id',
    } as CreateLeadDto;

    prisma.organizationMember.findFirst.mockResolvedValue({
      id: 'membership-id',
    });
    prisma.lead.create.mockResolvedValue({ id: 'lead-id' });

    await service.create(dto, 'organization-id');

    expect(prisma.organizationMember.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'membership-id',
        organizationId: 'organization-id',
        status: 'ACTIVE',
        user: {
          isActive: true,
        },
      },
      select: { id: true },
    });

    expect(prisma.lead.create).toHaveBeenCalledOnce();
  });

  it('rejects an inactive or foreign responsible member', async () => {
    const dto = {
      title: 'Invalid assignment',
      responsibleMemberId: 'inactive-membership-id',
    } as CreateLeadDto;

    prisma.organizationMember.findFirst.mockResolvedValue(null);

    await expect(
      service.create(dto, 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.lead.create).not.toHaveBeenCalled();
  });

  it('scopes the lead list and total count to the organization', async () => {
    const leads = [{ id: 'lead-id' }];

    prisma.$transaction.mockResolvedValue([leads, 1]);

    const query = {
      page: 2,
      limit: 10,
      status: 'IN_PROGRESS',
      source: 'WEBSITE',
    } as FindLeadsQueryDto;

    await expect(
      service.findAll(query, 'organization-id'),
    ).resolves.toEqual({
      data: leads,
      meta: {
        page: 2,
        limit: 10,
        total: 1,
        totalPages: 1,
      },
    });

    const expectedWhere = {
      organizationId: 'organization-id',
      status: 'IN_PROGRESS',
      source: 'WEBSITE',
    };

    expect(prisma.lead.findMany).toHaveBeenCalledWith({
      where: expectedWhere,
      skip: 10,
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
    });

    expect(prisma.lead.count).toHaveBeenCalledWith({
      where: expectedWhere,
    });

    expect(prisma.$transaction).toHaveBeenCalledOnce();

    const transactionQueries = prisma.$transaction.mock.calls[0][0];

    expect(transactionQueries).toHaveLength(2);
  });

  it('finds a lead only inside the requested organization', async () => {
    const lead = {
      id: 'lead-id',
      organizationId: 'organization-id',
    };

    prisma.lead.findFirst.mockResolvedValue(lead);

    await expect(
      service.findOne('lead-id', 'organization-id'),
    ).resolves.toEqual(lead);

    expect(prisma.lead.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'lead-id',
        organizationId: 'organization-id',
      },
    });
  });

  it('returns not found for a lead outside the organization', async () => {
    prisma.lead.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne('foreign-lead-id', 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates only a lead belonging to the organization', async () => {
    const dto = {
      title: 'Updated lead',
      status: 'QUALIFIED',
    } as UpdateLeadDto;

    const lead = {
      id: 'lead-id',
      organizationId: 'organization-id',
      title: 'Updated lead',
    };

    prisma.lead.findFirst.mockResolvedValueOnce({
      id: 'lead-id',
      organizationId: 'organization-id',
    });
    prisma.lead.updateMany.mockResolvedValue({ count: 1 });
    prisma.lead.findFirst.mockResolvedValueOnce(lead);

    await expect(
      service.update('lead-id', dto, 'organization-id'),
    ).resolves.toEqual(lead);

    expect(prisma.lead.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'lead-id',
        organizationId: 'organization-id',
      },
      data: dto,
    });
  });

  it('validates a new customer when updating a lead', async () => {
    const dto = {
      customerId: 'new-customer-id',
    } as UpdateLeadDto;

    prisma.lead.findFirst
      .mockResolvedValueOnce({ id: 'lead-id' })
      .mockResolvedValueOnce({ id: 'lead-id' });

    prisma.customer.findFirst.mockResolvedValue({
      id: 'new-customer-id',
    });
    prisma.lead.updateMany.mockResolvedValue({ count: 1 });

    await service.update('lead-id', dto, 'organization-id');

    expect(prisma.customer.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'new-customer-id',
        organizationId: 'organization-id',
      },
      select: { id: true },
    });
  });

  it('validates a new responsible member when updating a lead', async () => {
    const dto = {
      responsibleMemberId: 'new-membership-id',
    } as UpdateLeadDto;

    prisma.lead.findFirst
      .mockResolvedValueOnce({ id: 'lead-id' })
      .mockResolvedValueOnce({ id: 'lead-id' });

    prisma.organizationMember.findFirst.mockResolvedValue({
      id: 'new-membership-id',
    });
    prisma.lead.updateMany.mockResolvedValue({ count: 1 });

    await service.update('lead-id', dto, 'organization-id');

    expect(prisma.organizationMember.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'new-membership-id',
        organizationId: 'organization-id',
        status: 'ACTIVE',
        user: {
          isActive: true,
        },
      },
      select: { id: true },
    });
  });

  it('does not update a lead outside the organization', async () => {
    prisma.lead.findFirst.mockResolvedValue(null);

    await expect(
      service.update(
        'foreign-lead-id',
        { title: 'Changed' } as UpdateLeadDto,
        'organization-id',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.lead.updateMany).not.toHaveBeenCalled();
  });

  it('deletes only a lead belonging to the organization', async () => {
    prisma.lead.deleteMany.mockResolvedValue({ count: 1 });

    await expect(
      service.remove('lead-id', 'organization-id'),
    ).resolves.toEqual({ success: true });

    expect(prisma.lead.deleteMany).toHaveBeenCalledWith({
      where: {
        id: 'lead-id',
        organizationId: 'organization-id',
      },
    });
  });

  it('does not delete a lead outside the organization', async () => {
    prisma.lead.deleteMany.mockResolvedValue({ count: 0 });

    await expect(
      service.remove('foreign-lead-id', 'organization-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
