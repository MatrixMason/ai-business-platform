
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { FindCustomersQueryDto } from './dto/find-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCustomerDto, organizationId: string) {
    return this.prisma.customer.create({
      data: {
        organizationId,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        companyName: dto.companyName,
      },
    });
  }

  async findAll(query: FindCustomersQueryDto, organizationId: string) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = { organizationId };

    const [customers, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.customer.count({ where }),
    ]);

    return {
      data: customers,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, organizationId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: {
        id,
        organizationId,
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async update(
    id: string,
    dto: UpdateCustomerDto,
    organizationId: string,
  ) {
    const result = await this.prisma.customer.updateMany({
      where: {
        id,
        organizationId,
      },
      data: dto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Customer not found');
    }

    return this.findOne(id, organizationId);
  }

  async remove(id: string, organizationId: string) {
    try {
      const result = await this.prisma.customer.deleteMany({
        where: {
          id,
          organizationId,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException('Customer not found');
      }

      return { success: true };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Cannot delete customer because it has related records',
        );
      }

      throw error;
    }
  }
}

