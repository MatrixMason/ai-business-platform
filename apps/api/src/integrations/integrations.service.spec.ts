
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import {
  IntegrationProvider,
  IntegrationStatus,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { IntegrationsService } from './integrations.service.js';

describe('IntegrationsService', () => {
  const organizationId = '11111111-1111-4111-8111-111111111111';
  const anotherOrganizationId = '22222222-2222-4222-8222-222222222222';
  const integrationId = '33333333-3333-4333-8333-333333333333';

  const integration = {
    id: integrationId,
    organizationId,
    provider: IntegrationProvider.AMOCRM,
    status: IntegrationStatus.ACTIVE,
    accountDomain: 'example.amocrm.ru',
    externalAccountId: '12345',
    connectedAt: new Date(),
    lastSyncedAt: null,
    lastError: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const prisma = {
    integration: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  let service: IntegrationsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new IntegrationsService(
      prisma as unknown as PrismaService,
    );
  });

  describe('findAll', () => {
    it('should return integrations belonging to organization', async () => {
      prisma.integration.findMany.mockResolvedValue([integration]);

      const result = await service.findAll(organizationId, {});

      expect(result).toEqual([integration]);

      expect(prisma.integration.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId },
        }),
      );
    });

    it('should filter integrations by status', async () => {
      prisma.integration.findMany.mockResolvedValue([integration]);

      await service.findAll(organizationId, {
        status: IntegrationStatus.ACTIVE,
      });

      expect(prisma.integration.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId,
            status: IntegrationStatus.ACTIVE,
          },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return integration belonging to organization', async () => {
      prisma.integration.findFirst.mockResolvedValue(integration);

      const result = await service.findOne(
        integrationId,
        organizationId,
      );

      expect(result).toEqual(integration);

      expect(prisma.integration.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: integrationId,
            organizationId,
          },
        }),
      );
    });

    it('should return 404 for another organization integration', async () => {
      prisma.integration.findFirst.mockResolvedValue(null);

      await expect(
        service.findOne(integrationId, anotherOrganizationId),
      ).rejects.toThrow(NotFoundException);
    });
  });


describe('disconnect', () => {
  it('should disconnect integration and clear encrypted tokens', async () => {
    prisma.integration.updateMany.mockResolvedValue({
      count: 1,
    });

    const result = await service.disconnect(
      integrationId,
      organizationId,
    );

    expect(result).toEqual({
      success: true,
      message: 'Integration disconnected',
    });

    expect(prisma.integration.updateMany).toHaveBeenCalledWith({
      where: {
        id: integrationId,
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
  });

  it('should not disconnect integration belonging to another organization', async () => {
    prisma.integration.updateMany.mockResolvedValue({
      count: 0,
    });

    await expect(
      service.disconnect(integrationId, anotherOrganizationId),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.integration.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: integrationId,
          organizationId: anotherOrganizationId,
        },
      }),
    );
  });
});


  describe('findAmoCrmIntegration', () => {
    it('should find amoCRM integration by organization', async () => {
      prisma.integration.findUnique.mockResolvedValue(integration);

      const result = await service.findAmoCrmIntegration(
        organizationId,
      );

      expect(result).toEqual(integration);

      expect(prisma.integration.findUnique).toHaveBeenCalledWith({
        where: {
          organizationId_provider: {
            organizationId,
            provider: IntegrationProvider.AMOCRM,
          },
        },
      });
    });
  });
});
