import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  IntegrationProvider,
  IntegrationStatus,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FindIntegrationsQueryDto } from './dto/find-integrations-query.dto.js';

@Injectable()
export class IntegrationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    organizationId: string,
    query: FindIntegrationsQueryDto,
  ) {
    return this.prisma.integration.findMany({
      where: {
        organizationId,
        ...(query.status ? { status: query.status } : {}),
      },
      select: {
        id: true,
        provider: true,
        status: true,
        accountDomain: true,
        externalAccountId: true,
        connectedAt: true,
        lastSyncedAt: true,
        lastError: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(id: string, organizationId: string) {
    const integration = await this.prisma.integration.findFirst({
      where: {
        id,
        organizationId,
      },
      select: {
        id: true,
        provider: true,
        status: true,
        accountDomain: true,
        externalAccountId: true,
        connectedAt: true,
        lastSyncedAt: true,
        lastError: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!integration) {
      throw new NotFoundException('Integration not found');
    }

    return integration;
  }


  async disconnect(id: string, organizationId: string) {
    const result = await this.prisma.integration.updateMany({
      where: {
        id,
        organizationId,
      },
      data: {
        status: IntegrationStatus.DISCONNECTED,
        accessTokenEncrypted: null,
        refreshTokenEncrypted: null,
        tokenExpiresAt: null,
        lastError: null,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Integration not found');
    }

    return {
      success: true,
      message: 'Integration disconnected',
    };
  }


  async findAmoCrmIntegration(organizationId: string) {
    return this.prisma.integration.findUnique({
      where: {
        organizationId_provider: {
          organizationId,
          provider: IntegrationProvider.AMOCRM,
        },
      },
    });
  }
}