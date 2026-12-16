import { describe, expect, it, beforeEach } from 'vitest';

import { MockCrmService } from './mock-crm.service.js';

describe('MockCrmService', () => {
  let service: MockCrmService;

  const context = {
    organizationId: '11111111-1111-4111-8111-111111111111',
    integrationId: '33333333-3333-4333-8333-333333333333',
  };

  beforeEach(() => {
    service = new MockCrmService();
  });

  it('should have MOCK provider code', () => {
    expect(service.code).toBe('MOCK');
  });

  it('should return mock account information', async () => {
    const result = await service.getAccountInfo(context);

    expect(result).toMatchObject({
      id: 'mock-account-001',
      name: 'Demo Company',
    });
  });

  it('should return contacts with pagination', async () => {
    const result = await service.getContacts(context, {
      page: 1,
      limit: 2,
    });

    expect(result.data).toHaveLength(2);
    expect(result.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      hasMore: true,
    });
  });

  it('should return the next page of contacts', async () => {
    const result = await service.getContacts(context, {
      page: 2,
      limit: 2,
    });

    expect(result.data).toHaveLength(1);
    expect(result.pagination.hasMore).toBe(false);
  });

  it('should return deals with pagination', async () => {
    const result = await service.getDeals(context, {
      page: 1,
      limit: 2,
    });

    expect(result.data).toHaveLength(2);
    expect(result.pagination.total).toBe(3);
    expect(result.pagination.hasMore).toBe(true);
  });

  it('should return empty data for an out-of-range page', async () => {
    const result = await service.getDeals(context, {
      page: 10,
      limit: 10,
    });

    expect(result.data).toHaveLength(0);
    expect(result.pagination.hasMore).toBe(false);
  });
});
