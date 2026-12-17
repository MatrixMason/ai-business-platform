import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { FindLeadsQueryDto } from './dto/find-leads-query.dto.js';
import { UpdateLeadDto } from './dto/update-lead.dto.js';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  private async validateCustomer(
    customerId: string | null | undefined,
    organizationId: string,
  ) {
    if (!customerId) {
      return;
    }

    const customer = await this.prisma.customer.findFirst({
      where: {
        id: customerId,
        organizationId,
      },
      select: { id: true },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
  }

  private async validateResponsibleMember(
    responsibleMemberId: string | null | undefined,
    organizationId: string,
  ) {
    if (!responsibleMemberId) {
      return;
    }

    const member = await this.prisma.organizationMember.findFirst({
      where: {
        id: responsibleMemberId,
        organizationId,
        status: 'ACTIVE',
        user: {
          isActive: true,
        },
      },
      select: { id: true },
    });

    if (!member) {
      throw new NotFoundException('Active organization member not found');
    }
  }

  async create(dto: CreateLeadDto, organizationId: string) {
    await this.validateCustomer(dto.customerId, organizationId);
    await this.validateResponsibleMember(
      dto.responsibleMemberId,
      organizationId,
    );

    return this.prisma.lead.create({
      data: {
        organizationId,
        title: dto.title,
        description: dto.description,
        status: dto.status,
        source: dto.source,
        value: dto.value,
        customerId: dto.customerId,
        responsibleMemberId: dto.responsibleMemberId,
      },
    });
  }

  async findAll(query: FindLeadsQueryDto, organizationId: string) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = {
      organizationId,
      ...(query.status && { status: query.status }),
      ...(query.source && { source: query.source }),
    };

    const [leads, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      data: leads,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, organizationId: string) {
    const lead = await this.prisma.lead.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!lead) {
      throw new NotFoundException('Lead not found');
    }

    return lead;
  }

  async update(
    id: string,
    dto: UpdateLeadDto,
    organizationId: string,
  ) {
    await this.findOne(id, organizationId);

    if (dto.customerId !== undefined) {
      await this.validateCustomer(dto.customerId, organizationId);
    }

    if (dto.responsibleMemberId !== undefined) {
      await this.validateResponsibleMember(
        dto.responsibleMemberId,
        organizationId,
      );
    }

    const result = await this.prisma.lead.updateMany({
      where: {
        id,
        organizationId,
      },
      data: dto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Lead not found');
    }

    return this.findOne(id, organizationId);
  }

  async remove(id: string, organizationId: string) {
    const result = await this.prisma.lead.deleteMany({
      where: {
        id,
        organizationId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Lead not found');
    }

    return { success: true };
  }
}
