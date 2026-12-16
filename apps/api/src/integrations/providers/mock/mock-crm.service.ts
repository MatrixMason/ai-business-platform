import { Injectable } from '@nestjs/common';

import type { IntegrationProvider } from '../integration-provider.interface.js';
import type {
  IntegrationAccount,
  IntegrationContact,
  IntegrationDeal,
  IntegrationListResult,
  IntegrationPagination,
  IntegrationProviderContext,
} from '../integration-provider.types.js';

import {
  MOCK_ACCOUNT,
  MOCK_CONTACTS,
  MOCK_DEALS,
} from './mock-crm.data.js';

@Injectable()
export class MockCrmService implements IntegrationProvider {
  readonly code = 'MOCK' as const;

  async getAccountInfo(
    _context: IntegrationProviderContext,
  ): Promise<IntegrationAccount> {
    return { ...MOCK_ACCOUNT };
  }

  async getContacts(
    _context: IntegrationProviderContext,
    pagination: IntegrationPagination,
  ): Promise<IntegrationListResult<IntegrationContact>> {
    return this.paginate(MOCK_CONTACTS, pagination);
  }

  async getDeals(
    _context: IntegrationProviderContext,
    pagination: IntegrationPagination,
  ): Promise<IntegrationListResult<IntegrationDeal>> {
    return this.paginate(MOCK_DEALS, pagination);
  }

  private paginate<T>(
    items: T[],
    pagination: IntegrationPagination,
  ): IntegrationListResult<T> {
    const { page, limit } = pagination;
    const total = items.length;
    const startIndex = (page - 1) * limit;

    return {
      data: items.slice(startIndex, startIndex + limit),
      pagination: {
        page,
        limit,
        total,
        hasMore: startIndex + limit < total,
      },
    };
  }
}
